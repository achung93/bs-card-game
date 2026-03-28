import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import type { ClientMessage, ServerMessage, GameState, ClientGameState, LobbyPlayer } from '../src/types.js';
import { dealCards, playCards, callBS, advanceAfterChallenge, advanceTurnWithoutChallenge } from '../src/gameLogic.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const DIST_DIR = join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3001;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Serve static files from dist/ in production
const httpServer = createServer((req, res) => {
  if (!existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('WebSocket server running. Build the frontend with `npm run build` to serve it here.');
    return;
  }

  let filePath = join(DIST_DIR, req.url === '/' ? 'index.html' : req.url!);

  // If path doesn't exist or is a directory, serve index.html (SPA fallback)
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(DIST_DIR, 'index.html');
  }

  try {
    const content = readFileSync(filePath);
    const ext = extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
});

// ===== Game Server =====

interface RoomPlayer {
  ws: WebSocket;
  id: number;
  name: string;
  connected: boolean;
}

interface Room {
  code: string;
  players: RoomPlayer[];
  hostId: number;
  gameState: GameState | null;
  nextPlayerId: number;
}

const rooms = new Map<string, Room>();
const clientRooms = new Map<WebSocket, { roomCode: string; playerId: number }>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code: string;
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastLobby(room: Room) {
  const players: LobbyPlayer[] = room.players.map(p => ({
    id: p.id,
    name: p.name,
    connected: p.connected,
  }));
  for (const p of room.players) {
    if (p.connected) {
      send(p.ws, { type: 'lobby-update', players });
    }
  }
}

function getClientState(state: GameState, playerIndex: number): ClientGameState {
  return {
    players: state.players.map(p => ({
      id: p.id,
      name: p.name,
      cardCount: p.cards.length,
      isOut: p.isOut,
    })),
    yourPlayerIndex: playerIndex,
    yourCards: state.players[playerIndex]?.cards ?? [],
    currentPlayerIndex: state.currentPlayerIndex,
    currentRank: state.currentRank,
    centerPileCount: state.centerPile.length,
    phase: state.phase,
    lastPlay: state.lastPlay
      ? {
          playerIndex: state.lastPlay.playerIndex,
          cardCount: state.lastPlay.cardCount,
          declaredRank: state.lastPlay.declaredRank,
        }
      : null,
    winner: state.winner,
    challengeResult: state.challengeResult,
  };
}

function broadcastGameState(room: Room) {
  if (!room.gameState) return;
  for (const p of room.players) {
    if (p.connected) {
      send(p.ws, { type: 'game-state', state: getClientState(room.gameState, p.id) });
    }
  }
}

function handleMessage(ws: WebSocket, msg: ClientMessage) {
  switch (msg.type) {
    case 'create-room': {
      const code = generateRoomCode();
      const player: RoomPlayer = { ws, id: 0, name: msg.playerName, connected: true };
      const room: Room = { code, players: [player], hostId: 0, gameState: null, nextPlayerId: 1 };
      rooms.set(code, room);
      clientRooms.set(ws, { roomCode: code, playerId: 0 });
      send(ws, { type: 'room-created', roomCode: code, playerId: 0 });
      broadcastLobby(room);
      break;
    }

    case 'join-room': {
      const code = msg.roomCode.toUpperCase();
      const room = rooms.get(code);
      if (!room) {
        send(ws, { type: 'error', message: 'Room not found' });
        return;
      }
      if (room.gameState) {
        send(ws, { type: 'error', message: 'Game already in progress' });
        return;
      }
      if (room.players.length >= 8) {
        send(ws, { type: 'error', message: 'Room is full' });
        return;
      }
      const playerId = room.nextPlayerId++;
      const player: RoomPlayer = { ws, id: playerId, name: msg.playerName, connected: true };
      room.players.push(player);
      clientRooms.set(ws, { roomCode: code, playerId });
      send(ws, {
        type: 'room-joined',
        roomCode: code,
        playerId,
        players: room.players.map(p => ({ id: p.id, name: p.name, connected: p.connected })),
      });
      broadcastLobby(room);
      break;
    }

    case 'start-game': {
      const info = clientRooms.get(ws);
      if (!info) return;
      const room = rooms.get(info.roomCode);
      if (!room) return;
      if (info.playerId !== room.hostId) {
        send(ws, { type: 'error', message: 'Only the host can start the game' });
        return;
      }
      if (room.players.length < 3) {
        send(ws, { type: 'error', message: 'Need at least 3 players' });
        return;
      }
      const names = room.players.map(p => p.name);
      room.gameState = dealCards(names);
      broadcastGameState(room);
      break;
    }

    case 'play-cards': {
      const info = clientRooms.get(ws);
      if (!info) return;
      const room = rooms.get(info.roomCode);
      if (!room?.gameState) return;
      const state = room.gameState;

      if (state.phase !== 'playing') return;
      if (state.currentPlayerIndex !== info.playerId) {
        send(ws, { type: 'error', message: "It's not your turn" });
        return;
      }
      if (state.lastPlay && state.lastPlay.playerIndex !== info.playerId) return;
      if (!msg.cardIndices.length) return;
      const player = state.players[info.playerId];
      if (msg.cardIndices.some(i => i < 0 || i >= player.cards.length)) return;

      room.gameState = playCards(state, msg.cardIndices);

      // In multiplayer, skip pass-device phase
      if (room.gameState.phase === 'pass-device') {
        room.gameState = { ...room.gameState, phase: 'playing' };
      }

      broadcastGameState(room);
      break;
    }

    case 'call-bs': {
      const info = clientRooms.get(ws);
      if (!info) return;
      const room = rooms.get(info.roomCode);
      if (!room?.gameState) return;
      const state = room.gameState;

      if (state.phase !== 'playing') return;
      if (!state.lastPlay) return;
      if (state.lastPlay.playerIndex === info.playerId) return;

      room.gameState = callBS(state, info.playerId);
      broadcastGameState(room);

      // Auto-advance after delay so everyone sees the result
      setTimeout(() => {
        if (!room.gameState || room.gameState.phase !== 'challenge-result') return;
        room.gameState = advanceAfterChallenge(room.gameState);
        if (room.gameState.phase === 'pass-device') {
          room.gameState = { ...room.gameState, phase: 'playing' };
        }
        broadcastGameState(room);
      }, 4000);
      break;
    }

    case 'pass': {
      const info = clientRooms.get(ws);
      if (!info) return;
      const room = rooms.get(info.roomCode);
      if (!room?.gameState) return;
      const state = room.gameState;

      if (state.phase !== 'playing') return;
      if (state.currentPlayerIndex !== info.playerId) return;
      if (!state.lastPlay || state.lastPlay.playerIndex === info.playerId) return;

      room.gameState = advanceTurnWithoutChallenge(state);
      broadcastGameState(room);
      break;
    }
  }
}

function handleDisconnect(ws: WebSocket) {
  const info = clientRooms.get(ws);
  if (!info) return;
  clientRooms.delete(ws);

  const room = rooms.get(info.roomCode);
  if (!room) return;

  const player = room.players.find(p => p.id === info.playerId);
  if (player) {
    player.connected = false;
  }

  if (room.players.every(p => !p.connected)) {
    rooms.delete(info.roomCode);
    return;
  }

  broadcastLobby(room);
}

// Attach WebSocket to HTTP server
const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  ws.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString()) as ClientMessage;
      handleMessage(ws, msg);
    } catch {
      send(ws, { type: 'error', message: 'Invalid message' });
    }
  });

  ws.on('close', () => handleDisconnect(ws));
});

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
