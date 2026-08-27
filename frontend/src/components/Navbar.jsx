import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserSettingsModal from './UserSettingsModal';
import { Wallet, LogOut, PlusCircle, UserCheck, Settings, Sparkles } from 'lucide-react';

export default function Navbar({ onOpenCreateGroup, onOpenJoinGroup }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-black/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo */}
            <Link to="/" className="flex items-center space-x-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-emerald-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-all duration-200">
                <div className="w-full h-full bg-slate-900 rounded-[10px] flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-indigo-400 group-hover:rotate-6 transition-transform" />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent tracking-tight flex items-center gap-1.5">
                  SplitsCount
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400 inline-block opacity-80" />
                </span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest -mt-1 hidden sm:block">
                  Smart Expense & Debt Platform
                </span>
              </div>
            </Link>

            {/* Quick Actions & User Menu */}
            {user && (
              <div className="flex items-center space-x-3 sm:space-x-4">
                <button
                  onClick={onOpenJoinGroup}
                  className="hidden sm:flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-semibold transition shadow-sm hover:border-slate-600"
                >
                  <UserCheck className="w-4 h-4 text-indigo-400" />
                  <span>Join Code</span>
                </button>

                <button
                  onClick={onOpenCreateGroup}
                  className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold shadow-lg shadow-indigo-600/25 transition active:scale-95"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>New Group</span>
                </button>

                <div className="h-5 w-px bg-slate-800/80 hidden sm:block" />

                {/* User Settings & Profile Pill */}
                <div className="flex items-center space-x-2 bg-slate-900/90 border border-slate-800 rounded-full pl-1.5 pr-2 py-1 shadow-md">
                  <button
                    onClick={() => setIsSettingsOpen(true)}
                    className="flex items-center space-x-2 hover:opacity-85 transition"
                    title="User Settings & Currency"
                  >
                    <div
                      className="w-7 h-7 rounded-full text-white text-xs font-extrabold flex items-center justify-center shadow-inner ring-2 ring-slate-800"
                      style={{ backgroundColor: user.avatar_color || '#4F46E5' }}
                    >
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs font-bold text-slate-200 hidden sm:inline">
                      {user.name}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-950/80 text-indigo-300 border border-indigo-800/80 hidden sm:inline">
                      {user.currency || 'INR'}
                    </span>
                  </button>

                  <button
                    onClick={() => setIsSettingsOpen(true)}
                    title="Settings"
                    className="p-1 text-slate-400 hover:text-indigo-400 transition"
                  >
                    <Settings className="w-4 h-4" />
                  </button>

                  <button
                    onClick={handleLogout}
                    title="Sign Out"
                    className="p-1 text-slate-400 hover:text-rose-400 transition"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Settings Modal */}
      <UserSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  );
}
