import React from 'react';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
  variant?: "primary" | "secondary" | "success" | "ghost";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
}

export const Button: React.FC<ButtonProps> = ({ children, onClick, variant = "primary", className = "", disabled = false, type="button" }) => {
  const baseStyle = "px-6 py-3 rounded-2xl font-bold transition-all duration-200 active:scale-95 flex items-center justify-center gap-2 shadow-[4px_4px_8px_rgba(0,0,0,0.1)]";
  const variants = {
    primary: "bg-[#FFD166] text-amber-900 hover:bg-[#FFC640] disabled:opacity-50 disabled:cursor-not-allowed",
    secondary: "bg-[#EF476F] text-white hover:bg-[#D6335C] disabled:opacity-50",
    success: "bg-[#06D6A0] text-white hover:bg-[#05C290]",
    ghost: "bg-white/50 text-gray-600 hover:bg-white/80",
  };
  
  return (
    <button 
      type={type}
      onClick={onClick} 
      disabled={disabled}
      className={`${baseStyle} ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};