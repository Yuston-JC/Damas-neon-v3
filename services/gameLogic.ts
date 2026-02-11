
import { PieceColor, PieceType, BoardState, Move, Piece } from '../types';

export const BOARD_SIZE = 8;

export const createInitialBoard = (): BoardState => {
  const board: BoardState = Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(null));
  
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 !== 0) {
        if (r < 3) {
          board[r][c] = { id: `red-${r}-${c}`, color: 'RED', type: 'MAN', position: { r, c } };
        } else if (r > 4) {
          board[r][c] = { id: `white-${r}-${c}`, color: 'WHITE', type: 'MAN', position: { r, c } };
        }
      }
    }
  }
  return board;
};

const isWithinBounds = (r: number, c: number) => r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;

export const getPossibleMoves = (board: BoardState, turn: PieceColor, _activePiecePos?: { r: number, c: number } | null): Move[] => {
  const jumpMoves: Move[] = [];
  
  // 1. Encontrar todas as sequências de captura possíveis
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (piece && piece.color === turn) {
        const pieceJumps = findJumpSequences(board, piece, r, c, []);
        jumpMoves.push(...pieceJumps);
      }
    }
  }

  // REGRA DE OURO: Lei da Maioria (Obrigatório capturar o maior número de peças)
  if (jumpMoves.length > 0) {
    const maxCaptures = Math.max(...jumpMoves.map(m => m.captures?.length || 0));
    // Se houver empate no número de capturas, a regra brasileira diz que caminhos que capturam mais damas têm prioridade
    const filteredByCount = jumpMoves.filter(m => (m.captures?.length || 0) === maxCaptures);
    const maxWeight = Math.max(...filteredByCount.map(m => m.weight || 0));
    return filteredByCount.filter(m => (m.weight || 0) >= maxWeight - 0.001);
  }

  // 2. Movimentos simples (apenas se não houver capturas disponíveis)
  const simpleMoves: Move[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      if (piece && piece.color === turn) {
        simpleMoves.push(...getSimpleMovesForPiece(board, piece, r, c));
      }
    }
  }

  return simpleMoves;
};

const getSimpleMovesForPiece = (board: BoardState, piece: Piece, r: number, c: number): Move[] => {
  const moves: Move[] = [];
  const dirs = piece.type === 'KING' ? [[1,1], [1,-1], [-1,1], [-1,-1]] : 
                (piece.color === 'WHITE' ? [[-1, 1], [-1, -1]] : [[1, 1], [1, -1]]);

  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    
    if (piece.type === 'KING') {
      while (isWithinBounds(nr, nc) && !board[nr][nc]) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
        nr += dr;
        nc += dc;
      }
    } else {
      if (isWithinBounds(nr, nc) && !board[nr][nc]) {
        moves.push({ from: { r, c }, to: { r: nr, c: nc } });
      }
    }
  }
  return moves;
};

const findJumpSequences = (board: BoardState, piece: Piece, r: number, c: number, capturedPositions: { r: number; c: number }[]): Move[] => {
  const paths: Move[] = [];
  const dirs = [[1,1], [1,-1], [-1,1], [-1,-1]];
  const opponent = piece.color === 'WHITE' ? 'RED' : 'WHITE';

  for (const [dr, dc] of dirs) {
    if (piece.type === 'MAN') {
      const midR = r + dr;
      const midC = c + dc;
      const endR = r + 2 * dr;
      const endC = c + 2 * dc;

      if (isWithinBounds(endR, endC) && 
          board[midR][midC] && board[midR][midC]?.color === opponent && 
          !capturedPositions.some(p => p.r === midR && p.c === midC) &&
          (!board[endR][endC] || (endR === piece.position.r && endC === piece.position.c))) {
        
        const capturedPiece = board[midR][midC]!;
        const weight = capturedPiece.type === 'KING' ? 1.01 : 1;
        const nextCaptures = [...capturedPositions, { r: midR, c: midC }];
        
        // Simulação temporária do tabuleiro para checar continuação
        const tempBoard = board.map(row => [...row]);
        tempBoard[midR][midC] = null; // Remove a peça capturada virtualmente
        
        const subSequences = findJumpSequences(tempBoard, { ...piece, position: { r: endR, c: endC } }, endR, endC, nextCaptures);
        
        if (subSequences.length > 0) {
          for (const ss of subSequences) {
            paths.push({ 
              from: piece.position, 
              to: ss.to, 
              captures: [{ r: midR, c: midC }, ...(ss.captures || [])],
              weight: weight + (ss.weight || 0) 
            });
          }
        } else {
          paths.push({ 
            from: piece.position, 
            to: { r: endR, c: endC }, 
            captures: [{ r: midR, c: midC }], 
            weight: weight 
          });
        }
      }
    } else {
      // Lógica de Dama (Pode voar e capturar à distância)
      let midR = r + dr;
      let midC = c + dc;
      while (isWithinBounds(midR, midC) && !board[midR][midC]) {
        midR += dr;
        midC += dc;
      }

      if (isWithinBounds(midR, midC) && 
          board[midR][midC]?.color === opponent && 
          !capturedPositions.some(p => p.r === midR && p.c === midC)) {
        
        const capturedPiece = board[midR][midC]!;
        const weight = capturedPiece.type === 'KING' ? 1.01 : 1;
        
        let endR = midR + dr;
        let endC = midC + dc;
        while (isWithinBounds(endR, endC)) {
          const isEmpty = !board[endR][endC] || (endR === piece.position.r && endC === piece.position.c);
          if (!isEmpty) break;

          const tempBoard = board.map(row => [...row]);
          tempBoard[midR][midC] = null;

          const nextCaptures = [...capturedPositions, { r: midR, c: midC }];
          const subSequences = findJumpSequences(tempBoard, { ...piece, position: { r: endR, c: endC } }, endR, endC, nextCaptures);
          
          if (subSequences.length > 0) {
            for (const ss of subSequences) {
              paths.push({ 
                from: piece.position, 
                to: ss.to, 
                captures: [{ r: midR, c: midC }, ...(ss.captures || [])],
                weight: weight + (ss.weight || 0)
              });
            }
          } else {
            paths.push({ 
              from: piece.position, 
              to: { r: endR, c: endC }, 
              captures: [{ r: midR, c: midC }],
              weight: weight 
            });
          }
          endR += dr;
          endC += dc;
        }
      }
    }
  }
  return paths;
};

export const applyMove = (board: BoardState, move: Move): { newBoard: BoardState, promoted: boolean } => {
  const newBoard = board.map(row => [...row]);
  const piece = newBoard[move.from.r][move.from.c];
  if (!piece) return { newBoard, promoted: false };

  newBoard[move.from.r][move.from.c] = null;
  
  if (move.captures) {
    for (const cap of move.captures) {
      newBoard[cap.r][cap.c] = null;
    }
  }

  let promoted = false;
  let newType = piece.type;
  
  // Regra de Promoção Brasileira: Só promove se PARAR na última linha
  if (piece.type === 'MAN') {
    if ((piece.color === 'WHITE' && move.to.r === 0) || (piece.color === 'RED' && move.to.r === BOARD_SIZE - 1)) {
      newType = 'KING';
      promoted = true;
    }
  }

  newBoard[move.to.r][move.to.c] = { ...piece, type: newType, position: move.to };
  return { newBoard, promoted };
};

export const checkWinner = (board: BoardState, nextTurn: PieceColor): PieceColor | null => {
  const possibleMoves = getPossibleMoves(board, nextTurn);
  if (possibleMoves.length === 0) {
    // Se o próximo jogador não tem movimentos, o jogador anterior venceu
    return nextTurn === 'WHITE' ? 'RED' : 'WHITE';
  }
  return null;
};
