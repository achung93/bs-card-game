import { useState } from 'react';
import type { LobbyPlayer } from '../types.js';
import type { ConnectionState } from '../hooks/useWebSocket.js';

interface LobbyProps {
  connectionState: ConnectionState;
  roomCode: string | null;
  playerId: number | null;
  lobbyPlayers: LobbyPlayer[];
  error: string | null;
  onConnect: (url: string) => void;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
  onStartGame: () => void;
  onBack: () => void;
  clearError: () => void;
}

export default function Lobby({
  connectionState,
  roomCode,
  playerId,
  lobbyPlayers,
  error,
  onConnect,
  onCreateRoom,
  onJoinRoom,
  onStartGame,
  onBack,
  clearError,
}: LobbyProps) {
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [mode, setMode] = useState<'choose' | 'create' | 'join'>('choose');

  const isHost = playerId === 0;
  const inRoom = roomCode !== null;

  const getWsUrl = () => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // In dev, the WS server runs on port 3001; in prod, same port as the page
    const host = import.meta.env.DEV
      ? `${window.location.hostname}:3001`
      : window.location.host;
    return `${proto}//${host}`;
  };

  const handleCreate = () => {
    const playerName = name.trim() || 'Player';
    onConnect(getWsUrl());
    setTimeout(() => onCreateRoom(playerName), 500);
  };

  const handleJoin = () => {
    const playerName = name.trim() || 'Player';
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    onConnect(getWsUrl());
    setTimeout(() => onJoinRoom(code, playerName), 500);
  };

  // Waiting room view
  if (inRoom) {
    return (
      <div className="lobby">
        <h1>Waiting Room</h1>
        <div className="room-code-display">
          Room Code: <strong>{roomCode}</strong>
        </div>
        <p className="lobby-hint">Share this code with other players</p>

        <div className="lobby-players">
          {lobbyPlayers.map(p => (
            <div key={p.id} className={`lobby-player ${!p.connected ? 'disconnected' : ''}`}>
              {p.name} {p.id === 0 ? '(host)' : ''} {!p.connected ? '(disconnected)' : ''}
            </div>
          ))}
        </div>

        <div className="lobby-info">
          {lobbyPlayers.length}/8 players
          {lobbyPlayers.length < 3 && <span> (need at least 3)</span>}
        </div>

        {error && <div className="lobby-error" onClick={clearError}>{error}</div>}

        {isHost && (
          <button
            className="btn btn-primary"
            onClick={onStartGame}
            disabled={lobbyPlayers.length < 3}
          >
            Start Game
          </button>
        )}
        {!isHost && <p className="lobby-hint">Waiting for host to start...</p>}
      </div>
    );
  }

  // Connection / room selection view
  return (
    <div className="lobby">
      <h1>BS Online</h1>

      {error && <div className="lobby-error" onClick={clearError}>{error}</div>}

      {mode === 'choose' && (
        <div className="lobby-choices">
          <button className="btn btn-primary lobby-choice-btn" onClick={() => setMode('create')}>
            Create Room
          </button>
          <button className="btn btn-secondary lobby-choice-btn" onClick={() => setMode('join')}>
            Join Room
          </button>
          <button className="btn btn-secondary lobby-choice-btn" onClick={onBack}>
            Back to Menu
          </button>
        </div>
      )}

      {mode !== 'choose' && (
        <div className="lobby-form">
          <input
            type="text"
            placeholder="Your name"
            value={name}
            onChange={e => setName(e.target.value)}
            maxLength={20}
          />

          {mode === 'join' && (
            <input
              type="text"
              placeholder="Room code"
              value={joinCode}
              onChange={e => setJoinCode(e.target.value.toUpperCase())}
              maxLength={4}
              className="room-code-input"
            />
          )}

          <button
            className="btn btn-primary"
            onClick={mode === 'create' ? handleCreate : handleJoin}
            disabled={connectionState === 'connecting'}
          >
            {connectionState === 'connecting' ? 'Connecting...' : mode === 'create' ? 'Create Room' : 'Join Room'}
          </button>
          <button className="btn btn-secondary" onClick={() => setMode('choose')}>
            Back
          </button>
        </div>
      )}
    </div>
  );
}
