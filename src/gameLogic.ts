import type { Card, Suit, Rank, Player, GameState, LastPlay, ChallengeResult } from './types';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function dealCards(playerNames: string[]): GameState {
  const deck = shuffleDeck(createDeck());
  const players: Player[] = playerNames.map((name, i) => ({
    id: i,
    name,
    cards: [],
    isOut: false,
  }));

  for (let i = 0; i < deck.length; i++) {
    players[i % players.length].cards.push(deck[i]);
  }

  // Sort each player's hand
  for (const player of players) {
    player.cards.sort(compareCards);
  }

  return {
    players,
    currentPlayerIndex: 0,
    currentRank: 'A',
    centerPile: [],
    phase: 'playing',
    lastPlay: null,
    winner: null,
    challengeResult: null,
  };
}

export function compareCards(a: Card, b: Card): number {
  const rankDiff = RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank);
  if (rankDiff !== 0) return rankDiff;
  return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
}

export function nextRank(rank: Rank): Rank {
  const idx = RANKS.indexOf(rank);
  return RANKS[(idx + 1) % RANKS.length];
}

export function playCards(state: GameState, cardIndices: number[]): GameState {
  const player = state.players[state.currentPlayerIndex];
  const actualCards = cardIndices.map(i => player.cards[i]);
  const remainingCards = player.cards.filter((_, i) => !cardIndices.includes(i));

  const newPlayers = state.players.map((p, i) =>
    i === state.currentPlayerIndex ? { ...p, cards: remainingCards, isOut: remainingCards.length === 0 } : p
  );

  const lastPlay: LastPlay = {
    playerIndex: state.currentPlayerIndex,
    cardCount: cardIndices.length,
    declaredRank: state.currentRank,
    actualCards,
  };

  // Check if this player just won
  if (remainingCards.length === 0) {
    return {
      ...state,
      players: newPlayers,
      centerPile: [...state.centerPile, ...actualCards],
      lastPlay,
      winner: state.currentPlayerIndex,
      phase: 'game-over',
    };
  }

  const nextPlayerIdx = getNextActivePlayer(newPlayers, state.currentPlayerIndex);

  return {
    ...state,
    players: newPlayers,
    centerPile: [...state.centerPile, ...actualCards],
    lastPlay,
    currentPlayerIndex: nextPlayerIdx,
    phase: 'pass-device',
  };
}

export function callBS(state: GameState, callerIndex: number): GameState {
  if (!state.lastPlay) return state;

  const { actualCards, declaredRank } = state.lastPlay;
  const wasBS = !actualCards.every(c => c.rank === declaredRank);
  const loserIndex = wasBS ? state.lastPlay.playerIndex : callerIndex;

  const pileCards = [...state.centerPile];
  const newPlayers = state.players.map((p, i) => {
    if (i === loserIndex) {
      const newCards = [...p.cards, ...pileCards].sort(compareCards);
      return { ...p, cards: newCards, isOut: false };
    }
    return p;
  });

  // If the player who played cards had 0 and gets pile back, they're no longer out
  // (handled above by setting isOut: false for loser)

  const challengeResult: ChallengeResult = {
    callerIndex,
    wasBS,
    loserIndex,
    revealedCards: actualCards,
    declaredRank,
  };

  return {
    ...state,
    players: newPlayers,
    centerPile: [],
    challengeResult,
    phase: 'challenge-result',
  };
}

export function advanceAfterChallenge(state: GameState): GameState {
  if (!state.challengeResult) return state;

  const { loserIndex } = state.challengeResult;
  const nextPlayerIdx = getNextActivePlayer(state.players, loserIndex === 0 ? state.players.length - 1 : loserIndex - 1);

  // After a challenge, the rank resets to whatever the loser starts with
  // Actually in standard BS, after a challenge the rank advances from where it was
  const newRank = state.lastPlay ? nextRank(state.lastPlay.declaredRank) : state.currentRank;

  return {
    ...state,
    currentPlayerIndex: nextPlayerIdx,
    currentRank: newRank,
    lastPlay: null,
    challengeResult: null,
    phase: 'pass-device',
  };
}

export function advanceFromPassDevice(state: GameState): GameState {
  return {
    ...state,
    phase: 'playing',
  };
}

export function advanceTurnWithoutChallenge(state: GameState): GameState {
  // Player declines to call BS — clear lastPlay so they can now play cards
  const newRank = nextRank(state.currentRank);
  return {
    ...state,
    currentRank: newRank,
    lastPlay: null,
    phase: 'playing',
  };
}

function getNextActivePlayer(players: Player[], currentIndex: number): number {
  let next = (currentIndex + 1) % players.length;
  let safety = 0;
  while (players[next].isOut && safety < players.length) {
    next = (next + 1) % players.length;
    safety++;
  }
  return next;
}

export function suitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades': return '\u2660';
    case 'hearts': return '\u2665';
    case 'diamonds': return '\u2666';
    case 'clubs': return '\u2663';
  }
}

export function isRedSuit(suit: Suit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}
