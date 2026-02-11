
import React, { useState, useEffect } from 'react';
import { BoardState, PieceColor, Move, Piece } from '../types';
import { Board } from './Board';
import { Button } from './Button';
import { applyMove, createInitialBoard, BOARD_SIZE } from '../services/gameLogic';

interface TestArenaScreenProps {
  onBack: () => void;
}

export const TestArenaScreen: React.FC<TestArenaScreenProps> = ({ onBack }) => {
  const [board, setBoard] = useState<BoardState>(createInitialBoard());
  const [turn, setTurn] = useState<PieceColor>('WHITE');
  const [history, setHistory] = useState<Move[]>([]);

  const handleMove = (move: Move) => {
    // In "at once" mode, we just apply the full result
    const { newBoard } = applyMove(board, move);
    
    setBoard(newBoard);
    setTurn(turn === 'WHITE' ? 'RED' : 'WHITE');
    setHistory([...history, move]);
  };

  const resetBoard = () => {
    setBoard(createInitialBoard());
    setTurn('WHITE');
    setHistory([]);
  };

  const toggleTurnManual = () => {
    setTurn(turn === 'WHITE' ? 'RED' : 'WHITE');
  };

  return (
    <div className="flex flex-col h-full bg-[#050505] p-4 pb-24 overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <button onClick={onBack} className="text-[#22ff52] flex items-center gap-1 font-header uppercase tracking-tighter"><span className="text-2xl">←</span> Voltar</button>
        <div className="text-center">
          <h2 className="text-[#22ff52] font-header text-xl tracking-widest uppercase">Arena de Teste</h2>
          <span className="text-[10px] text-zinc-500 uppercase tracking-widest">Modo Local - Ambos os lados</span>
        </div>
        <div className="w-10"></div>
      </div>
      <div className="bg-zinc-900/50 p-3 rounded-xl neon-border mb-4 text-center">
        <div className="text-xs text-zinc-500 uppercase tracking-widest mb-1">Turno Atual</div>
        <div className={`font-header text-xl font-bold uppercase ${turn === 'WHITE' ? 'text-zinc-100' : 'text-red-500'}`}>{turn === 'WHITE' ? 'Brancas' : 'Vermelhas'}</div>
      </div>
      <div className="flex-1 flex items-center justify-center my-2">
        {/* activePiecePos is no longer needed for step-by-step logic */}
        <Board board={board} turn={turn} playerColor={turn} onMove={handleMove} theme="neon" />
      </div>
      <div className="grid grid-cols-2 gap-4 mt-6">
        <Button variant="secondary" onClick={toggleTurnManual}>Inverter Turno</Button>
        <Button variant="danger" onClick={resetBoard}>Resetar</Button>
      </div>
      <div className="mt-6">
        <h3 className="text-xs text-zinc-500 uppercase tracking-widest mb-2">Histórico de Lances ({history.length})</h3>
        <div className="bg-zinc-900/30 rounded-lg p-2 max-h-32 overflow-y-auto text-[10px] font-mono border border-zinc-800/50">
          {history.length === 0 ? <div className="text-zinc-600 italic">Nenhum lance realizado</div> : (
            <div className="grid grid-cols-2 gap-x-4">
              {history.map((m, i) => (
                <div key={i} className="border-b border-zinc-800 py-1"><span className="text-zinc-500 mr-2">{i + 1}.</span>{String.fromCharCode(97 + m.from.c)}{8 - m.from.r} → {String.fromCharCode(97 + m.to.c)}{8 - m.to.r}{m.captures && <span className="text-red-400 ml-1">x{m.captures.length}</span>}</div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
        <p className="text-[10px] text-blue-300 leading-relaxed uppercase font-header">A captura múltipla agora é executada inteira em um só clique, conforme a Lei da Maioria.</p>
      </div>
    </div>
  );
};
