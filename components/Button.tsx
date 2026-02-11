
import React from 'react';

interface ButtonProps {
  onClick?: () => void;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  className?: string;
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ onClick, children, variant = 'primary', className = '', disabled }) => {
  const variants = {
    primary: 'bg-[#22ff52] text-black font-bold hover:bg-[#1de046] active:scale-95 shadow-[0_0_10px_rgba(34,255,82,0.3)]',
    secondary: 'bg-zinc-800 text-[#22ff52] border border-[#22ff52]/30 hover:bg-zinc-700',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-[#22ff52] hover:bg-[#22ff52]/10'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-lg transition-all flex items-center justify-center gap-2 font-header uppercase tracking-wider ${variants[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};
