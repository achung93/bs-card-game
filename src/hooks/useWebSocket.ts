import { useState, useRef, useCallback, useEffect } from 'react';
import type { ClientMessage, ServerMessage, ClientGameState, LobbyPlayer } from '../types.js';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';

export interface UseWebSocketReturn {
  connectionState: ConnectionState;
  roomCode: string | null;
  playerId: number | null;
  lobbyPlayers: LobbyPlayer[];
  gameState: ClientGameState | null;
  error: string | null;
  connect: (url: string) => void;
  disconnect: () => void;
  sendMessage: (msg: ClientMessage) => void;
  clearError: () => void;
}

export function useWebSocket(): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [lobbyPlayers, setLobbyPlayers] = useState<LobbyPlayer[]>([]);
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleMessage = useCallback((event: MessageEvent) => {
    const msg = JSON.parse(event.data) as ServerMessage;

    switch (msg.type) {
      case 'room-created':
        setRoomCode(msg.roomCode);
        setPlayerId(msg.playerId);
        break;
      case 'room-joined':
        setRoomCode(msg.roomCode);
        setPlayerId(msg.playerId);
        setLobbyPlayers(msg.players);
        break;
      case 'lobby-update':
        setLobbyPlayers(msg.players);
        break;
      case 'game-state':
        setGameState(msg.state);
        break;
      case 'error':
        setError(msg.message);
        break;
    }
  }, []);

  const connect = useCallback((url: string) => {
    if (wsRef.current) {
      wsRef.current.close();
    }
    setConnectionState('connecting');
    setError(null);

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => setConnectionState('connected');
    ws.onclose = () => {
      setConnectionState('disconnected');
      wsRef.current = null;
    };
    ws.onerror = () => setError('Connection failed');
    ws.onmessage = handleMessage;
  }, [handleMessage]);

  const disconnect = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    setConnectionState('disconnected');
    setRoomCode(null);
    setPlayerId(null);
    setLobbyPlayers([]);
    setGameState(null);
  }, []);

  const sendMessage = useCallback((msg: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  return {
    connectionState,
    roomCode,
    playerId,
    lobbyPlayers,
    gameState,
    error,
    connect,
    disconnect,
    sendMessage,
    clearError,
  };
}
