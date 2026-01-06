import React from 'react';

interface ClayCardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export const ClayCard: React.FC<ClayCardProps> = ({ children, className = "", onClick }) => (
  <div 
    onClick={onClick}
    className={`bg-white/80 backdrop-blur-md border-2 border-white/50 rounded-3xl shadow-[8px_8px_16px_0px_rgba(0,0,0,0.1),-4px_-4px_12px_0px_rgba(255,255,255,0.8)] p-4 transition-all duration-300 hover:scale-[1.01] ${className}`}
  >
    {children}
  </div>
);