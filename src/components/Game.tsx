import { useState, useCallback } from 'react';
import type { GameState } from '../types';
import { playCards, callBS, advanceAfterChallenge, advanceFromPassDevice, advanceTurnWithoutChallenge } from '../gameLogic';
import PlayerHand from './PlayerHand';
import PlayArea from './PlayArea';
import PassDevice from './PassDevice';
import ChallengeResult from './ChallengeResult';
import GameOver from './GameOver';

interface GameProps {
  initialState: GameState;
  onPlayAgain: () => void;
}

export default function Game({ initialState, onPlayAgain }: GameProps) {
  const [state, setState] = useState<GameState>(initialState);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

  const currentPlayer = state.players[state.currentPlayerIndex];

  const handleToggleCard = useCallback((index: number) => {
    setSelectedIndices(prev => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const handlePlay = () => {
    if (selectedIndices.size === 0) return;
    const indices = Array.from(selectedIndices).sort((a, b) => a - b);
    setState(prev => playCards(prev, indices));
    setSelectedIndices(new Set());
  };

  const handleCallBS = () => {
    setState(prev => callBS(prev, prev.currentPlayerIndex));
  };

  const handlePass = () => {
    // Current player declines to call BS, advance turn
    setState(prev => advanceTurnWithoutChallenge(prev));
    setSelectedIndices(new Set());
  };

  const handleChallengeComplete = () => {
    setState(prev => advanceAfterChallenge(prev));
  };

  const handleDeviceReady = () => {
    setState(prev => advanceFromPassDevice(prev));
    setSelectedIndices(new Set());
  };

  if (state.phase === 'game-over' && state.winner !== null) {
    return <GameOver winnerName={state.players[state.winner].name} onPlayAgain={onPlayAgain} />;
  }

  if (state.phase === 'challenge-result' && state.challengeResult) {
    return (
      <ChallengeResult
        result={state.challengeResult}
        players={state.players}
        onContinue={handleChallengeComplete}
      />
    );
  }

  if (state.phase === 'pass-device') {
    return (
      <PassDevice
        playerName={currentPlayer.name}
        onReady={handleDeviceReady}
      />
    );
  }

  // phase === 'playing'
  // Player can call BS if someone else played last and it hasn't been resolved
  const canCallBSNow = state.lastPlay !== null && state.lastPlay.playerIndex !== state.currentPlayerIndex;
  // Player can play cards on their normal turn (not when they're deciding to call BS)
  const canPlayCards = !canCallBSNow;

  return (
    <div className="game">
      <div className="game-header">
        <span className="current-player-label">{currentPlayer.name}'s Turn</span>
        <span className="cards-remaining">{currentPlayer.cards.length} cards</span>
      </div>

      <PlayArea
        centerPileCount={state.centerPile.length}
        currentRank={state.currentRank}
        selectedCount={selectedIndices.size}
        canPlay={canPlayCards && !canCallBSNow}
        canCallBS={canCallBSNow}
        lastPlay={state.lastPlay}
        playerName={currentPlayer.name}
        onPlay={handlePlay}
        onCallBS={handleCallBS}
        onPass={handlePass}
      />

      <PlayerHand
        cards={currentPlayer.cards}
        selectedIndices={selectedIndices}
        onToggleCard={handleToggleCard}
      />

      <div className="player-status">
        {state.players.map((p, i) => (
          <div key={p.id} className={`status-chip ${i === state.currentPlayerIndex ? 'status-active' : ''} ${p.isOut ? 'status-out' : ''}`}>
            {p.name}: {p.cards.length}
          </div>
        ))}
      </div>
    </div>
  );
}
