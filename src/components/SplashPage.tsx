import React from 'react';
import { motion } from 'motion/react';
import { Button } from './ui/button';
import { Terminal, Shield, AlertCircle, Loader2 } from 'lucide-react';

interface SplashProps {
  onStart: () => void;
  loading: boolean;
}

export default function SplashPage({ onStart, loading }: SplashProps) {
  return (
    <div className="h-screen w-full bg-[#050608] flex flex-col items-center justify-center relative overflow-hidden font-sans border-[12px] border-[#0d1117]">
      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-900/5 blur-[160px] rounded-full pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="z-10 text-center max-w-4xl px-6"
      >
        <div className="flex justify-center mb-10">
           <div className="w-20 h-20 bg-black border-2 border-white/10 flex items-center justify-center relative rotate-45 transform">
              <Shield className="w-10 h-10 text-red-600 -rotate-45" />
              <div className="absolute top-0 right-0 w-4 h-4 bg-red-600 animate-pulse shadow-[0_0_15px_rgba(220,38,38,1)]" />
           </div>
        </div>

        <h1 className="text-6xl md:text-9xl font-black tracking-tighter text-white mb-6 uppercase italic leading-[0.85]">
          MYSTIC FALLS<br />
          <span className="text-red-600">CRIME_NOIR</span>
        </h1>

        <div className="flex items-center justify-center gap-4 mb-14">
          <div className="h-px w-12 bg-white/10" />
          <p className="text-white/40 text-[10px] md:text-xs uppercase tracking-[0.4em] font-black">
            Terminal de Investigação de Campo // v2.0.1
          </p>
          <div className="h-px w-12 bg-white/10" />
        </div>

        <div className="flex flex-col items-center gap-8">
          <Button 
            onClick={onStart}
            disabled={loading}
            className="h-20 px-20 bg-white hover:bg-gray-200 text-black font-black rounded-none text-xl shadow-2xl group transition-all relative overflow-hidden"
          >
            {loading ? (
              <span className="flex items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin" />
                SINCRONIZANDO...
              </span>
            ) : (
              <span className="tracking-[0.2em] relative z-10">INICIALIZAR_HUD</span>
            )}
            <div className="absolute inset-0 bg-red-600 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300 opacity-10" />
          </Button>

          <div className="grid grid-cols-3 gap-12 text-[10px] font-mono text-white/30 uppercase tracking-widest italic">
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-red-600 rounded-full" />
              Scanner Ativo
            </span>
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
              Link Neural
            </span>
            <span className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full" />
              Dados Verificados
            </span>
          </div>
        </div>
      </motion.div>

      {/* Decorative hud markers */}
      <div className="absolute top-10 left-10 w-24 h-24 border-l-2 border-t-2 border-white/5 pointer-events-none" />
      <div className="absolute top-10 right-10 w-24 h-24 border-r-2 border-t-2 border-white/5 pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-24 h-24 border-l-2 border-b-2 border-white/5 pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-24 h-24 border-r-2 border-b-2 border-white/5 pointer-events-none" />
      
      <div className="absolute top-1/2 left-10 -translate-y-1/2 h-32 w-px bg-white/5" />
      <div className="absolute top-1/2 right-10 -translate-y-1/2 h-32 w-px bg-white/5" />
    </div>
  );
}
