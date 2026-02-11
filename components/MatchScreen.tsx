
import React, { useState, useEffect, useRef } from 'react';
import { Room, UserProfile, Move, PieceColor, RoomStatus, ChatMessage } from '../types';
import { Board } from './Board';
import { Button } from './Button';
import { THEMES } from '../constants';
import { applyMove, createInitialBoard } from '../services/gameLogic';
import { audio } from '../services/audio';

interface MatchScreenProps {
  room: Room;
  currentUser: UserProfile;
  onMove: (move: Move) => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onBack: () => void;
  onSendMessage: (text: string) => void;
}

export const MatchScreen: React.FC<MatchScreenProps> = ({ room, currentUser, onMove, onResign, onOfferDraw, onBack, onSendMessage }) => {
  const [board, setBoard] = useState(createInitialBoard());
  const [p1Timer, setP1Timer] = useState(room.timer * 60);
  const [p2Timer, setP2Timer] = useState(room.timer * 60);
  const [chatText, setChatText] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const lastHistoryLength = useRef(room.history.length);
  const lastMessageId = useRef<string | null>(null);

  const p1 = room.players[0];
  const p2 = room.players[1];
  const myPlayer = room.players.find(p => p.id === currentUser.id);
  const myColor = myPlayer?.color;

  // Timers
  useEffect(() => {
    if (room.status !== RoomStatus.PLAYING) return;
    const interval = setInterval(() => {
      if (room.turn === p1?.color) setP1Timer(t => Math.max(0, t - 1));
      else if (p2) setP2Timer(t => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [room.status, room.turn, p1?.color, p2?.color]);

  // Sync Board & SFX
  useEffect(() => {
    let currentBoard = createInitialBoard();
    if (room.history && room.history.length > 0) {
      room.history.forEach(move => {
        const { newBoard } = applyMove(currentBoard, move);
        currentBoard = newBoard;
      });
    }
    setBoard(currentBoard);

    // Play move/capture sound
    if (room.history.length > lastHistoryLength.current) {
      const lastMove = room.history[room.history.length - 1];
      if (lastMove.captures && lastMove.captures.length > 0) {
        audio.playCapture();
      } else {
        audio.playMove();
      }
      lastHistoryLength.current = room.history.length;
    }
  }, [room.history]);

  // Game End SFX
  useEffect(() => {
    if (room.status === RoomStatus.FINISHED) {
      if (room.winnerId === currentUser.id) audio.playWin();
      else if (room.winnerId) audio.playLose();
    }
  }, [room.status, room.winnerId]);

  // Chat SFX & Auto-scroll
  useEffect(() => {
    const messages = room.messages || [];
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.id !== lastMessageId.current) {
      if (lastMsg.senderId !== currentUser.id) {
        audio.playNotify();
      }
      lastMessageId.current = lastMsg.id;
      setTimeout(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [room.messages]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    onSendMessage(chatText.trim());
    setChatText('');
  };

  const isWinner = room.winnerId === currentUser.id;
  const isFinished = room.status === RoomStatus.FINISHED;

  return (
    <div className="flex flex-col h-full bg-[#050505] relative overflow-hidden animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center p-4 border-b border-zinc-900 bg-black/50 z-10">
        <button onClick={onBack} className="text-[#22ff52] hover:brightness-125 transition-all flex items-center gap-1 font-header uppercase tracking-tighter">
          <span className="text-2xl">←</span> Sair
        </button>
        <div className="text-center">
          <h2 className="text-[#22ff52] font-header text-lg tracking-widest">{room.name}</h2>
          <span className="text-[10px] text-zinc-500 uppercase tracking-widest">
            {isFinished ? 'Fim de Jogo' : 'Arena Ativa'}
          </span>
        </div>
        <button 
          onClick={() => setIsChatOpen(!isChatOpen)}
          className={`relative p-2 rounded-lg transition-all ${isChatOpen ? 'bg-[#22ff52] text-black' : 'bg-zinc-900 text-[#22ff52]'}`}
        >
          <span className="text-xl">💬</span>
          {!isChatOpen && (room.messages || []).length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[8px] w-4 h-4 rounded-full flex items-center justify-center border border-black animate-bounce">
              !
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col pb-24">
        {/* Oponente */}
        <div className="flex items-center justify-between mb-4 bg-zinc-900/50 p-3 rounded-xl neon-border">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full border-2 overflow-hidden ${p2?.color === 'RED' ? 'border-red-500 shadow-[0_0_10px_rgba(239,68,68,0.3)]' : 'border-white shadow-[0_0_10px_rgba(255,255,255,0.3)]'}`}>
               <img src={p2?.avatar || 'https://api.dicebear.com/7.x/avataaars/svg?seed=Opponent'} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="font-header text-lg truncate max-w-[120px]">{p2?.name || 'Aguardando...'}</div>
              <div className="text-[10px] text-zinc-500">OPONENTE</div>
            </div>
          </div>
          <div className={`font-header text-2xl px-3 py-1 rounded bg-black/40 ${room.turn === p2?.color && !isFinished ? 'text-red-500 animate-pulse' : 'text-zinc-600'}`}>
            {p2 ? formatTime(p2Timer) : '--:--'}
          </div>
        </div>

        {/* Tabuleiro */}
        <div className="flex-1 flex items-center justify-center my-4">
          <Board 
            board={board} 
            turn={room.turn} 
            activePiecePos={room.activePiecePos} 
            playerColor={myColor} 
            onMove={onMove} 
            theme={room.theme as any} 
          />
        </div>

        {/* Você */}
        <div className="flex items-center justify-between mt-4 bg-zinc-900/50 p-3 rounded-xl neon-border border-[#22ff52]/40">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full border-2 overflow-hidden ${myColor === 'RED' ? 'border-red-500' : 'border-white shadow-[0_0_10px_#22ff5244]'}`}>
              <img src={currentUser.avatar} className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="font-header text-lg truncate max-w-[120px]">{currentUser.name}</div>
              <div className="text-[10px] text-[#22ff52] font-bold">RATING: {currentUser.rating}</div>
            </div>
          </div>
          <div className={`font-header text-2xl px-3 py-1 rounded bg-black/40 ${room.turn === myColor && !isFinished ? 'text-[#22ff52] animate-pulse' : 'text-zinc-600'}`}>
            {formatTime(p1Timer)}
          </div>
        </div>

        {room.status === RoomStatus.PLAYING && (
          <div className="grid grid-cols-2 gap-4 mt-6">
            <Button variant="danger" onClick={onResign} className="text-xs !py-3">Abandonar</Button>
            <Button variant="secondary" onClick={onOfferDraw} className="text-xs !py-3">Empate</Button>
          </div>
        )}

        {isFinished && (
          <div className="mt-6 bg-zinc-900 p-6 rounded-xl border border-yellow-500/50 text-center animate-in fade-in zoom-in duration-500 shadow-[0_0_30px_rgba(34,255,82,0.1)]">
            <h3 className={`text-3xl font-header mb-2 uppercase tracking-widest ${isWinner ? 'text-[#22ff52]' : 'text-red-500'}`}>
              {isWinner ? '🏆 VITÓRIA!' : room.winnerId ? '💀 DERROTA' : '🤝 EMPATE'}
            </h3>
            <p className="text-zinc-400 text-xs mb-6 font-header">
              {isWinner 
                ? 'Seu domínio estratégico foi absoluto!' 
                : room.winnerId ? 'Você foi superado. Tente novamente!' : 'Equilíbrio total entre os mestres.'}
            </p>
            <Button onClick={onBack} className="w-full py-4">Voltar ao Lobby</Button>
          </div>
        )}
      </div>

      {/* Chat Overlay */}
      <div className={`fixed inset-x-0 bottom-0 z-50 transition-all duration-300 transform ${isChatOpen ? 'translate-y-0 h-[70%]' : 'translate-y-full h-0'}`}>
        <div className="h-full bg-zinc-950 border-t-2 border-[#22ff52] flex flex-col shadow-[0_-20px_50px_rgba(0,0,0,0.9)] max-w-md mx-auto relative">
          <div className="flex justify-between items-center p-4 border-b border-zinc-900 bg-black/60">
            <h3 className="font-header text-[#22ff52] text-lg tracking-widest uppercase">Chat da Arena</h3>
            <button onClick={() => setIsChatOpen(false)} className="text-zinc-500 hover:text-white p-2 text-xl font-bold">✕</button>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#050505]">
            {(room.messages || []).length === 0 ? (
              <div className="text-zinc-700 text-center italic text-xs mt-10 uppercase tracking-widest">A arena está silenciosa...</div>
            ) : (
              room.messages.map(msg => (
                <div key={msg.id} className={`flex flex-col ${msg.senderId === currentUser.id ? 'items-end' : 'items-start'}`}>
                  <span className="text-[8px] text-zinc-600 uppercase mb-1 px-2">{msg.senderName}</span>
                  <div className={`px-4 py-2 rounded-2xl max-w-[85%] text-sm font-medium ${msg.senderId === currentUser.id ? 'bg-[#22ff52] text-black rounded-tr-none shadow-[0_0_10px_rgba(34,255,82,0.2)]' : 'bg-zinc-800 text-white rounded-tl-none border border-zinc-700'}`}>
                    {msg.text}
                  </div>
                </div>
              ))
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSend} className="p-4 bg-zinc-900 border-t border-zinc-800 flex gap-2 pb-6">
            <input 
              value={chatText}
              onChange={e => setChatText(e.target.value)}
              placeholder="Digite aqui..."
              className="flex-1 bg-black border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white focus:border-[#22ff52] outline-none transition-all shadow-inner"
            />
            <button 
              type="submit" 
              className="bg-[#22ff52] text-black font-header font-bold px-6 py-3 rounded-xl transition-all hover:brightness-110 active:scale-95 shadow-[0_0_15px_rgba(34,255,82,0.4)] uppercase text-sm"
            >
              ENVIAR
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
