import express from 'express';
import { DB } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

const getSymbol = (code) => {
  const symbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', CAD: 'CA$', AUD: 'A$' };
  return symbols[code] || '₹';
};

// Create Expense in Group
router.post('/group/:groupId', authenticate, (req, res) => {
  try {
    const groupId = req.params.groupId;
    const { title, amount, paid_by, multiplePayers, category, split_type, notes, date, splitDetails, currency } = req.body;

    if (!title || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Title and a positive amount are required.' });
    }

    if (!DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied. You are not a member of this group.' });
    }

    const currCode = currency || req.user.currency || 'INR';
    const sym = getSymbol(currCode);
    const totalAmount = Number(amount);
    const members = DB.getGroupMembers(groupId);
    const memberIds = members.map(m => m.user_id || m.id);

    let parsedMultiplePayers = [];
    let primaryPayer = paid_by;

    // Validate and process Multiple Payers if provided
    if (Array.isArray(multiplePayers) && multiplePayers.length > 0) {
      let sumPaid = 0;
      parsedMultiplePayers = multiplePayers
        .filter(p => Number(p.amount) > 0)
        .map(p => {
          const valNum = Number(p.amount || 0);
          sumPaid += valNum;
          const uObj = DB.findUserById(p.user_id);
          return {
            user_id: p.user_id,
            name: uObj ? uObj.name : 'Unknown',
            amount: valNum
          };
        });

      if (parsedMultiplePayers.length > 0) {
        if (Math.abs(sumPaid - totalAmount) > 0.05) {
          return res.status(400).json({
            error: `Sum of paid amounts (${sym}${sumPaid.toFixed(2)}) must equal total expense amount (${sym}${totalAmount.toFixed(2)}).`
          });
        }
        primaryPayer = parsedMultiplePayers[0].user_id;
      }
    }

    if (!primaryPayer) {
      return res.status(400).json({ error: 'Payer is required.' });
    }

    let parsedSplits = [];

    // Compute split shares based on split_type
    if (split_type === 'EQUAL') {
      const selectedUsers = Array.isArray(splitDetails?.selectedUsers) && splitDetails.selectedUsers.length > 0
        ? splitDetails.selectedUsers
        : memberIds;

      const perPerson = Math.round((totalAmount / selectedUsers.length) * 100) / 100;
      parsedSplits = selectedUsers.map(uid => ({
        user_id: uid,
        owed_amount: perPerson,
        share_percentage: Math.round((100 / selectedUsers.length) * 100) / 100,
        share_count: 1
      }));
    } else if (split_type === 'EXACT') {
      const exactSplits = splitDetails?.exactAmounts || {};
      let sum = 0;
      parsedSplits = Object.entries(exactSplits).map(([uid, val]) => {
        const valNum = Number(val || 0);
        sum += valNum;
        return {
          user_id: uid,
          owed_amount: valNum,
          share_percentage: Math.round((valNum / totalAmount) * 10000) / 100,
          share_count: 1
        };
      });

      if (Math.abs(sum - totalAmount) > 0.05) {
        return res.status(400).json({
          error: `Exact split amounts sum up to ${sym}${sum.toFixed(2)}, which does not match total expense ${sym}${totalAmount.toFixed(2)}.`
        });
      }
    } else if (split_type === 'PERCENT') {
      const percentages = splitDetails?.percentages || {};
      let sumPercent = 0;
      parsedSplits = Object.entries(percentages).map(([uid, pct]) => {
        const pctNum = Number(pct || 0);
        sumPercent += pctNum;
        const owed = Math.round((totalAmount * (pctNum / 100)) * 100) / 100;
        return {
          user_id: uid,
          owed_amount: owed,
          share_percentage: pctNum,
          share_count: 1
        };
      });

      if (Math.abs(sumPercent - 100) > 0.1) {
        return res.status(400).json({
          error: `Percentages sum up to ${sumPercent}%, which must equal 100%.`
        });
      }
    } else if (split_type === 'SHARES') {
      const shares = splitDetails?.shares || {};
      let totalShares = 0;
      Object.values(shares).forEach(s => totalShares += Number(s || 0));

      if (totalShares <= 0) {
        return res.status(400).json({ error: 'Total shares must be greater than 0.' });
      }

      parsedSplits = Object.entries(shares).map(([uid, count]) => {
        const shareNum = Number(count || 0);
        const owed = Math.round((totalAmount * (shareNum / totalShares)) * 100) / 100;
        return {
          user_id: uid,
          owed_amount: owed,
          share_percentage: Math.round((shareNum / totalShares) * 10000) / 100,
          share_count: shareNum
        };
      });
    }

    const expenseId = `exp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const newExpense = DB.createExpense(
      {
        id: expenseId,
        group_id: groupId,
        paid_by: primaryPayer,
        multiple_payers: parsedMultiplePayers.length > 0 ? parsedMultiplePayers : undefined,
        title,
        amount: totalAmount,
        currency: currCode,
        category: category || 'General',
        split_type,
        notes,
        date
      },
      parsedSplits
    );

    let payerDescription = '';
    if (parsedMultiplePayers.length > 1) {
      payerDescription = parsedMultiplePayers.map(p => `${p.name} (${sym}${p.amount})`).join(', ');
    } else {
      const pUser = DB.findUserById(primaryPayer);
      payerDescription = pUser ? pUser.name : 'someone';
    }

    DB.addActivity(
      groupId,
      req.user.id,
      'ADD_EXPENSE',
      `${req.user.name} added expense "${title}" (${sym}${totalAmount}) paid by ${payerDescription}`
    );

    res.status(201).json(newExpense);
  } catch (err) {
    console.error('Error creating expense:', err);
    res.status(500).json({ error: 'Failed to add expense.' });
  }
});

// Delete Expense
router.delete('/:id', authenticate, (req, res) => {
  try {
    const expenseId = req.params.id;
    const allGroups = DB.getGroupsForUser(req.user.id);
    let targetGroup = null;
    let targetExpense = null;

    for (const group of allGroups) {
      const exps = DB.getGroupExpenses(group.id);
      const found = exps.find(e => e.id === expenseId);
      if (found) {
        targetGroup = group;
        targetExpense = found;
        break;
      }
    }

    if (!targetExpense) {
      return res.status(404).json({ error: 'Expense not found or access denied.' });
    }

    const currCode = targetExpense.currency || req.user.currency || 'INR';
    const sym = getSymbol(currCode);

    DB.deleteExpense(expenseId);
    DB.addActivity(
      targetGroup.id,
      req.user.id,
      'DELETE_EXPENSE',
      `${req.user.name} deleted expense "${targetExpense.title}" (${sym}${targetExpense.amount})`
    );

    res.json({ message: 'Expense deleted successfully.' });
  } catch (err) {
    console.error('Error deleting expense:', err);
    res.status(500).json({ error: 'Failed to delete expense.' });
  }
});

export default router;
