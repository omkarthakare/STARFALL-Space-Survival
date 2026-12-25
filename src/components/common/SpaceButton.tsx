import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface SpaceButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  children: ReactNode;
}

export function SpaceButton({
  variant = 'secondary',
  className = '',
  children,
  ...props
}: SpaceButtonProps) {
  const styles: Record<NonNullable<SpaceButtonProps['variant']>, string> = {
    primary:
      'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold shadow-[0_0_24px_rgba(34,211,238,0.45)] border border-cyan-300/60',
    secondary:
      'bg-space-800/80 hover:bg-space-700/90 text-cyan-100 border border-cyan-500/35 hover:border-cyan-400/70',
    danger:
      'bg-red-600/85 hover:bg-red-500 text-white border border-red-400/60 shadow-[0_0_16px_rgba(239,68,68,0.35)]',
    ghost:
      'bg-transparent hover:bg-white/5 text-slate-300 border border-white/10 hover:border-white/25',
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold tracking-wide transition-all duration-150 active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
