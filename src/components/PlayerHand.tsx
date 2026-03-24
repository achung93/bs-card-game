import type { Card as CardType } from '../types';
import Card from './Card';

interface PlayerHandProps {
  cards: CardType[];
  selectedIndices: Set<number>;
  onToggleCard: (index: number) => void;
}

export default function PlayerHand({ cards, selectedIndices, onToggleCard }: PlayerHandProps) {
  return (
    <div className="player-hand">
      <div className="hand-cards">
        {cards.map((card, i) => (
          <Card
            key={`${card.rank}-${card.suit}`}
            card={card}
            selected={selectedIndices.has(i)}
            onClick={() => onToggleCard(i)}
          />
        ))}
      </div>
    </div>
  );
}
