import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { groupAPI, expenseAPI, analyticsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AddExpenseModal from '../components/AddExpenseModal';
import SettleUpModal from '../components/SettleUpModal';
import AddMemberModal from '../components/AddMemberModal';
import { CategoryBadge } from '../components/CategoryIcon';
import {
  ArrowLeft, Plus, CheckCircle2, Copy, Check, Download, Users, UserPlus,
  Calculator, PieChart as PieIcon, Activity, Trash2, ArrowRight, ShieldCheck,
  Search, Filter, Link as LinkIcon, Wallet, ArrowUpRight, ArrowDownLeft, Receipt, Layers
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user, formatCurrency } = useAuth();

  const [data, setData] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('expenses'); // expenses | balances | analytics | members

  // Filtering & Search
  const [expenseSearch, setExpenseSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('LATEST');

  // Modals state
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isSettleUpOpen, setIsSettleUpOpen] = useState(false);
  const [isAddMemberOpen, setIsAddMemberOpen] = useState(false);
  const [settlePrefill, setSettlePrefill] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchGroupDetail = async () => {
    try {
      setLoading(true);
      const res = await groupAPI.getGroupById(groupId);
      setData(res.data);

      const analyticsRes = await analyticsAPI.getAnalytics(groupId);
      setAnalytics(analyticsRes.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load group detail.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupDetail();
  }, [groupId]);

  useEffect(() => {
    if (data?.group?.name) {
      document.title = `${data.group.name} — SplitsCount`;
    } else {
      document.title = 'Group Details — SplitsCount';
    }
  }, [data]);

  const handleCopyInviteCode = () => {
    if (data?.group?.invite_code) {
      navigator.clipboard.writeText(data.group.invite_code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyInviteLink = () => {
    if (data?.group?.invite_code) {
      const shareUrl = `${window.location.origin}/?joinCode=${data.group.invite_code}`;
      navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        await expenseAPI.deleteExpense(expenseId);
        fetchGroupDetail();
      } catch (err) {
        alert('Failed to delete expense');
      }
    }
  };

  const handleDeleteGroup = async () => {
    if (window.confirm(`Are you sure you want to delete the group "${data.group.name}"? This action cannot be undone.`)) {
      try {
        await groupAPI.deleteGroup(groupId);
        navigate('/');
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete group');
      }
    }
  };

  const handleQuickSettle = (transfer) => {
    setSettlePrefill({
      from: transfer.from,
      to: transfer.to,
      amount: transfer.amount
    });
    setIsSettleUpOpen(true);
  };

  const handleExportCSV = () => {
    window.open(analyticsAPI.getExportUrl(groupId), '_blank');
  };

  if (loading) {
    return (
      <div className="text-center py-20">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-slate-400 font-medium">Loading group details & computing balances...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="text-center py-20 space-y-4">
        <p className="text-rose-400 text-sm font-semibold">{error || 'Group not found.'}</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-slate-800 text-white text-xs font-semibold rounded-xl"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const { group, members, expenses, settlements, activities, balanceSummary } = data;
  const categoryColors = ['#6366F1', '#10B981', '#F59E0B', '#EC4899', '#3B82F6', '#8B5CF6'];

  // Expense Filtering & Sorting
  let filteredExpenses = (expenses || []).filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(expenseSearch.toLowerCase()) ||
                          (e.notes && e.notes.toLowerCase().includes(expenseSearch.toLowerCase())) ||
                          (e.paidByName && e.paidByName.toLowerCase().includes(expenseSearch.toLowerCase()));
    const matchesCategory = categoryFilter === 'ALL' || e.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (sortBy === 'HIGHEST') {
    filteredExpenses.sort((a, b) => b.amount - a.amount);
  } else if (sortBy === 'LOWEST') {
    filteredExpenses.sort((a, b) => a.amount - b.amount);
  }

  const isCreator = group.created_by === user?.id;
  const memberCount = members.length || 1;
  const totalSpend = balanceSummary?.totalGroupSpend || 0;
  const perPersonFairShare = totalSpend / memberCount;

  // Compute Total Paid by each member across single or multiple_payers expenses
  const memberPaidMap = {};
  members.forEach(m => {
    const uid = m.user_id || m.id;
    memberPaidMap[uid] = 0;
  });

  (expenses || []).forEach(e => {
    if (Array.isArray(e.multiple_payers) && e.multiple_payers.length > 0) {
      e.multiple_payers.forEach(p => {
        const pId = p.user_id || p.id;
        if (memberPaidMap[pId] !== undefined) {
          memberPaidMap[pId] += Number(p.amount || 0);
        }
      });
    } else {
      if (memberPaidMap[e.paid_by] !== undefined) {
        memberPaidMap[e.paid_by] += Number(e.amount || 0);
      }
    }
  });

  return (
    <div className="space-y-6 pb-16">
      {/* Back Button & Header */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-white transition mb-4"
        >
          <ArrowLeft className="w-4 h-4 text-indigo-400" />
          <span>Back to Dashboard</span>
        </button>

        <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-6 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={group.category} size="md" />
                <button
                  onClick={handleCopyInviteCode}
                  className="inline-flex items-center space-x-1 text-xs bg-slate-800 hover:bg-slate-700/80 px-2.5 py-0.5 rounded-full border border-slate-700 text-slate-300 font-mono transition"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-indigo-400" />}
                  <span>Code: <strong className="text-white">{group.invite_code}</strong></span>
                </button>
                <button
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center space-x-1 text-xs bg-indigo-950/60 hover:bg-indigo-900/60 px-2.5 py-0.5 rounded-full border border-indigo-800 text-indigo-300 transition"
                  title="Copy Shareable Link"
                >
                  {copiedLink ? <Check className="w-3 h-3 text-emerald-400" /> : <LinkIcon className="w-3 h-3 text-indigo-400" />}
                  <span>Share Link</span>
                </button>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{group.name}</h1>
              {group.description && (
                <p className="text-xs sm:text-sm text-slate-400">{group.description}</p>
              )}

              {/* Member Avatars Stack */}
              <div className="flex items-center space-x-2 pt-1.5">
                <div className="flex -space-x-2 overflow-hidden">
                  {members.slice(0, 5).map((m, idx) => (
                    <div
                      key={m.id || idx}
                      className="inline-block h-7 w-7 rounded-full text-white text-[11px] font-black flex items-center justify-center ring-2 ring-slate-900 shadow-md transition hover:z-10 hover:scale-110"
                      style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                      title={m.name}
                    >
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                  ))}
                  {members.length > 5 && (
                    <div className="inline-block h-7 w-7 rounded-full bg-slate-800 text-slate-300 text-[10px] font-black flex items-center justify-center ring-2 ring-slate-900">
                      +{members.length - 5}
                    </div>
                  )}
                </div>
                <span className="text-xs text-slate-400 font-bold">{members.length} Member{members.length !== 1 ? 's' : ''}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              <button
                onClick={() => setIsAddMemberOpen(true)}
                className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-indigo-950 border border-indigo-800 hover:bg-indigo-900 text-indigo-300 text-xs font-bold rounded-xl transition shadow-sm"
              >
                <UserPlus className="w-4 h-4 text-indigo-400" />
                <span>Add Friend</span>
              </button>

              {isCreator && (
                <button
                  onClick={handleDeleteGroup}
                  title="Delete Group"
                  className="p-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl border border-rose-500/30 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={handleExportCSV}
                title="Export CSV Report"
                className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setSettlePrefill(null);
                  setIsSettleUpOpen(true);
                }}
                className="flex items-center space-x-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-emerald-600/20 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Settle Up</span>
              </button>
              <button
                onClick={() => setIsAddExpenseOpen(true)}
                className="flex items-center space-x-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add Expense</span>
              </button>
            </div>
          </div>

          {/* Direct Total & Calculator Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500">Total Group Spend</span>
              <p className="text-xl font-black text-emerald-400">{formatCurrency(totalSpend)}</p>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500">Per Person Share ({memberCount})</span>
              <p className="text-lg font-black text-indigo-300">{formatCurrency(perPersonFairShare)}</p>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500">Expenses Logged</span>
              <p className="text-lg font-black text-slate-200">{expenses.length}</p>
            </div>
            <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-500">Settlement Transfers</span>
              <p className="text-lg font-black text-indigo-400">{balanceSummary?.simplifiedSettlements?.length || 0} Transfers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Header */}
      <div className="flex space-x-2 border-b border-slate-800 pb-1 overflow-x-auto">
        {[
          { id: 'expenses', label: `Expenses (${expenses.length})`, icon: Calculator },
          { id: 'balances', label: 'Who Gives Whom (Settlement Calculator)', icon: ShieldCheck },
          { id: 'analytics', label: 'Visual Analytics', icon: PieIcon },
          { id: 'members', label: `Friends List (${members.length})`, icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 py-2.5 px-4 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                active
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: EXPENSES LIST */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          {/* Expense Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-900 p-3 rounded-2xl border border-slate-800">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search expenses by title, paid by, or notes..."
                value={expenseSearch}
                onChange={(e) => setExpenseSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center space-x-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">All Categories</option>
                <option value="General">General</option>
                <option value="Food & Dining">Food & Dining</option>
                <option value="Travel & Taxi">Travel & Taxi</option>
                <option value="Rent & Bills">Rent & Bills</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Shopping">Shopping</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white text-xs rounded-xl px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-semibold"
              >
                <option value="LATEST">Latest First</option>
                <option value="HIGHEST">Highest Amount</option>
                <option value="LOWEST">Lowest Amount</option>
              </select>
            </div>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="text-center py-16 bg-slate-900/40 border border-dashed border-slate-800 rounded-3xl space-y-3">
              <Calculator className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-white">No expenses found</h3>
              <p className="text-xs text-slate-400">
                {expenseSearch || categoryFilter !== 'ALL'
                  ? 'No expenses match your search filter.'
                  : 'Click "Add Expense" above to record group spending.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredExpenses.map(exp => {
                const hasMultiplePayers = Array.isArray(exp.multiple_payers) && exp.multiple_payers.length > 1;
                return (
                  <div key={exp.id} className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-4 rounded-2xl transition space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-10 h-10 rounded-xl text-white font-bold flex items-center justify-center text-sm shadow-md"
                          style={{ backgroundColor: exp.paidByColor || '#4F46E5' }}
                        >
                          {exp.paidByName?.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white">{exp.title}</h4>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                            {hasMultiplePayers ? (
                              <span>Paid by <strong className="text-indigo-300 font-semibold">
                                {exp.multiple_payers.map(p => `${p.name} (${formatCurrency(p.amount)})`).join(', ')}
                              </strong></span>
                            ) : (
                              <span>Paid by <strong className="text-slate-200">{exp.paidByName}</strong></span>
                            )}
                            <span>•</span>
                            <CategoryBadge category={exp.category} size="sm" />
                            <span>•</span>
                            <span className="text-slate-500 font-mono">
                              {new Date(exp.date || exp.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <div className="text-right">
                          <span className="text-base font-black text-indigo-400">
                            {formatCurrency(exp.amount)}
                          </span>
                          <span className="block text-[10px] text-slate-500 font-semibold uppercase">
                            Split: {exp.split_type}
                          </span>
                        </div>
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 transition"
                          title="Delete Expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Split Details Chips */}
                    {Array.isArray(exp.splits) && exp.splits.length > 0 && (
                      <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 flex flex-wrap gap-2 text-[11px]">
                        <span className="text-slate-500 font-semibold self-center">Splits:</span>
                        {exp.splits.map(s => (
                          <div key={s.id} className="bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg flex items-center space-x-1.5">
                            <span className="text-slate-300 font-medium">{s.userName}:</span>
                            <span className="text-indigo-300 font-bold">{formatCurrency(s.owed_amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WHO GIVES WHOM (DIRECT SETTLEMENT CALCULATOR) */}
      {activeTab === 'balances' && (
        <div className="space-y-6">
          {/* DIRECT CALCULATOR SUMMARY BANNER */}
          <div className="bg-slate-900 border border-indigo-500/40 p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <span className="text-[11px] uppercase font-bold text-indigo-400 tracking-wider">Direct Payment Settlement Calculator</span>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                  Bill, Payers & Calculated Results Breakdown
                </h3>
              </div>
              <div className="flex items-center space-x-3">
                <div className="bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800 text-right">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Total Bill</span>
                  <p className="text-lg font-black text-emerald-400">{formatCurrency(totalSpend)}</p>
                </div>
                <div className="bg-slate-950 px-4 py-2 rounded-2xl border border-slate-800 text-right">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Equal Share / Friend</span>
                  <p className="text-lg font-black text-indigo-300">{formatCurrency(perPersonFairShare)}</p>
                </div>
              </div>
            </div>

            {/* DETAILED BILL & CALCULATED RESULTS BREAKDOWN BOX */}
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <Receipt className="w-5 h-5 text-indigo-400" />
                  <h4 className="text-sm font-black text-white uppercase tracking-wider">Bill & Payers Overview</h4>
                </div>
                <span className="text-xs font-extrabold text-indigo-300 font-mono">
                  Bill: {formatCurrency(totalSpend)} total (Equal share = {formatCurrency(perPersonFairShare)} each)
                </span>
              </div>

              {/* Payers Contribution List */}
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase font-bold text-slate-400 tracking-wider block">Payers:</span>
                <div className="flex flex-wrap gap-2">
                  {members.map(m => {
                    const uid = m.user_id || m.id;
                    const paid = memberPaidMap[uid] || 0;
                    return (
                      <div key={uid} className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-xl text-xs flex items-center space-x-2">
                        <span className="font-extrabold text-white">{m.name}:</span>
                        <span className={`font-black ${paid > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                          Paid {formatCurrency(paid)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Calculated Results Line-By-Line */}
              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <span className="text-[11px] uppercase font-bold text-indigo-400 tracking-wider block">
                  Calculated Member Results:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {balanceSummary?.netBalances?.map(b => {
                    const uid = b.user.user_id || b.user.id;
                    const paidAmt = memberPaidMap[uid] || 0;
                    const net = b.netBalance;
                    return (
                      <div key={b.user.id} className="bg-slate-900/80 border border-slate-800 p-3 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <span className="font-extrabold text-white">{b.user.name}:</span>
                          <span className="text-slate-400 ml-1">Paid {formatCurrency(paidAmt)}, Share {formatCurrency(perPersonFairShare)}</span>
                        </div>
                        <div className="flex items-center space-x-1 font-black">
                          <span className="text-slate-400">→</span>
                          <span className={net >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {net >= 0 ? `+${formatCurrency(net)} (gets back ${formatCurrency(net)})` : `${formatCurrency(net)} (owes ${formatCurrency(Math.abs(net))})`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* DIRECT SIMPLIFIED SETTLEMENT CARDS */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-black text-white uppercase tracking-wider block flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Calculated Direct Transfers (Who Gives Whom):</span>
              </span>

              {balanceSummary?.simplifiedSettlements?.length === 0 ? (
                <div className="p-6 bg-slate-950/80 border border-slate-800 rounded-2xl text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-extrabold text-white">Everyone is All Settled Up! 🎉</p>
                  <p className="text-xs text-slate-400">No outstanding payments are required between any friends.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {balanceSummary.simplifiedSettlements.map((transfer, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-950 border border-slate-800 p-5 rounded-2xl flex items-center justify-between hover:border-indigo-500/50 transition shadow-lg"
                    >
                      <div className="flex items-center space-x-3.5">
                        <span className="text-lg">👉</span>
                        <div
                          className="w-10 h-10 rounded-full text-white font-bold flex items-center justify-center text-sm shadow-md"
                          style={{ backgroundColor: transfer.fromUser?.avatar_color || '#4F46E5' }}
                        >
                          {transfer.fromUser?.name?.charAt(0)}
                        </div>
                        <div>
                          <div className="text-sm font-extrabold text-white flex items-center space-x-1.5">
                            <span className="text-rose-400">{transfer.fromUser?.name}</span>
                            <span className="text-slate-400 text-xs font-semibold">gives</span>
                            <span className="text-indigo-300 font-black">{formatCurrency(transfer.amount)}</span>
                            <span className="text-slate-400 text-xs font-semibold">to</span>
                            <span className="text-emerald-400">{transfer.toUser?.name}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleQuickSettle(transfer)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl shadow-md transition"
                      >
                        Settle Up
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VISUAL ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Pie Chart */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <PieIcon className="w-5 h-5 text-indigo-400" />
              <span>Spending by Category</span>
            </h3>

            {analytics?.categoryBreakdown?.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">No data available yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.categoryBreakdown}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ category, amount }) => `${category}: ₹${amount}`}
                    >
                      {analytics?.categoryBreakdown?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={categoryColors[index % categoryColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Spender Leaderboard Bar Chart */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Calculator className="w-5 h-5 text-emerald-400" />
              <span>Total Paid by Member</span>
            </h3>

            {analytics?.spenderBreakdown?.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-10">No data available yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.spenderBreakdown}>
                    <XAxis dataKey="name" stroke="#64748B" fontSize={12} />
                    <YAxis stroke="#64748B" fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="amount" fill="#6366F1" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: MEMBERS & ACTIVITY */}
      {activeTab === 'members' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Members List */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-xl lg:col-span-1">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center space-x-2">
                <Users className="w-5 h-5 text-indigo-400" />
                <span>Friends List ({members.length})</span>
              </h3>
              <button
                onClick={() => setIsAddMemberOpen(true)}
                className="p-1.5 bg-indigo-600/20 hover:bg-indigo-600 text-indigo-300 hover:text-white rounded-lg border border-indigo-500/30 text-xs font-semibold transition flex items-center space-x-1"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add Friend</span>
              </button>
            </div>

            <div className="space-y-3">
              {members.map(m => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-slate-950 rounded-2xl border border-slate-800">
                  <div className="flex items-center space-x-3">
                    <div
                      className="w-9 h-9 rounded-full text-white font-bold flex items-center justify-center text-xs shadow-inner"
                      style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                    >
                      {m.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">{m.name}</p>
                    </div>
                  </div>

                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 uppercase">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 shadow-xl lg:col-span-2">
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <span>Recent Activity Feed</span>
            </h3>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {activities?.length === 0 ? (
                <p className="text-xs text-slate-500">No activity logged yet.</p>
              ) : (
                activities.map(act => (
                  <div key={act.id} className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 flex items-start space-x-3">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5" />
                    <div>
                      <p className="text-xs font-semibold text-slate-200">{act.details}</p>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {new Date(act.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
        groupId={groupId}
        members={members}
        onExpenseAdded={fetchGroupDetail}
      />

      <SettleUpModal
        isOpen={isSettleUpOpen}
        onClose={() => setIsSettleUpOpen(false)}
        groupId={groupId}
        members={members}
        prefill={settlePrefill}
        onSettlementRecorded={fetchGroupDetail}
      />

      <AddMemberModal
        isOpen={isAddMemberOpen}
        onClose={() => setIsAddMemberOpen(false)}
        groupId={groupId}
        onMemberAdded={fetchGroupDetail}
      />
    </div>
  );
}
