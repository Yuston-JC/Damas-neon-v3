
import React from 'react';
import { Button } from './Button';

interface WelcomeScreenProps {
  onStart: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onStart }) => {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center p-8 bg-gradient-to-b from-[#050505] to-[#0a1a0a] text-center">
      <div className="mb-12 animate-pulse">
        <div className="w-32 h-32 border-4 border-[#22ff52] rounded-3xl flex items-center justify-center shadow-[0_0_30px_rgba(34,255,82,0.4)] rotate-12 mx-auto">
          <div className="grid grid-cols-2 grid-rows-2 w-20 h-20">
            <div className="bg-[#22ff52]"></div>
            <div className="bg-transparent"></div>
            <div className="bg-transparent"></div>
            <div className="bg-[#22ff52]"></div>
          </div>
        </div>
      </div>
      
      <h1 className="text-5xl font-header font-bold neon-text tracking-tighter mb-4 uppercase">
        Neon<br/>Checkers
      </h1>
      
      <p className="text-zinc-400 font-header text-lg uppercase tracking-widest mb-12 max-w-[250px]">
        O jogo de damas do futuro, hoje.
      </p>

      <div className="w-full space-y-4 max-w-[280px]">
        <Button onClick={onStart} className="w-full py-5 text-xl tracking-widest">
          Iniciar Experiência
        </Button>
        <p className="text-[10px] text-zinc-600 uppercase tracking-widest">
          Multiplayer em Tempo Real • Ranking • Torneios
        </p>
      </div>
    </div>
  );
};
