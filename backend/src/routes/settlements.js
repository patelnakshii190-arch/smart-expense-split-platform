import express from 'express';
import { DB } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

const getSymbol = (code) => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$' };
  return symbols[code] || '₹';
};

// Record a settlement payment in group
router.post('/group/:groupId', authenticate, (req, res) => {
  try {
    const groupId = req.params.groupId;
    const { payer_id, payee_id, amount, currency, notes, date } = req.body;

    if (!payer_id || !payee_id || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Payer, payee, and positive amount are required.' });
    }

    if (payer_id === payee_id) {
      return res.status(400).json({ error: 'Payer and payee cannot be the same person.' });
    }

    if (!DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    const currCode = currency || req.user.currency || 'INR';
    const sym = getSymbol(currCode);

    const settlementId = `st_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newSettlement = DB.createSettlement({
      id: settlementId,
      group_id: groupId,
      payer_id,
      payee_id,
      amount: Number(amount),
      currency: currCode,
      notes: notes || '',
      date: date || new Date().toISOString()
    });

    const payer = DB.findUserById(payer_id);
    const payee = DB.findUserById(payee_id);

    DB.addActivity(
      groupId,
      req.user.id,
      'RECORD_SETTLEMENT',
      `${payer ? payer.name : 'Payer'} paid ${payee ? payee.name : 'Payee'} ${sym}${Number(amount).toFixed(2)}`
    );

    res.status(201).json(newSettlement);
  } catch (err) {
    console.error('Error recording settlement:', err);
    res.status(500).json({ error: 'Failed to record settlement payment.' });
  }
});

export default router;
