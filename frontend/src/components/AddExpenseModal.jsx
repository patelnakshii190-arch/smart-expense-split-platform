import React, { useState, useEffect } from 'react';
import { X, DollarSign, Calculator, Check, PieChart, Percent, Layers, Users, User, Utensils, Car, ShoppingBag, Receipt, Film } from 'lucide-react';
import { expenseAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AddExpenseModal({ isOpen, onClose, groupId, members, onExpenseAdded }) {
  const { user, formatCurrency, getCurrencySymbol } = useAuth();

  const getMemberId = (m) => m.user_id || m.id;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [payerMode, setPayerMode] = useState('SINGLE'); // SINGLE | MULTIPLE
  const [paidBy, setPaidBy] = useState(user?.id || '');
  const [multiplePayerAmounts, setMultiplePayerAmounts] = useState({});
  const [category, setCategory] = useState('General');
  const [splitType, setSplitType] = useState('EQUAL'); // EQUAL | EXACT | PERCENT | SHARES
  const [notes, setNotes] = useState('');

  const [selectedUsers, setSelectedUsers] = useState([]);
  const [exactAmounts, setExactAmounts] = useState({});
  const [percentages, setPercentages] = useState({});
  const [shares, setShares] = useState({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currencySymbol = getCurrencySymbol();

  useEffect(() => {
    if (members && members.length > 0) {
      const allMemberIds = members.map(m => getMemberId(m)).filter(Boolean);
      setSelectedUsers(allMemberIds);
      
      const currentUserId = user?.id;
      const validPayer = allMemberIds.includes(currentUserId) ? currentUserId : allMemberIds[0];
      setPaidBy(validPayer);

      const defaultPct = (100 / members.length).toFixed(1);
      const initPct = {};
      const initShares = {};
      const initExact = {};
      const initPayerAmounts = {};
      members.forEach(m => {
        const uid = getMemberId(m);
        initPct[uid] = defaultPct;
        initShares[uid] = '1';
        initExact[uid] = '0';
        initPayerAmounts[uid] = '0';
      });
      setPercentages(initPct);
      setShares(initShares);
      setExactAmounts(initExact);
      setMultiplePayerAmounts(initPayerAmounts);
    }
  }, [members, user, isOpen]);

  if (!isOpen) return null;

  const numAmount = parseFloat(amount) || 0;

  // Validation Computations
  const getValidationInfo = () => {
    if (payerMode === 'MULTIPLE') {
      let sumPaid = 0;
      Object.values(multiplePayerAmounts).forEach(v => sumPaid += parseFloat(v) || 0);
      if (Math.abs(sumPaid - numAmount) > 0.05) {
        return { valid: false, message: `Sum of paid amounts (${currencySymbol}${sumPaid.toFixed(2)}) must equal total expense ${currencySymbol}${numAmount.toFixed(2)}` };
      }
    }

    if (splitType === 'EQUAL') {
      const count = selectedUsers.length;
      if (count === 0) return { valid: false, message: 'Select at least 1 member to split.' };
      const perPerson = count > 0 ? (numAmount / count).toFixed(2) : '0.00';
      return { valid: true, perPerson };
    }
    if (splitType === 'EXACT') {
      let sum = 0;
      Object.values(exactAmounts).forEach(v => sum += parseFloat(v) || 0);
      const diff = Math.abs(sum - numAmount);
      if (diff > 0.05) {
        return { valid: false, message: `Sum of exact split shares (${currencySymbol}${sum.toFixed(2)}) must equal ${currencySymbol}${numAmount.toFixed(2)}` };
      }
      return { valid: true, sum };
    }
    if (splitType === 'PERCENT') {
      let sumPct = 0;
      Object.values(percentages).forEach(v => sumPct += parseFloat(v) || 0);
      if (Math.abs(sumPct - 100) > 0.5) {
        return { valid: false, message: `Percentages sum to ${sumPct.toFixed(1)}% (must equal 100%)` };
      }
      return { valid: true, sumPct };
    }
    if (splitType === 'SHARES') {
      let totalShares = 0;
      Object.values(shares).forEach(v => totalShares += parseFloat(v) || 0);
      if (totalShares <= 0) return { valid: false, message: 'Total shares must be greater than 0.' };
      return { valid: true, totalShares };
    }
    return { valid: true };
  };

  const validation = getValidationInfo();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Please enter expense title.');
      return;
    }
    if (numAmount <= 0) {
      setError('Expense amount must be greater than 0.');
      return;
    }
    if (!validation.valid) {
      setError(validation.message || 'Invalid expense configuration.');
      return;
    }

    try {
      setLoading(true);
      const multiplePayersList = payerMode === 'MULTIPLE'
        ? Object.entries(multiplePayerAmounts)
            .filter(([_, val]) => parseFloat(val) > 0)
            .map(([uid, val]) => ({ user_id: uid, amount: parseFloat(val) }))
        : [];

      const payload = {
        title,
        amount: numAmount,
        paid_by: paidBy,
        multiplePayers: multiplePayersList,
        category,
        split_type: splitType,
        notes,
        currency: user?.currency || 'INR',
        splitDetails: {
          selectedUsers,
          exactAmounts,
          percentages,
          shares
        }
      };

      const res = await expenseAPI.createExpense(groupId, payload);
      onExpenseAdded(res.data);

      setTitle('');
      setAmount('');
      setNotes('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add expense.');
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { name: 'General', icon: '⚡' },
    { name: 'Food & Dining', icon: '🍔' },
    { name: 'Travel & Taxi', icon: '🚕' },
    { name: 'Rent & Bills', icon: '🏡' },
    { name: 'Entertainment', icon: '🎬' },
    { name: 'Shopping', icon: '🛍️' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl my-8 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-800/40">
          <div className="flex items-center space-x-2">
            <Calculator className="w-5 h-5 text-indigo-400" />
            <h3 className="text-lg font-bold text-white">Add Shared Expense</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Title & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Dinner, Rent, Tickets"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-semibold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                Total Amount ({currencySymbol}) *
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-indigo-400 font-bold text-sm">{currencySymbol}</span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-8 pr-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white font-bold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* Expense Category Selector */}
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Expense Category
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
              {[
                { name: 'General', icon: Layers },
                { name: 'Food', icon: Utensils },
                { name: 'Transport', icon: Car },
                { name: 'Shopping', icon: ShoppingBag },
                { name: 'Bills', icon: Receipt },
                { name: 'Entertainment', icon: Film }
              ].map((cat) => {
                const IconComp = cat.icon;
                const isSelected = category === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setCategory(cat.name)}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border text-xs font-bold transition duration-150 ${
                      isSelected
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 shadow-md shadow-indigo-500/10'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-white'
                    }`}
                  >
                    <IconComp className={`w-4 h-4 mb-1 ${isSelected ? 'text-indigo-400' : 'text-slate-500'}`} />
                    <span className="text-[10px]">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payer Selector Header */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase text-slate-400">
                Who Paid?
              </label>
              <div className="flex space-x-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPayerMode('SINGLE')}
                  className={`px-2.5 py-0.5 rounded font-bold transition ${payerMode === 'SINGLE' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                >
                  Single Payer
                </button>
                <button
                  type="button"
                  onClick={() => setPayerMode('MULTIPLE')}
                  className={`px-2.5 py-0.5 rounded font-bold transition ${payerMode === 'MULTIPLE' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                >
                  Multiple Payers
                </button>
              </div>
            </div>

            {payerMode === 'SINGLE' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {members.map(m => {
                      const uid = getMemberId(m);
                      return (
                        <option key={uid} value={uid}>
                          {m.name} {uid === user?.id ? '(You)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    {categories.map(cat => (
                      <option key={cat.name} value={cat.name}>
                        {cat.icon} {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <p className="text-[11px] text-indigo-300 font-semibold mb-2">
                  Enter how much rupees each person paid towards the total {currencySymbol}{numAmount || 0}:
                </p>
                {members.map(m => {
                  const uid = getMemberId(m);
                  return (
                    <div key={uid} className="flex items-center justify-between p-2 bg-slate-900 rounded-lg border border-slate-800">
                      <span className="text-xs font-bold text-white">{m.name}</span>
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-1.5 text-indigo-400 text-xs font-bold">{currencySymbol}</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={multiplePayerAmounts[uid] || ''}
                          onChange={(e) => setMultiplePayerAmounts({ ...multiplePayerAmounts, [uid]: e.target.value })}
                          className="w-full pl-6 pr-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-xs text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Split Mode Selector Tabs */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-2">
              Split Mode
            </label>
            <div className="grid grid-cols-4 gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              {[
                { id: 'EQUAL', label: 'Equal', icon: Calculator },
                { id: 'EXACT', label: 'Exact', icon: DollarSign },
                { id: 'PERCENT', label: '% Percent', icon: Percent },
                { id: 'SHARES', label: 'Shares', icon: Layers }
              ].map(mode => {
                const Icon = mode.icon;
                const active = splitType === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSplitType(mode.id)}
                    className={`flex items-center justify-center space-x-1 py-2 px-1 rounded-lg text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Split Details Container */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Member Split Shares ({selectedUsers.length} selected):</span>
              {!validation.valid && (
                <span className="text-[11px] font-medium text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                  {validation.message}
                </span>
              )}
            </div>

            {/* EQUAL SPLIT */}
            {splitType === 'EQUAL' && (
              <div className="space-y-2">
                {members.map(m => {
                  const uid = getMemberId(m);
                  const isChecked = selectedUsers.includes(uid);
                  return (
                    <div
                      key={uid}
                      onClick={() => {
                        if (isChecked) {
                          setSelectedUsers(selectedUsers.filter(id => id !== uid));
                        } else {
                          setSelectedUsers([...selectedUsers, uid]);
                        }
                      }}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition ${
                        isChecked
                          ? 'bg-indigo-600/15 border-indigo-500/50 text-white'
                          : 'bg-slate-900/50 border-slate-800 text-slate-500 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <div
                          className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                        >
                          {m.name.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-slate-200">{m.name}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {isChecked && (
                          <span className="text-xs font-bold text-indigo-300">
                            {formatCurrency(numAmount / (selectedUsers.length || 1))}
                          </span>
                        )}
                        <div className={`w-5 h-5 rounded-md flex items-center justify-center border ${isChecked ? 'bg-indigo-600 border-indigo-500 text-white' : 'border-slate-700 bg-slate-800'}`}>
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* EXACT SPLIT */}
            {splitType === 'EXACT' && (
              <div className="space-y-2">
                {members.map(m => {
                  const uid = getMemberId(m);
                  return (
                    <div key={uid} className="flex items-center justify-between p-2 bg-slate-900 rounded-xl border border-slate-800">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                        >
                          {m.name.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-slate-200">{m.name}</span>
                      </div>
                      <div className="relative w-28">
                        <span className="absolute left-2.5 top-1.5 text-indigo-400 text-xs font-bold">{currencySymbol}</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={exactAmounts[uid] || ''}
                          onChange={(e) => setExactAmounts({ ...exactAmounts, [uid]: e.target.value })}
                          className="w-full pl-6 pr-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-xs text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* PERCENT SPLIT */}
            {splitType === 'PERCENT' && (
              <div className="space-y-2">
                {members.map(m => {
                  const uid = getMemberId(m);
                  const pctVal = parseFloat(percentages[uid]) || 0;
                  const calculatedOwed = (numAmount * (pctVal / 100)).toFixed(2);
                  return (
                    <div key={uid} className="flex items-center justify-between p-2 bg-slate-900 rounded-xl border border-slate-800">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                        >
                          {m.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-200">{m.name}</p>
                          <p className="text-[10px] text-indigo-400 font-semibold">{formatCurrency(calculatedOwed)}</p>
                        </div>
                      </div>
                      <div className="relative w-24">
                        <input
                          type="number"
                          step="0.1"
                          placeholder="0"
                          value={percentages[uid] || ''}
                          onChange={(e) => setPercentages({ ...percentages, [uid]: e.target.value })}
                          className="w-full pr-6 pl-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-xs text-right focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                        <span className="absolute right-2 top-1.5 text-slate-400 text-xs">%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* SHARES SPLIT */}
            {splitType === 'SHARES' && (
              <div className="space-y-2">
                {members.map(m => {
                  const uid = getMemberId(m);
                  let totalShares = 0;
                  Object.values(shares).forEach(s => totalShares += parseFloat(s) || 0);
                  const userShares = parseFloat(shares[uid]) || 0;
                  const owed = totalShares > 0 ? ((userShares / totalShares) * numAmount).toFixed(2) : '0.00';

                  return (
                    <div key={uid} className="flex items-center justify-between p-2 bg-slate-900 rounded-xl border border-slate-800">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center"
                          style={{ backgroundColor: m.avatar_color || '#4F46E5' }}
                        >
                          {m.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-200">{m.name}</p>
                          <p className="text-[10px] text-indigo-400 font-semibold">{formatCurrency(owed)}</p>
                        </div>
                      </div>
                      <div className="relative w-20">
                        <input
                          type="number"
                          step="1"
                          min="0"
                          placeholder="1"
                          value={shares[uid] || ''}
                          onChange={(e) => setShares({ ...shares, [uid]: e.target.value })}
                          className="w-full px-2 py-1 bg-slate-800 border border-slate-700 rounded-lg text-white font-bold text-xs text-center focus:outline-none focus:ring-1 focus:ring-indigo-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="Additional expense details..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-xs"
            />
          </div>

          {/* Submit Actions */}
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
              disabled={loading || !validation.valid}
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center space-x-1.5"
            >
              {loading ? 'Saving...' : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
