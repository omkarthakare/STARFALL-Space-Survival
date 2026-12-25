import { Rocket } from 'lucide-react';

export function LoadingScreen({ message = 'INITIALIZING HYPERDRIVE...' }: { message?: string }) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-space-950 text-cyan-300">
      <div className="relative flex items-center justify-center mb-5">
        <div className="h-20 w-20 rounded-full border-2 border-cyan-500/20 border-t-cyan-400 animate-spin" />
        <Rocket className="absolute h-8 w-8 text-cyan-300 animate-pulse" />
      </div>
      <p className="font-display text-sm tracking-[0.25em] text-cyan-200">{message}</p>
    </div>
  );
}
