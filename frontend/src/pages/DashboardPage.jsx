import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { groupAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import CategoryIcon, { CategoryBadge, getCategoryConfig } from '../components/CategoryIcon';
import {
  Users, Plus, UserCheck, ArrowUpRight, ArrowDownLeft, Wallet, ChevronRight,
  ShieldCheck, Search, Filter, Layers, PieChart, Activity, CheckCircle2, TrendingUp, Sparkles, Zap
} from 'lucide-react';

export default function DashboardPage({ onOpenCreateGroup, onOpenJoinGroup }) {
  const { user, formatCurrency } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  useEffect(() => {
    document.title = 'Dashboard — SplitsCount';
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await groupAPI.getGroups();
      setGroups(res.data);
    } catch (err) {
      setError('Failed to load groups.');
    } finally {
      setLoading(false);
    }
  };

  // Compute Overall Financial Summary
  let totalGetsBack = 0;
  let totalOwes = 0;
  let totalPlatformSpend = 0;

  groups.forEach(g => {
    totalPlatformSpend += Number(g.totalSpend || 0);
    if (g.myNetBalance > 0) {
      totalGetsBack += g.myNetBalance;
    } else if (g.myNetBalance < 0) {
      totalOwes += Math.abs(g.myNetBalance);
    }
  });

  const overallNetBalance = totalGetsBack - totalOwes;

  // Filter groups
  const filteredGroups = groups.filter(group => {
    const matchesSearch = group.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (group.description && group.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'ALL' || group.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const pendingGroups = groups.filter(g => Math.abs(g.myNetBalance) > 0.01);

  return (
    <div className="space-y-8 pb-16">
      {/* Hero Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-800/90 shadow-2xl shadow-indigo-950/20">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 blur-[110px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-600/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-indigo-950/90 border border-indigo-800/70 rounded-full text-[11px] font-extrabold text-indigo-300 shadow-inner">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Min Cash-Flow Debt Engine</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 bg-slate-800/80 border border-slate-700/80 text-slate-300 rounded-full">
                Currency: {user?.currency || 'INR'}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Welcome back, <span className="bg-gradient-to-r from-indigo-300 via-indigo-400 to-emerald-400 bg-clip-text text-transparent">{user?.name}</span> 👋
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 max-w-xl leading-relaxed font-medium">
              Track group spending, simplify balance settlements, and manage payments with real-time graph debt reduction algorithms.
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onOpenJoinGroup}
              className="flex items-center space-x-2 px-4.5 py-3 bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-xs font-bold rounded-2xl border border-slate-700/80 transition duration-200 shadow-md hover:border-indigo-500/40"
            >
              <UserCheck className="w-4 h-4 text-indigo-400" />
              <span>Join Code</span>
            </button>
            <button
              onClick={onOpenCreateGroup}
              className="flex items-center space-x-2 px-5 py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white text-xs font-bold rounded-2xl shadow-xl shadow-indigo-600/30 transition duration-200 active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Create Group</span>
            </button>
          </div>
        </div>
      </div>

      {/* Financial Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Balance */}
        <div className={`p-6 rounded-3xl border transition-all duration-300 shadow-xl relative overflow-hidden ${
          overallNetBalance > 0.01 
            ? 'bg-gradient-to-b from-slate-900/90 to-emerald-950/20 border-emerald-500/30 glow-emerald' 
            : overallNetBalance < -0.01 
              ? 'bg-gradient-to-b from-slate-900/90 to-rose-950/20 border-rose-500/30 glow-rose' 
              : 'bg-slate-900/90 border-slate-800/80'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Overall Net Balance</span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <Wallet className="w-4.5 h-4.5 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className={`text-2xl sm:text-3xl font-black tracking-tight ${
              overallNetBalance > 0.01
                ? 'text-emerald-400'
                : overallNetBalance < -0.01
                  ? 'text-rose-400'
                  : 'text-slate-300'
            }`}>
              {overallNetBalance >= 0 ? '+' : '-'}{formatCurrency(Math.abs(overallNetBalance))}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400 mt-1.5 flex items-center space-x-1">
            <span>
              {overallNetBalance > 0.01
                ? 'You are owed money overall'
                : overallNetBalance < -0.01
                  ? 'You owe money overall'
                  : 'All group balances settled up'}
            </span>
          </p>
        </div>

        {/* You Are Owed */}
        <div className="bg-gradient-to-b from-slate-900/90 to-emerald-950/15 border border-slate-800/80 hover:border-emerald-500/40 p-6 rounded-3xl shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-emerald-400 uppercase tracking-wider">You Are Owed</span>
            <div className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <ArrowDownLeft className="w-4.5 h-4.5 text-emerald-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-2xl sm:text-3xl font-black text-emerald-400 tracking-tight">
              {formatCurrency(totalGetsBack)}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400 mt-1.5">
            Total owed to you by friends
          </p>
        </div>

        {/* You Owe */}
        <div className="bg-gradient-to-b from-slate-900/90 to-rose-950/15 border border-slate-800/80 hover:border-rose-500/40 p-6 rounded-3xl shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-rose-400 uppercase tracking-wider">You Owe</span>
            <div className="w-9 h-9 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
              <ArrowUpRight className="w-4.5 h-4.5 text-rose-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-2xl sm:text-3xl font-black text-rose-400 tracking-tight">
              {formatCurrency(totalOwes)}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400 mt-1.5">
            Total you owe to group members
          </p>
        </div>

        {/* Total Spend */}
        <div className="bg-slate-900/90 border border-slate-800/80 hover:border-indigo-500/40 p-6 rounded-3xl shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-indigo-400 uppercase tracking-wider">Total Group Spend</span>
            <div className="w-9 h-9 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
              <TrendingUp className="w-4.5 h-4.5 text-indigo-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-2xl sm:text-3xl font-black text-slate-100 tracking-tight">
              {formatCurrency(totalPlatformSpend)}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-slate-400 mt-1.5">
            Across {groups.length} active group{groups.length !== 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Groups List (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search groups by name or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-900/90 border border-slate-800 rounded-2xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition shadow-inner"
              />
            </div>

            <div className="flex items-center space-x-1 bg-slate-900/90 p-1.5 border border-slate-800 rounded-2xl overflow-x-auto shadow-inner">
              {['ALL', 'Trip', 'Home', 'Event', 'Project', 'Other'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition duration-150 flex items-center space-x-1.5 ${
                    categoryFilter === cat
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {cat !== 'ALL' && <CategoryIcon category={cat} className="w-3.5 h-3.5" />}
                  <span>{cat}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Groups List */}
          {loading ? (
            <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-3xl">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-400 font-bold">Loading your groups...</p>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-16 px-4 bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-slate-800/60 border border-slate-700 flex items-center justify-center mx-auto">
                <Users className="w-7 h-7 text-slate-500" />
              </div>
              <h3 className="text-base font-bold text-white">No groups found</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                {searchQuery || categoryFilter !== 'ALL'
                  ? 'Try clearing your search filters to view your groups.'
                  : 'Create a group for a trip, housemates, or event, or join using an invite code.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredGroups.map(group => {
                const config = getCategoryConfig(group.category);
                return (
                  <Link
                    key={group.id}
                    to={`/group/${group.id}`}
                    className="bg-slate-900/90 border border-slate-800/90 hover:border-indigo-500/50 p-6 rounded-3xl transition duration-200 group flex flex-col justify-between hover:shadow-2xl hover:shadow-indigo-500/10 hover:-translate-y-0.5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3.5">
                          <div className={`p-3 rounded-2xl border ${config.bg} ${config.glow}`}>
                            <CategoryIcon category={group.category} className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition">
                              {group.name}
                            </h3>
                            <span className="text-[11px] font-bold text-slate-400">
                              {group.memberCount} member{group.memberCount !== 1 ? 's' : ''}
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition" />
                      </div>

                      {group.description && (
                        <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                          {group.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">Group Spend</span>
                        <p className="text-xs font-black text-slate-200">
                          {formatCurrency(group.totalSpend)}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] uppercase font-extrabold text-slate-500 tracking-wider">Your Balance</span>
                        <p className={`text-xs font-black ${
                          group.myNetBalance > 0.01
                            ? 'text-emerald-400'
                            : group.myNetBalance < -0.01
                              ? 'text-rose-400'
                              : 'text-slate-400'
                        }`}>
                          {group.myNetBalance > 0.01
                            ? `+${formatCurrency(group.myNetBalance)}`
                            : group.myNetBalance < -0.01
                              ? `-${formatCurrency(Math.abs(group.myNetBalance))}`
                              : 'Settled up'}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Pending Actions Sidebar Widget */}
        <div className="bg-slate-900/90 border border-slate-800/90 p-6 rounded-3xl space-y-4 shadow-xl h-fit backdrop-blur-md">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Pending Debt Actions</span>
            </h3>
            <span className="text-[10px] font-extrabold px-2.5 py-0.5 bg-indigo-950 text-indigo-300 rounded-full border border-indigo-800">
              {pendingGroups.length} Active
            </span>
          </div>

          {pendingGroups.length === 0 ? (
            <div className="p-5 bg-slate-950/80 rounded-2xl border border-slate-800 text-center space-y-1.5">
              <span className="text-3xl">🎉</span>
              <p className="text-xs font-bold text-white">All Settled Up!</p>
              <p className="text-[11px] text-slate-400 leading-relaxed">You have no active debts across your groups.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {pendingGroups.map(g => (
                <Link
                  key={g.id}
                  to={`/group/${g.id}`}
                  className="flex items-center justify-between p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 hover:border-indigo-500/40 transition group"
                >
                  <div className="flex items-center space-x-2.5">
                    <CategoryIcon category={g.category} className="w-4 h-4" />
                    <div>
                      <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition">{g.name}</h4>
                      <span className="text-[10px] text-slate-400 font-medium">{g.category}</span>
                    </div>
                  </div>
                  <span className={`text-xs font-black ${g.myNetBalance > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {g.myNetBalance > 0 ? `+${formatCurrency(g.myNetBalance)}` : formatCurrency(g.myNetBalance)}
                  </span>
                </Link>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800/80">
            <div className="p-4 bg-indigo-950/40 border border-indigo-800/40 rounded-2xl space-y-1.5">
              <div className="flex items-center space-x-1.5 text-xs font-bold text-indigo-300">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Debt Optimization Engine</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed font-medium">
                Uses greedy net-balance minimization to collapse multi-party debt chains into direct single payment transfers.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
