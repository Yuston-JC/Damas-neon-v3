
export type PieceColor = 'WHITE' | 'RED';
export type PieceType = 'MAN' | 'KING';

export interface Piece {
  id: string;
  color: PieceColor;
  type: PieceType;
  position: { r: number; c: number };
}

export type BoardState = (Piece | null)[][];

export interface Player {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  color?: PieceColor;
  isReady: boolean;
  timeLeft: number;
}

export interface Move {
  from: { r: number; c: number };
  to: { r: number; c: number };
  captures?: { r: number; c: number }[];
  isPromotion?: boolean;
  weight?: number; // Total pieces value in this sequence (King=2, Man=1)
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export enum RoomStatus {
  WAITING = 'WAITING',
  READY = 'READY',
  PLAYING = 'PLAYING',
  FINISHED = 'FINISHED'
}

export interface Room {
  id: string;
  name: string;
  isPrivate: boolean;
  ownerId: string;
  players: Player[];
  spectators: Player[];
  status: RoomStatus;
  turn: PieceColor;
  activePiecePos?: { r: number; c: number } | null;
  timer: number;
  increment: number;
  theme: string;
  history: Move[];
  messages: ChatMessage[];
  winnerId?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
}
