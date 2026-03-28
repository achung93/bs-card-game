export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: number;
  name: string;
  cards: Card[];
  isOut: boolean;
}

export type GamePhase = 'setup' | 'playing' | 'pass-device' | 'challenge-result' | 'game-over';

export interface LastPlay {
  playerIndex: number;
  cardCount: number;
  declaredRank: Rank;
  actualCards: Card[];
}

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  currentRank: Rank;
  centerPile: Card[];
  phase: GamePhase;
  lastPlay: LastPlay | null;
  winner: number | null;
  challengeResult: ChallengeResult | null;
}

export interface ChallengeResult {
  callerIndex: number;
  wasBS: boolean;
  loserIndex: number;
  revealedCards: Card[];
  declaredRank: Rank;
}

// ===== Multiplayer Types =====

export interface LobbyPlayer {
  id: number;
  name: string;
  connected: boolean;
}

export interface ClientGameState {
  players: { id: number; name: string; cardCount: number; isOut: boolean }[];
  yourPlayerIndex: number;
  yourCards: Card[];
  currentPlayerIndex: number;
  currentRank: Rank;
  centerPileCount: number;
  phase: GamePhase;
  lastPlay: { playerIndex: number; cardCount: number; declaredRank: Rank } | null;
  winner: number | null;
  challengeResult: ChallengeResult | null;
}

// Client → Server messages
export type ClientMessage =
  | { type: 'create-room'; playerName: string }
  | { type: 'join-room'; roomCode: string; playerName: string }
  | { type: 'start-game' }
  | { type: 'play-cards'; cardIndices: number[] }
  | { type: 'call-bs' }
  | { type: 'pass' };

// Server → Client messages
export type ServerMessage =
  | { type: 'room-created'; roomCode: string; playerId: number }
  | { type: 'room-joined'; roomCode: string; playerId: number; players: LobbyPlayer[] }
  | { type: 'lobby-update'; players: LobbyPlayer[] }
  | { type: 'game-state'; state: ClientGameState }
  | { type: 'error'; message: string };
