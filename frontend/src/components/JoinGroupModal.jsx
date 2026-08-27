import React, { useState, useEffect } from 'react';
import { X, UserCheck, KeyRound } from 'lucide-react';
import { groupAPI } from '../services/api';

export default function JoinGroupModal({ isOpen, onClose, initialCode = '', onGroupJoined }) {
  const [inviteCode, setInviteCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialCode) {
      setInviteCode(initialCode);
    }
  }, [initialCode]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!inviteCode.trim()) {
      setError('Please enter an invite code.');
      return;
    }

    try {
      setLoading(true);
      const res = await groupAPI.joinGroup(inviteCode.trim());
      onGroupJoined(res.data.group);
      setInviteCode('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to join group.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-800/40">
          <div className="flex items-center space-x-2">
            <UserCheck className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold text-white">Join Existing Group</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1.5">
              6-Character Invite Code *
            </label>
            <div className="relative">
              <KeyRound className="w-5 h-5 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                placeholder="e.g. X7K9PQ"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                maxLength={8}
                className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white tracking-wider font-mono text-center font-bold text-lg placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 uppercase"
                required
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              Ask your group creator or member for their 6-character code.
            </p>
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center space-x-1.5"
            >
              {loading ? 'Joining...' : 'Join Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
