import React from 'react';
import { Wallet, Heart, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-800/80 bg-slate-950/90 py-6 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center">
            <Wallet className="w-3.5 h-3.5 text-indigo-400" />
          </div>
          <span className="text-sm font-black text-white tracking-tight">SplitsCount</span>
          <span className="text-xs text-slate-500">• Minimum Cash-Flow Debt Simplification</span>
        </div>

        <div className="flex items-center space-x-4">
          <span className="inline-flex items-center space-x-1 text-[11px] text-emerald-400 font-semibold bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-0.5 rounded-full">
            <ShieldCheck className="w-3 h-3" />
            <span>Secure Encryption Active</span>
          </span>

          <p className="text-xs text-slate-400 flex items-center space-x-1">
            <span>Built with</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500 inline" />
            <span>for seamless group expense sharing</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
