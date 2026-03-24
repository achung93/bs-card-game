import type { ChallengeResult as ChallengeResultType, Player } from '../types';
import Card from './Card';

interface ChallengeResultProps {
  result: ChallengeResultType;
  players: Player[];
  onContinue: () => void;
}

export default function ChallengeResult({ result, players, onContinue }: ChallengeResultProps) {
  const caller = players[result.callerIndex];
  const loser = players[result.loserIndex];

  return (
    <div className="challenge-result">
      <h2>{caller.name} called BS!</h2>

      <div className="revealed-section">
        <p>Cards declared as <strong>{result.declaredRank}</strong>:</p>
        <div className="revealed-cards">
          {result.revealedCards.map((card, i) => (
            <Card key={i} card={card} />
          ))}
        </div>
      </div>

      <div className={`challenge-verdict ${result.wasBS ? 'verdict-correct' : 'verdict-wrong'}`}>
        {result.wasBS ? (
          <p>It WAS BS! <strong>{loser.name}</strong> picks up the pile.</p>
        ) : (
          <p>It was NOT BS! <strong>{loser.name}</strong> picks up the pile.</p>
        )}
      </div>

      <button className="btn btn-primary" onClick={onContinue}>
        Continue
      </button>
    </div>
  );
}
