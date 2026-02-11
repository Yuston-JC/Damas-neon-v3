
import React, { useState } from 'react';
import { Button } from './Button';
import { signInUser, signUpUser } from '../services/multiplayer';
import { UserProfile } from '../types';

interface LoginScreenProps {
  onLogin: (user: UserProfile) => void;
}

const AVATARS = [
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Jasper',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Milo',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Luna',
  'https://api.dicebear.com/7.x/avataaars/svg?seed=Zoe'
];

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATARS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);

    try {
      if (isRegistering) {
        if (password !== confirmPassword) throw new Error('As senhas não coincidem.');
        if (!name.trim()) throw new Error('Escolha um apelido.');
        
        setIsLoading(true);
        const user = await signUpUser(email, password, name.trim(), selectedAvatar);
        if (user) onLogin(user);
      } else {
        setIsLoading(true);
        const user = await signInUser(email, password);
        if (user) onLogin(user);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Erro ao processar autenticação.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col p-8 bg-gradient-to-b from-[#050505] to-[#0a1a0a] overflow-y-auto">
      <div className="mt-4 mb-8 flex flex-col items-center text-center">
        <div className="mb-4 animate-pulse scale-50">
          <div className="w-24 h-24 border-4 border-[#22ff52] rounded-3xl flex items-center justify-center shadow-[0_0_30px_rgba(34,255,82,0.4)] rotate-12 mx-auto">
            <div className="grid grid-cols-2 grid-rows-2 w-14 h-14">
              <div className="bg-[#22ff52]"></div>
              <div className="bg-transparent"></div>
              <div className="bg-transparent"></div>
              <div className="bg-[#22ff52]"></div>
            </div>
          </div>
        </div>
        
        <h2 className="text-3xl font-header font-bold text-white tracking-tighter uppercase mb-1">
          NEON <span className="neon-text">CHECKERS</span>
        </h2>
        <p className="text-zinc-500 font-header text-[10px] uppercase tracking-[0.2em]">
          {isRegistering ? 'Crie sua conta para combater' : 'Identifique-se para entrar na arena'}
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-xs font-header text-center animate-shake">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col max-w-sm mx-auto w-full space-y-4">
        {isRegistering && (
          <div className="animate-fade-in">
            <label className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1 block font-bold">Apelido</label>
            <input
              type="text"
              placeholder="Seu nome no jogo"
              className="input-neon"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        )}

        <div>
          <label className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1 block font-bold">Email</label>
          <input
            type="email"
            placeholder="email@exemplo.com"
            className="input-neon"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1 block font-bold">Senha</label>
          <input
            type="password"
            placeholder="••••••"
            className="input-neon"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {isRegistering && (
          <div className="animate-fade-in">
            <label className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1 block font-bold">Confirmar Senha</label>
            <input
              type="password"
              placeholder="••••••"
              className="input-neon"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
        )}

        {isRegistering && (
          <div className="pt-2 animate-fade-in">
            <label className="text-[10px] text-zinc-600 uppercase tracking-widest mb-3 block text-center font-bold">Avatar de Batalha</label>
            <div className="grid grid-cols-6 gap-2">
              {AVATARS.map((url, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedAvatar(url)}
                  className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${selectedAvatar === url ? 'border-[#22ff52] bg-[#22ff52]/20 scale-110' : 'border-zinc-800 opacity-40'}`}
                >
                  <img src={url} alt="Avatar" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="pt-4 flex flex-col gap-4">
          <Button 
            disabled={isLoading}
            className="w-full py-4 text-lg tracking-[0.1em] shadow-[0_10px_20px_rgba(34,255,82,0.1)]"
          >
            {isLoading ? 'PROCESSANDO...' : isRegistering ? 'CADASTRAR E ENTRAR' : 'ENTRAR NA ARENA'}
          </Button>

          <button
            type="button"
            onClick={() => setIsRegistering(!isRegistering)}
            className="text-[11px] text-[#22ff52] hover:text-white transition-colors uppercase font-header tracking-widest text-center py-2"
          >
            {isRegistering ? 'Já tem uma conta? Entre aqui' : 'Não tem uma conta? Cadastre-se'}
          </button>
        </div>
      </form>
      
      <style>{`
        .input-neon {
          width: 100%;
          background: rgba(15, 15, 15, 0.8);
          backdrop-filter: blur(4px);
          border: 1px solid #222;
          border-radius: 10px;
          padding: 12px 16px;
          color: white;
          font-family: 'Inter', sans-serif;
          outline: none;
          transition: all 0.2s ease;
        }
        .input-neon:focus {
          border-color: #22ff52;
          box-shadow: 0 0 10px rgba(34, 255, 82, 0.2);
          background: rgba(20, 20, 20, 1);
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
        .animate-shake {
          animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes shake {
          10%, 90% { transform: translate3d(-1px, 0, 0); }
          20%, 80% { transform: translate3d(2px, 0, 0); }
          30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
          40%, 60% { transform: translate3d(4px, 0, 0); }
        }
      `}</style>
    </div>
  );
};
