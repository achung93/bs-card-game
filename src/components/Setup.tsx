import { useState } from 'react';

interface SetupProps {
  onStart: (names: string[]) => void;
  onBack?: () => void;
}

export default function Setup({ onStart, onBack }: SetupProps) {
  const [playerCount, setPlayerCount] = useState(3);
  const [names, setNames] = useState<string[]>(Array(8).fill(''));

  const handleCountChange = (count: number) => {
    setPlayerCount(count);
  };

  const handleNameChange = (index: number, name: string) => {
    const newNames = [...names];
    newNames[index] = name;
    setNames(newNames);
  };

  const handleStart = () => {
    const playerNames = names.slice(0, playerCount).map((n, i) => n.trim() || `Player ${i + 1}`);
    onStart(playerNames);
  };

  return (
    <div className="setup">
      <h1>BS Card Game</h1>
      <p className="setup-subtitle">Hot-seat pass &amp; play</p>

      <div className="setup-section">
        <label>Number of Players</label>
        <div className="player-count-selector">
          {[3, 4, 5, 6, 7, 8].map(n => (
            <button
              key={n}
              className={`count-btn ${playerCount === n ? 'count-btn-active' : ''}`}
              onClick={() => handleCountChange(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="setup-section">
        <label>Player Names</label>
        <div className="name-inputs">
          {Array.from({ length: playerCount }, (_, i) => (
            <input
              key={i}
              type="text"
              placeholder={`Player ${i + 1}`}
              value={names[i]}
              onChange={e => handleNameChange(i, e.target.value)}
              maxLength={20}
            />
          ))}
        </div>
      </div>

      <button className="btn btn-primary start-btn" onClick={handleStart}>
        Deal Cards
      </button>
      {onBack && (
        <button className="btn btn-secondary start-btn" onClick={onBack}>
          Back to Menu
        </button>
      )}
    </div>
  );
}
