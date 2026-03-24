import { useState, useCallback } from 'react';
import type { ClientGameState } from '../types.js';
import Card from './Card.js';
import GameOver from './GameOver.js';

interface OnlineGameProps {
  state: ClientGameState;
  onPlayCards: (cardIndices: number[]) => void;
  onCallBS: () => void;
  onPass: () => void;
  onPlayAgain: () => void;
}

export default function OnlineGame({ state, onPlayCards, onCallBS, onPass, onPlayAgain }: OnlineGameProps) {
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

  const currentPlayer = state.players[state.currentPlayerIndex];
  const you = state.players[state.yourPlayerIndex];
  const isYourTurn = state.currentPlayerIndex === state.yourPlayerIndex;

  const handleToggleCard = useCallback((index: number) => {
    setSelectedIndices(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const handlePlay = () => {
    if (selectedIndices.size === 0) return;
    onPlayCards(Array.from(selectedIndices).sort((a, b) => a - b));
    setSelectedIndices(new Set());
  };

  if (state.phase === 'game-over' && state.winner !== null) {
    return <GameOver winnerName={state.players[state.winner].name} onPlayAgain={onPlayAgain} />;
  }

  // Can this player call BS?
  const canCallBS = state.phase === 'playing'
    && state.lastPlay !== null
    && state.lastPlay.playerIndex !== state.yourPlayerIndex
    && isYourTurn;

  // Can this player play cards?
  const canPlay = state.phase === 'playing' && isYourTurn && !canCallBS;

  return (
    <div className="game">
      <div className="game-header">
        <span className="current-player-label">
          {isYourTurn ? 'Your Turn' : `${currentPlayer.name}'s Turn`}
        </span>
        <span className="cards-remaining">{you?.cardCount ?? 0} cards</span>
      </div>

      {/* Challenge result display */}
      {state.phase === 'challenge-result' && state.challengeResult && (
        <div className="challenge-result">
          <h2>{state.players[state.challengeResult.callerIndex].name} called BS!</h2>
          <div className="revealed-section">
            <p>Cards declared as <strong>{state.challengeResult.declaredRank}</strong>:</p>
            <div className="revealed-cards">
              {state.challengeResult.revealedCards.map((card, i) => (
                <Card key={i} card={card} />
              ))}
            </div>
          </div>
          <div className={`challenge-verdict ${state.challengeResult.wasBS ? 'verdict-correct' : 'verdict-wrong'}`}>
            {state.challengeResult.wasBS ? (
              <p>It WAS BS! <strong>{state.players[state.challengeResult.loserIndex].name}</strong> picks up the pile.</p>
            ) : (
              <p>It was NOT BS! <strong>{state.players[state.challengeResult.loserIndex].name}</strong> picks up the pile.</p>
            )}
          </div>
        </div>
      )}

      {/* Play area */}
      {state.phase === 'playing' && (
        <div className="play-area">
          <div className="pile-section">
            <div className="pile">
              {state.centerPileCount > 0 ? (
                <>
                  <div className="pile-stack">
                    {Array.from({ length: Math.min(state.centerPileCount, 5) }, (_, i) => (
                      <div key={i} className="card card-back pile-card" style={{ transform: `rotate(${(i - 2) * 8}deg)` }} />
                    ))}
                  </div>
                  <span className="pile-count">{state.centerPileCount} card{state.centerPileCount !== 1 ? 's' : ''}</span>
                </>
              ) : (
                <span className="pile-empty">Pile is empty</span>
              )}
            </div>
          </div>

          <div className="rank-display">
            Current rank: <strong>{state.currentRank}</strong>
          </div>

          {state.lastPlay && (
            <div className="last-play-info">
              {state.players[state.lastPlay.playerIndex].name} played {state.lastPlay.cardCount} card{state.lastPlay.cardCount !== 1 ? 's' : ''} of {state.lastPlay.declaredRank}
            </div>
          )}

          <div className="action-buttons">
            {canPlay && (
              <button className="btn btn-primary" onClick={handlePlay} disabled={selectedIndices.size === 0}>
                Play {selectedIndices.size} card{selectedIndices.size !== 1 ? 's' : ''} as {state.currentRank}
              </button>
            )}
            {canCallBS && (
              <>
                <button className="btn btn-danger" onClick={onCallBS}>Call BS!</button>
                <button className="btn btn-secondary" onClick={onPass}>Pass</button>
              </>
            )}
            {!isYourTurn && state.phase === 'playing' && (
              <p className="waiting-text">Waiting for {currentPlayer.name}...</p>
            )}
          </div>
        </div>
      )}

      {/* Your hand */}
      <div className="player-hand">
        <div className="hand-cards">
          {state.yourCards.map((card, i) => (
            <Card
              key={`${card.rank}-${card.suit}`}
              card={card}
              selected={selectedIndices.has(i)}
              onClick={() => handleToggleCard(i)}
            />
          ))}
        </div>
      </div>

      {/* All players status */}
      <div className="player-status">
        {state.players.map((p, i) => (
          <div key={p.id} className={`status-chip ${i === state.currentPlayerIndex ? 'status-active' : ''} ${p.isOut ? 'status-out' : ''} ${i === state.yourPlayerIndex ? 'status-you' : ''}`}>
            {p.name}{i === state.yourPlayerIndex ? ' (you)' : ''}: {p.cardCount}
          </div>
        ))}
      </div>
    </div>
  );
}
