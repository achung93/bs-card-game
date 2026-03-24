import { useState } from 'react';
import type { GameState } from './types.js';
import { dealCards } from './gameLogic.js';
import { useWebSocket } from './hooks/useWebSocket.js';
import Setup from './components/Setup.js';
import Game from './components/Game.js';
import Lobby from './components/Lobby.js';
import OnlineGame from './components/OnlineGame.js';
import './App.css';

type AppMode = 'menu' | 'local-setup' | 'local-game' | 'online';

function App() {
  const [mode, setMode] = useState<AppMode>('menu');
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [gameKey, setGameKey] = useState(0);

  const ws = useWebSocket();

  // Local game handlers
  const handleLocalStart = (names: string[]) => {
    setGameState(dealCards(names));
    setGameKey(k => k + 1);
    setMode('local-game');
  };

  const handlePlayAgain = () => {
    setGameState(null);
    setMode('local-setup');
  };

  // Online game handlers
  const handleCreateRoom = (name: string) => {
    ws.sendMessage({ type: 'create-room', playerName: name });
  };

  const handleJoinRoom = (code: string, name: string) => {
    ws.sendMessage({ type: 'join-room', roomCode: code, playerName: name });
  };

  const handleStartOnlineGame = () => {
    ws.sendMessage({ type: 'start-game' });
  };

  const handleOnlinePlayAgain = () => {
    ws.disconnect();
    setMode('menu');
  };

  // Menu screen
  if (mode === 'menu') {
    return (
      <div className="menu">
        <h1>BS Card Game</h1>
        <p className="setup-subtitle">The classic bluffing card game</p>
        <div className="menu-buttons">
          <button className="btn btn-primary menu-btn" onClick={() => setMode('local-setup')}>
            Local Game
          </button>
          <button className="btn btn-secondary menu-btn" onClick={() => { setMode('online'); }}>
            Online Game
          </button>
        </div>
      </div>
    );
  }

  // Local setup
  if (mode === 'local-setup') {
    return <Setup onStart={handleLocalStart} onBack={() => setMode('menu')} />;
  }

  // Local game
  if (mode === 'local-game' && gameState) {
    return <Game key={gameKey} initialState={gameState} onPlayAgain={handlePlayAgain} />;
  }

  // Online mode
  if (mode === 'online') {
    // If we have game state from server, show the game
    if (ws.gameState) {
      return (
        <OnlineGame
          state={ws.gameState}
          onPlayCards={(indices) => ws.sendMessage({ type: 'play-cards', cardIndices: indices })}
          onCallBS={() => ws.sendMessage({ type: 'call-bs' })}
          onPass={() => ws.sendMessage({ type: 'pass' })}
          onPlayAgain={handleOnlinePlayAgain}
        />
      );
    }

    // Otherwise show lobby
    return (
      <Lobby
        connectionState={ws.connectionState}
        roomCode={ws.roomCode}
        playerId={ws.playerId}
        lobbyPlayers={ws.lobbyPlayers}
        error={ws.error}
        onConnect={ws.connect}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onStartGame={handleStartOnlineGame}
        onBack={() => { ws.disconnect(); setMode('menu'); }}
        clearError={ws.clearError}
      />
    );
  }

  return null;
}

export default App;
