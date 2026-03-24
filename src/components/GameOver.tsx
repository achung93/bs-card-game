interface GameOverProps {
  winnerName: string;
  onPlayAgain: () => void;
}

export default function GameOver({ winnerName, onPlayAgain }: GameOverProps) {
  return (
    <div className="game-over">
      <h1>Game Over!</h1>
      <div className="winner-name">{winnerName}</div>
      <p>got rid of all their cards and wins!</p>
      <button className="btn btn-primary" onClick={onPlayAgain}>
        Play Again
      </button>
    </div>
  );
}
