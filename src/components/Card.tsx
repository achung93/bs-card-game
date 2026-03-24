import type { Card as CardType } from '../types';
import { suitSymbol, isRedSuit } from '../gameLogic';

interface CardProps {
  card: CardType;
  faceUp?: boolean;
  selected?: boolean;
  onClick?: () => void;
}

export default function Card({ card, faceUp = true, selected = false, onClick }: CardProps) {
  if (!faceUp) {
    return <div className="card card-back" />;
  }

  const red = isRedSuit(card.suit);
  const symbol = suitSymbol(card.suit);

  return (
    <div
      className={`card ${red ? 'card-red' : 'card-black'} ${selected ? 'card-selected' : ''}`}
      onClick={onClick}
    >
      <div className="card-corner card-top-left">
        <span className="card-rank">{card.rank}</span>
        <span className="card-suit">{symbol}</span>
      </div>
      <div className="card-center-suit">{symbol}</div>
      <div className="card-corner card-bottom-right">
        <span className="card-rank">{card.rank}</span>
        <span className="card-suit">{symbol}</span>
      </div>
    </div>
  );
}
