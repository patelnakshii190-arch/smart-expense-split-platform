import React, { useState } from 'react';
import { X, Users, Sparkles, Plane, Home, PartyPopper, Briefcase, Layers } from 'lucide-react';
import { groupAPI } from '../services/api';

export default function CreateGroupModal({ isOpen, onClose, onGroupCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Trip');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter a group name.');
      return;
    }

    try {
      setLoading(true);
      const res = await groupAPI.createGroup({ name, description, category });
      onGroupCreated(res.data);
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create group.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { name: 'Trip', icon: Plane, color: 'text-indigo-400', activeBg: 'bg-indigo-500/20 border-indigo-500 text-indigo-300 shadow-indigo-500/10' },
    { name: 'Home', icon: Home, color: 'text-emerald-400', activeBg: 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-emerald-500/10' },
    { name: 'Event', icon: PartyPopper, color: 'text-amber-400', activeBg: 'bg-amber-500/20 border-amber-500 text-amber-300 shadow-amber-500/10' },
    { name: 'Project', icon: Briefcase, color: 'text-purple-400', activeBg: 'bg-purple-500/20 border-purple-500 text-purple-300 shadow-purple-500/10' },
    { name: 'Other', icon: Layers, color: 'text-cyan-400', activeBg: 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-cyan-500/10' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <Users className="w-4 h-4 text-indigo-400" />
            </div>
            <h3 className="text-base font-black text-white tracking-tight">Create New Group</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white transition rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs font-bold">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Group Name *
            </label>
            <input
              type="text"
              placeholder="e.g. Summer Beach Trip or House Expenses"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition shadow-inner"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Select Category
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {categories.map((cat) => {
                const IconComp = cat.icon;
                const isSelected = category === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setCategory(cat.name)}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition duration-200 shadow-md ${
                      isSelected
                        ? cat.activeBg
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                    }`}
                  >
                    <IconComp className={`w-5 h-5 mb-1.5 ${isSelected ? cat.color : 'text-slate-500'}`} />
                    <span className="text-[11px]">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Description (Optional)
            </label>
            <textarea
              placeholder="What is this group for?"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none transition shadow-inner"
            />
          </div>

          <div className="flex justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center space-x-1.5 active:scale-95"
            >
              {loading ? 'Creating...' : 'Create Group'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
