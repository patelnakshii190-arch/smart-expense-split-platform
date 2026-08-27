import React, { useState, useEffect } from 'react';
import { X, ArrowRightLeft, CheckCircle2, CreditCard, Banknote, Smartphone } from 'lucide-react';
import { settlementAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SettleUpModal({ isOpen, onClose, groupId, members, prefill, onSettlementRecorded }) {
  const { user, getCurrencySymbol } = useAuth();

  const [payerId, setPayerId] = useState('');
  const [payeeId, setPayeeId] = useState('');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const currencySymbol = getCurrencySymbol();

  useEffect(() => {
    if (prefill) {
      if (prefill.from) setPayerId(prefill.from);
      if (prefill.to) setPayeeId(prefill.to);
      if (prefill.amount) setAmount(prefill.amount.toString());
    } else if (members && members.length >= 2) {
      if (!payerId) setPayerId(user?.id || members[0].user_id);
      if (!payeeId) {
        const other = members.find(m => m.user_id !== (user?.id || members[0].user_id));
        if (other) setPayeeId(other.user_id);
      }
    }
  }, [prefill, members, user]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!payerId || !payeeId) {
      setError('Please select both payer and payee.');
      return;
    }
    if (payerId === payeeId) {
      setError('Payer and payee cannot be the same person.');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid positive payment amount.');
      return;
    }

    try {
      setLoading(true);
      const res = await settlementAPI.createSettlement(groupId, {
        payer_id: payerId,
        payee_id: payeeId,
        amount: parseFloat(amount),
        currency: user?.currency || 'INR',
        notes
      });
      onSettlementRecorded(res.data);
      setAmount('');
      setNotes('');
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record settlement payment.');
    } finally {
      setLoading(false);
    }
  };

  const paymentMethods = [
    { label: 'UPI / QR', icon: Smartphone },
    { label: 'GPay', icon: Smartphone },
    { label: 'PhonePe', icon: Smartphone },
    { label: 'Cash', icon: Banknote },
    { label: 'Bank Transfer', icon: CreditCard }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-emerald-950/30">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="text-base font-black text-white tracking-tight">Record Settlement Payment</h3>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white transition rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3.5 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-rose-300 text-xs font-bold">
              {error}
            </div>
          )}

          {/* Transfer Flow Visual */}
          <div className="grid grid-cols-5 gap-2 items-center bg-slate-950/80 p-4 rounded-2xl border border-slate-800 shadow-inner">
            <div className="col-span-2 space-y-1 text-center">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Paid By (Sender)</span>
              <select
                value={payerId}
                onChange={(e) => setPayerId(e.target.value)}
                className="w-full text-xs font-bold bg-slate-900 border border-slate-800 rounded-xl p-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 truncate"
              >
                {members.map(m => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-center text-emerald-400">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
                <ArrowRightLeft className="w-4 h-4 animate-pulse" />
              </div>
            </div>

            <div className="col-span-2 space-y-1 text-center">
              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Paid To (Receiver)</span>
              <select
                value={payeeId}
                onChange={(e) => setPayeeId(e.target.value)}
                className="w-full text-xs font-bold bg-slate-900 border border-slate-800 rounded-xl p-2 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 truncate"
              >
                {members.map(m => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Settlement Amount ({currencySymbol}) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-3 text-emerald-400 font-bold">{currencySymbol}</span>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-3 bg-slate-950/80 border border-slate-800 rounded-2xl text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
                required
              />
            </div>
          </div>

          {/* Quick Payment Method Pills */}
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-1.5">
              Payment Method / Note
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {paymentMethods.map(pm => {
                const IconComp = pm.icon;
                return (
                  <button
                    key={pm.label}
                    type="button"
                    onClick={() => setNotes(pm.label)}
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition flex items-center space-x-1 ${
                      notes === pm.label
                        ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                        : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <IconComp className="w-3 h-3 text-emerald-400" />
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              placeholder="e.g. Paid via GPay / UPI Ref ID..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-2.5 bg-slate-950/80 border border-slate-800 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs shadow-inner"
            />
          </div>

          {/* Actions */}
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
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center space-x-1.5 active:scale-95"
            >
              {loading ? 'Recording...' : 'Record Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
