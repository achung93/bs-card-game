import type { Rank, LastPlay } from '../types';

interface PlayAreaProps {
  centerPileCount: number;
  currentRank: Rank;
  selectedCount: number;
  canPlay: boolean;
  canCallBS: boolean;
  lastPlay: LastPlay | null;
  playerName: string;
  onPlay: () => void;
  onCallBS: () => void;
  onPass: () => void;
}

export default function PlayArea({
  centerPileCount,
  currentRank,
  selectedCount,
  canPlay,
  canCallBS,
  lastPlay,
  playerName,
  onPlay,
  onCallBS,
  onPass,
}: PlayAreaProps) {
  return (
    <div className="play-area">
      <div className="pile-section">
        <div className="pile">
          {centerPileCount > 0 ? (
            <>
              <div className="pile-stack">
                {Array.from({ length: Math.min(centerPileCount, 5) }, (_, i) => (
                  <div key={i} className="card card-back pile-card" style={{ transform: `rotate(${(i - 2) * 8}deg)` }} />
                ))}
              </div>
              <span className="pile-count">{centerPileCount} card{centerPileCount !== 1 ? 's' : ''}</span>
            </>
          ) : (
            <span className="pile-empty">Pile is empty</span>
          )}
        </div>
      </div>

      <div className="rank-display">
        Current rank: <strong>{currentRank}</strong>
      </div>

      {lastPlay && (
        <div className="last-play-info">
          Last play: {lastPlay.cardCount} card{lastPlay.cardCount !== 1 ? 's' : ''} of {lastPlay.declaredRank}
        </div>
      )}

      <div className="action-buttons">
        {canPlay && (
          <button
            className="btn btn-primary"
            onClick={onPlay}
            disabled={selectedCount === 0}
          >
            Play {selectedCount} card{selectedCount !== 1 ? 's' : ''} as {currentRank}
          </button>
        )}
        {canCallBS && (
          <>
            <button className="btn btn-danger" onClick={onCallBS}>
              Call BS!
            </button>
            <button className="btn btn-secondary" onClick={onPass}>
              Continue ({playerName}'s turn)
            </button>
          </>
        )}
      </div>
    </div>
  );
}
