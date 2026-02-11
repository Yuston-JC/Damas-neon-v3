
import React, { useState, useEffect, useRef } from 'react';
import { Room, RoomStatus, UserProfile, Move, ChatMessage } from './types';
import { getRooms, createMockRoom, getCurrentUser, saveRoom, signOutUser, supabase, updatePlayerStats } from './services/multiplayer';
import { MatchScreen } from './components/MatchScreen';
import { TestArenaScreen } from './components/TestArenaScreen';
import { LoginScreen } from './components/LoginScreen';
import { Button } from './components/Button';
import { applyMove, createInitialBoard, checkWinner } from './services/gameLogic';

type View = 'LOGIN' | 'LOBBY' | 'GAME' | 'RANKING' | 'PROFILE' | 'CREATE_ROOM' | 'TEST_ARENA';

export default function App() {
  const [view, setView] = useState<View>('LOGIN');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoom, setActiveRoom] = useState<Room | null>(null);
  const [showExitModal, setShowExitModal] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'connecting' | 'error'>('connecting');
  
  const activeRoomRef = useRef<Room | null>(null);
  activeRoomRef.current = activeRoom;

  const fetchRooms = async () => {
    setIsRefreshing(true);
    const data = await getRooms();
    setRooms(data);
    setIsRefreshing(false);
  };

  useEffect(() => {
    const initialize = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        const localUser = getCurrentUser();
        if (localUser && localUser.id === session.user.id) {
          setUser(localUser);
          setView('LOBBY');
        } else {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
          
          if (profile) {
            setUser(profile);
            setView('LOBBY');
          }
        }
      }
      setIsInitializing(false);
    };

    initialize();
    fetchRooms();

    // Sincronização em tempo real aprimorada para visibilidade global de salas
    const channel = supabase
      .channel('arena-global-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms' }, (payload) => {
        console.log('Update de Sala Detectado:', payload);
        
        if (payload.eventType === 'INSERT') {
          const newRoom = payload.new as Room;
          setRooms(prev => {
            if (prev.find(r => r.id === newRoom.id)) return prev;
            return [newRoom, ...prev];
          });
        } 
        else if (payload.eventType === 'UPDATE') {
          const updatedRoom = payload.new as Room;
          setRooms(prev => prev.map(r => r.id === updatedRoom.id ? updatedRoom : r));
          
          if (activeRoomRef.current && activeRoomRef.current.id === updatedRoom.id) {
            setActiveRoom(updatedRoom);
          }
        } 
        else if (payload.eventType === 'DELETE') {
          const deletedId = payload.old.id;
          setRooms(prev => prev.filter(r => r.id !== deletedId));
          if (activeRoomRef.current?.id === deletedId) {
            setActiveRoom(null);
            setView('LOBBY');
          }
        }
      })
      .subscribe((status) => {
        console.log('Status do Canal Realtime:', status);
        if (status === 'SUBSCRIBED') setConnectionStatus('connected');
        if (status === 'CLOSED' || status === 'CHANNEL_ERROR') setConnectionStatus('error');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleLogin = (loggedUser: UserProfile) => {
    setUser(loggedUser);
    setView('LOBBY');
  };

  const handleLogout = async () => {
    await signOutUser();
    setUser(null);
    setView('LOGIN');
  };

  const handleCreateRoom = async (name: string, isPrivate: boolean, config: any) => {
    if (!user) return;
    const newRoom = await createMockRoom(name, isPrivate, user.id);
    const updatedRoom: Room = {
      ...newRoom,
      timer: config.timer,
      increment: config.increment,
      theme: config.theme,
      messages: [],
      players: [{
        ...user,
        color: 'WHITE',
        isReady: true,
        timeLeft: config.timer * 60
      }]
    };
    
    await saveRoom(updatedRoom);
    setActiveRoom(updatedRoom);
    setView('GAME');
  };

  const joinRoom = async (room: Room) => {
    if (!user) return;
    const isPlayer = room.players.some(p => p.id === user.id);
    const isSpectator = room.spectators.some(p => p.id === user.id);
    
    if (!isPlayer && !isSpectator) {
      if (room.players.length < 2) {
        room.players.push({
          ...user,
          color: room.players.length === 0 ? 'WHITE' : (room.players[0].color === 'WHITE' ? 'RED' : 'WHITE'),
          isReady: false,
          timeLeft: room.timer * 60
        });
      } else {
        room.spectators.push({ ...user, isReady: false, timeLeft: 0 });
      }
      await saveRoom(room);
    }
    
    setActiveRoom(room);
    setView('GAME');
  };

  const handleMove = async (move: Move) => {
    if (!activeRoom || !user) return;
    let currentBoard = createInitialBoard();
    activeRoom.history.forEach(m => {
      const { newBoard } = applyMove(currentBoard, m);
      currentBoard = newBoard;
    });
    
    const { newBoard } = applyMove(currentBoard, move);
    const newTurn = activeRoom.turn === 'WHITE' ? 'RED' : 'WHITE';
    
    const winnerColor = checkWinner(newBoard, newTurn);
    let status = RoomStatus.PLAYING;
    let winnerId = activeRoom.winnerId;

    if (winnerColor) {
      status = RoomStatus.FINISHED;
      const winner = activeRoom.players.find(p => p.color === winnerColor);
      const loser = activeRoom.players.find(p => p.color !== winnerColor);
      winnerId = winner?.id;
      
      if (winner) updatePlayerStats(winner.id, 'wins');
      if (loser) updatePlayerStats(loser.id, 'losses');
    }

    const updatedRoom: Room = {
      ...activeRoom,
      history: [...activeRoom.history, move],
      turn: newTurn,
      activePiecePos: null,
      status: status,
      winnerId: winnerId
    };
    setActiveRoom(updatedRoom);
    await saveRoom(updatedRoom);
  };

  const handleSendMessage = async (text: string) => {
    if (!activeRoom || !user) return;
    const newMessage: ChatMessage = {
      id: Math.random().toString(36).substr(2, 9),
      senderId: user.id,
      senderName: user.name,
      text,
      timestamp: Date.now()
    };
    const updatedRoom: Room = {
      ...activeRoom,
      messages: [...(activeRoom.messages || []), newMessage]
    };
    setActiveRoom(updatedRoom);
    await saveRoom(updatedRoom);
  };

  const handleLeaveRoom = async () => {
    if (!user) return;
    if (activeRoom) {
      const isSeated = activeRoom.players.some(p => p.id === user.id);
      if (isSeated && activeRoom.status === RoomStatus.PLAYING) {
        setShowExitModal(true);
      } else {
        const updatedPlayers = activeRoom.players.filter(p => p.id !== user.id);
        const updatedSpectators = activeRoom.spectators.filter(p => p.id !== user.id);
        const updatedRoom = { ...activeRoom, players: updatedPlayers, spectators: updatedSpectators };
        setActiveRoom(null);
        setView('LOBBY');
        await saveRoom(updatedRoom);
      }
    } else if (view === 'TEST_ARENA') {
      setView('LOBBY');
    }
  };

  const confirmExit = async () => {
    if (!user) return;
    if (activeRoom) {
      const isSeated = activeRoom.players.some(p => p.id === user.id);
      const winner = activeRoom.players.find(p => p.id !== user.id);
      const loser = activeRoom.players.find(p => p.id === user.id);

      if (isSeated && activeRoom.status === RoomStatus.PLAYING) {
        if (winner) updatePlayerStats(winner.id, 'wins');
        if (loser) updatePlayerStats(loser.id, 'losses');
      }

      const updatedPlayers = activeRoom.players.filter(p => p.id !== user.id);
      const updatedRoom: Room = { 
        ...activeRoom, 
        players: updatedPlayers, 
        status: RoomStatus.FINISHED,
        winnerId: winner?.id
      };
      await saveRoom(updatedRoom);
    }
    setActiveRoom(null);
    setShowExitModal(false);
    setView('LOBBY');
  };

  if (isInitializing) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black">
        <div className="text-[#22ff52] font-header animate-pulse text-xl tracking-widest uppercase">
          Carregando Arena...
        </div>
      </div>
    );
  }

  const isMainAppView = !['LOGIN'].includes(view);

  return (
    <div className="h-screen w-screen flex flex-col bg-black text-white max-w-md mx-auto relative shadow-2xl overflow-hidden border-x border-zinc-900">
      <div className="flex-1 overflow-hidden">
        {view === 'LOGIN' && <LoginScreen onLogin={handleLogin} />}

        {view === 'LOBBY' && user && (
          <div className="p-6 h-full flex flex-col">
            <div className="flex justify-between items-center mb-8">
              <div className="flex flex-col">
                <h1 className="text-3xl font-header font-bold neon-text tracking-tighter">NEON CHECKERS</h1>
                <div className="flex items-center gap-1.5 mt-[-2px]">
                   <span className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-[#22ff52] animate-pulse' : 'bg-red-500'}`}></span>
                   <span className="text-[10px] text-zinc-500 uppercase tracking-widest">{connectionStatus === 'connected' ? 'Conectado em tempo real' : 'Erro de conexão'}</span>
                </div>
              </div>
              <div className="w-10 h-10 rounded-full border-2 border-[#22ff52] overflow-hidden shadow-[0_0_10px_rgba(34,255,82,0.3)] cursor-pointer" onClick={() => setView('PROFILE')}>
                <img src={user.avatar} className="w-full h-full object-cover" />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-3 mb-6">
              <Button onClick={() => setView('CREATE_ROOM')} className="py-4">Criar Sala</Button>
              <Button variant="secondary" onClick={() => setView('TEST_ARENA')} className="py-4">Arena Teste</Button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <h3 className="font-header uppercase text-zinc-500 tracking-widest">Salas Públicas</h3>
              <button 
                onClick={fetchRooms} 
                className={`text-zinc-500 text-xs hover:text-[#22ff52] transition-all flex items-center gap-1 ${isRefreshing ? 'animate-spin' : ''}`}
              >
                {isRefreshing ? '⌛' : '🔄'} Atualizar
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-1 pb-20">
              {rooms.length === 0 ? (
                <div className="h-40 flex flex-col items-center justify-center text-zinc-700 border-2 border-dashed border-zinc-900 rounded-2xl">
                   <p className="text-sm">Nenhuma sala ativa no momento</p>
                   <p className="text-[10px] uppercase mt-1">Seja o primeiro a criar!</p>
                </div>
              ) : (
                rooms.filter(r => !r.isPrivate).map(room => (
                  <div key={room.id} className="bg-zinc-900 p-4 rounded-xl border border-zinc-800 flex justify-between items-center animate-fade-in hover:border-[#22ff52]/30 transition-all group">
                    <div>
                      <h4 className="font-bold group-hover:text-[#22ff52] transition-colors">{room.name}</h4>
                      <p className="text-[10px] text-zinc-500 uppercase tracking-tighter">
                        {room.status === RoomStatus.PLAYING ? '🎮 EM COMBATE' : room.status === RoomStatus.FINISHED ? '🏁 FINALIZADA' : '⏳ AGUARDANDO'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-sm font-header text-[#22ff52]">{room.players.length}/2</div>
                        <div className="text-[8px] text-zinc-600 uppercase">Jogadores</div>
                      </div>
                      <Button variant="secondary" onClick={() => joinRoom(room)} className="!py-1.5 !px-3 text-[10px]">
                        {room.players.length >= 2 ? 'Espiar' : 'Entrar'}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {view === 'GAME' && activeRoom && user && (
          <MatchScreen 
            room={activeRoom} 
            currentUser={user} 
            onMove={handleMove}
            onResign={() => setShowExitModal(true)}
            onOfferDraw={() => {}}
            onBack={handleLeaveRoom}
            onSendMessage={handleSendMessage}
          />
        )}

        {view === 'TEST_ARENA' && <TestArenaScreen onBack={handleLeaveRoom} />}

        {view === 'CREATE_ROOM' && <CreateRoomForm onCancel={() => setView('LOBBY')} onCreate={handleCreateRoom} />}

        {view === 'PROFILE' && user && (
          <div className="p-6 h-full flex flex-col items-center">
            <h2 className="text-2xl font-header font-bold mb-8 uppercase tracking-widest">Meu Perfil</h2>
            <div className="w-24 h-24 rounded-full border-4 border-[#22ff52] p-1 mb-4">
              <img src={user.avatar} className="w-full h-full rounded-full object-cover shadow-[0_0_15px_#22ff52]" />
            </div>
            <div className="bg-zinc-900 border border-zinc-700 text-center text-xl font-bold py-2 rounded-lg mb-6 w-full text-white">
              {user.name}
            </div>
            <div className="grid grid-cols-3 gap-4 w-full mb-10">
              <div className="bg-zinc-900 p-4 rounded-xl text-center">
                <div className="text-[#22ff52] font-header text-2xl font-bold">{user.rating}</div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Rating</div>
              </div>
              <div className="bg-zinc-900 p-4 rounded-xl text-center">
                <div className="text-blue-400 font-header text-2xl font-bold">{user.wins}</div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Vitórias</div>
              </div>
              <div className="bg-zinc-900 p-4 rounded-xl text-center">
                <div className="text-red-400 font-header text-2xl font-bold">{user.losses}</div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Derrotas</div>
              </div>
            </div>
            <Button variant="danger" className="w-full py-4" onClick={handleLogout}>Sair da Arena</Button>
            <Button variant="ghost" className="w-full mt-4" onClick={() => setView('LOBBY')}>Voltar ao Lobby</Button>
          </div>
        )}

        {view === 'RANKING' && (
          <div className="p-6 h-full flex flex-col">
            <h2 className="text-2xl font-header font-bold mb-6 text-center uppercase tracking-widest">Global Ranking</h2>
            <div className="flex-1 overflow-y-auto space-y-2 pb-24">
              {[...Array(10)].map((_, i) => (
                <div key={i} className={`flex items-center gap-4 p-4 rounded-xl ${i === 0 ? 'bg-[#22ff52]/20 border border-[#22ff52]/40' : 'bg-zinc-900'}`}>
                  <span className="font-header text-xl w-6 text-zinc-500">{i + 1}</span>
                  <div className="flex-1 font-bold text-zinc-400 italic">Carregando mestre...</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {isMainAppView && (
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md h-20 bg-black/80 backdrop-blur-md border-t border-zinc-800 flex items-center justify-around px-4 z-40">
          <NavItem active={view === 'LOBBY'} onClick={() => setView('LOBBY')} label="Início" icon="🏠" />
          <NavItem active={view === 'RANKING'} onClick={() => setView('RANKING')} label="Ranking" icon="📊" />
          <NavItem active={view === 'PROFILE'} onClick={() => setView('PROFILE')} label="Perfil" icon="👤" />
        </nav>
      )}

      {showExitModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/80" onClick={() => setShowExitModal(false)}></div>
          <div className="relative bg-zinc-900 p-8 rounded-2xl neon-border max-w-xs w-full text-center">
            <h3 className="text-xl font-header font-bold mb-4">CONFIRMAR SAÍDA?</h3>
            <p className="text-zinc-400 text-xs mb-8">Ao sair durante uma batalha ativa, você será declarado derrotado e perderá pontos de ranking.</p>
            <div className="flex flex-col gap-3">
              <Button variant="danger" onClick={confirmExit}>Sair e Perder</Button>
              <Button variant="secondary" onClick={() => setShowExitModal(false)}>Voltar à Batalha</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const NavItem = ({ active, onClick, label, icon }: any) => (
  <button onClick={onClick} className={`flex flex-col items-center justify-center transition-all px-4 h-full ${active ? 'text-[#22ff52]' : 'text-zinc-500 hover:text-zinc-300'}`}>
    <span className="text-2xl mb-1">{icon}</span>
    <span className="text-[10px] uppercase font-header tracking-widest">{label}</span>
  </button>
);

const CreateRoomForm = ({ onCancel, onCreate }: any) => {
  const [name, setName] = useState('Arena de Elite');
  const [isPrivate, setIsPrivate] = useState(false);
  const [timer, setTimer] = useState(10);
  const [increment, setIncrement] = useState(2);
  const [theme, setTheme] = useState('neon');

  return (
    <div className="p-6 h-full flex flex-col animate-fade-in overflow-y-auto pb-32">
      <h2 className="text-2xl font-header font-bold mb-8 uppercase tracking-widest text-center">Configurar Arena</h2>
      <div className="space-y-6">
        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 block font-bold">Título do Combate</label>
          <input className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 outline-none focus:border-[#22ff52] text-white font-header" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 block font-bold">Privacidade</label>
          <div className="grid grid-cols-2 gap-4">
            <button onClick={() => setIsPrivate(false)} className={`p-3 rounded-lg font-header border transition-all ${!isPrivate ? 'bg-[#22ff52]/10 border-[#22ff52] text-[#22ff52] shadow-[0_0_10px_rgba(34,255,82,0.2)]' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}>PÚBLICA</button>
            <button onClick={() => setIsPrivate(true)} className={`p-3 rounded-lg font-header border transition-all ${isPrivate ? 'bg-[#22ff52]/10 border-[#22ff52] text-[#22ff52] shadow-[0_0_10px_rgba(34,255,82,0.2)]' : 'bg-zinc-900 border-zinc-800 text-zinc-500'}`}>PRIVADA</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <label className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 block font-bold">Relógio (min)</label>
            <select value={timer} onChange={e => setTimer(Number(e.target.value))} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-white font-header">
              {[1, 3, 5, 10, 15, 30].map(t => <option key={t} value={t}>{t} Min</option>)}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 block font-bold">Acréscimo (seg)</label>
            <select value={increment} onChange={e => setIncrement(Number(e.target.value))} className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-white font-header">
              {[0, 1, 2, 3, 5, 10].map(s => <option key={s} value={s}>{s} Seg</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="text-[10px] text-zinc-500 uppercase tracking-widest mb-2 block font-bold">Estilo Visual</label>
          <div className="grid grid-cols-2 gap-3">
            {['neon', 'traditional', 'modern', 'classic'].map(t => (
              <button key={t} onClick={() => setTheme(t)} className={`p-3 rounded-lg text-[10px] font-header border capitalize transition-all ${theme === t ? 'border-[#22ff52] bg-[#22ff52]/10 text-[#22ff52] shadow-[0_0_10px_rgba(34,255,82,0.1)]' : 'border-zinc-800 bg-zinc-900 text-zinc-500'}`}>{t}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-10 flex flex-col gap-3">
        <Button onClick={() => onCreate(name, isPrivate, { timer, increment, theme })} className="w-full py-4 text-lg">Entrar em Campo</Button>
        <Button variant="ghost" onClick={onCancel} className="w-full">Cancelar</Button>
      </div>
    </div>
  );
};
