
import React, { useState, useEffect } from 'react';
import { BoardState, PieceColor, Move, Piece } from '../types';
import { getPossibleMoves, applyMove, BOARD_SIZE } from '../services/gameLogic';
import { THEMES } from '../constants';

interface BoardProps {
  board: BoardState;
  turn: PieceColor;
  activePiecePos?: { r: number, c: number } | null;
  playerColor?: PieceColor;
  onMove: (move: Move) => void;
  theme: keyof typeof THEMES;
}

export const Board: React.FC<BoardProps> = ({ board, turn, activePiecePos, playerColor, onMove, theme }) => {
  const [selectedPiece, setSelectedPiece] = useState<{ r: number, c: number } | null>(null);
  const [availableMoves, setAvailableMoves] = useState<Move[]>([]);
  const [possibleTurnMoves, setPossibleTurnMoves] = useState<Move[]>([]);

  // Calculate valid moves
  useEffect(() => {
    const moves = getPossibleMoves(board, turn, activePiecePos);
    setPossibleTurnMoves(moves);
    
    // Auto-select active piece if it's the only one that can move
    if (activePiecePos) {
      setSelectedPiece(activePiecePos);
      setAvailableMoves(moves.filter(m => m.from.r === activePiecePos.r && m.from.c === activePiecePos.c));
    } else {
      setSelectedPiece(null);
      setAvailableMoves([]);
    }
  }, [board, turn, activePiecePos]);

  const handleSquareClick = (r: number, c: number) => {
    if (!playerColor || turn !== playerColor) return;

    // If there's an active piece from a previous jump, we can't change selection
    if (activePiecePos && (r !== activePiecePos.r || c !== activePiecePos.c)) {
      // Allow clicking on a move target directly
      const move = availableMoves.find(m => m.to.r === r && m.to.c === c);
      if (move) {
        onMove(move);
      }
      return;
    }

    const piece = board[r][c];

    // Select piece
    if (piece && piece.color === turn) {
      const pieceMoves = possibleTurnMoves.filter(m => m.from.r === r && m.from.c === c);
      if (pieceMoves.length > 0) {
        setSelectedPiece({ r, c });
        setAvailableMoves(pieceMoves);
        return;
      }
    }

    // Attempt move
    const move = availableMoves.find(m => m.to.r === r && m.to.c === c);
    if (move) {
      onMove(move);
      if (!activePiecePos) {
        setSelectedPiece(null);
        setAvailableMoves([]);
      }
    } else if (!activePiecePos) {
      setSelectedPiece(null);
      setAvailableMoves([]);
    }
  };

  const currentTheme = THEMES[theme] || THEMES.neon;

  const renderSquare = (r: number, c: number) => {
    const isDark = (r + c) % 2 !== 0;
    const piece = board[r][c];
    const isSelected = selectedPiece?.r === r && selectedPiece?.c === c;
    const isMoveTarget = availableMoves.some(m => m.to.r === r && m.to.c === c);
    const isMustJumpSource = !selectedPiece && possibleTurnMoves.some(m => m.from.r === r && m.from.c === c && m.captures);

    return (
      <div
        key={`${r}-${c}`}
        onClick={() => handleSquareClick(r, c)}
        className={`relative aspect-square flex items-center justify-center cursor-pointer transition-colors duration-200
          ${isDark ? currentTheme.dark : currentTheme.light}
          ${isMustJumpSource ? 'ring-2 ring-yellow-400 ring-inset ring-opacity-50' : ''}
          ${isMoveTarget ? 'hover:bg-green-500/40' : ''}
          ${activePiecePos && activePiecePos.r === r && activePiecePos.c === c ? 'ring-4 ring-[#22ff52] ring-inset' : ''}
        `}
      >
        {isMoveTarget && (
          <div className="absolute w-4 h-4 rounded-full bg-green-500/60 shadow-[0_0_10px_#22ff52]" />
        )}
        {piece && (
          <div
            className={`w-4/5 h-4/5 rounded-full flex items-center justify-center transition-transform duration-150 transform
              ${isSelected ? 'scale-110 shadow-[0_0_20px_rgba(255,255,255,0.5)] z-10' : 'scale-100'}
              ${piece.color === 'WHITE' ? 'bg-zinc-100 border-4 border-zinc-300' : 'bg-red-600 border-4 border-red-800'}
              shadow-lg
            `}
          >
            {piece.type === 'KING' && <span className={`text-xl font-bold ${piece.color === 'WHITE' ? 'text-zinc-400' : 'text-red-300'}`}>★</span>}
          </div>
        )}
      </div>
    );
  };

  const displayRows = playerColor === 'RED' ? Array.from({ length: 8 }, (_, i) => i) : Array.from({ length: 8 }, (_, i) => 7 - i).reverse();

  return (
    <div className={`grid grid-cols-8 grid-rows-8 w-full max-w-[500px] aspect-square border-8 ${currentTheme.border} rounded-lg overflow-hidden shadow-2xl mx-auto`}>
      {displayRows.map(r => Array.from({ length: 8 }, (_, c) => renderSquare(r, c)))}
    </div>
  );
};
