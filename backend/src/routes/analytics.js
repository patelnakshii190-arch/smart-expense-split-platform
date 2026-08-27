import express from 'express';
import { DB } from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get Analytics data for group (Categories breakdown & spender breakdown)
router.get('/group/:groupId', authenticate, (req, res) => {
  try {
    const groupId = req.params.groupId;
    if (!DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const expenses = DB.getGroupExpenses(groupId);
    const members = DB.getGroupMembers(groupId);

    // 1. Category Breakdown
    const categoryTotals = {};
    // 2. Spender Breakdown
    const spenderTotals = {};

    members.forEach(m => {
      spenderTotals[m.user_id] = {
        name: m.name,
        color: m.avatar_color,
        amount: 0
      };
    });

    expenses.forEach(e => {
      const cat = e.category || 'General';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + Number(e.amount || 0);

      if (spenderTotals[e.paid_by]) {
        spenderTotals[e.paid_by].amount += Number(e.amount || 0);
      } else {
        const u = DB.findUserById(e.paid_by);
        spenderTotals[e.paid_by] = {
          name: u ? u.name : 'Unknown',
          color: u ? u.avatar_color : '#4F46E5',
          amount: Number(e.amount || 0)
        };
      }
    });

    const categoryList = Object.entries(categoryTotals).map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100
    }));

    const spenderList = Object.values(spenderTotals).map(item => ({
      name: item.name,
      color: item.color,
      amount: Math.round(item.amount * 100) / 100
    }));

    res.json({
      categoryBreakdown: categoryList,
      spenderBreakdown: spenderList
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics.' });
  }
});

// CSV Export route
router.get('/group/:groupId/export', authenticate, (req, res) => {
  try {
    const groupId = req.params.groupId;
    const group = DB.findGroupById(groupId);
    if (!group || !DB.isUserInGroup(groupId, req.user.id)) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const expenses = DB.getGroupExpenses(groupId);

    let csvContent = 'Date,Title,Category,Amount,Paid By,Split Type,Notes\n';

    expenses.forEach(e => {
      const dateStr = new Date(e.date || e.created_at).toISOString().split('T')[0];
      const titleEsc = `"${(e.title || '').replace(/"/g, '""')}"`;
      const catEsc = `"${(e.category || '').replace(/"/g, '""')}"`;
      const paidByEsc = `"${(e.paidByName || '').replace(/"/g, '""')}"`;
      const notesEsc = `"${(e.notes || '').replace(/"/g, '""')}"`;

      csvContent += `${dateStr},${titleEsc},${catEsc},${e.amount},${paidByEsc},${e.split_type},${notesEsc}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${group.name.replace(/\s+/g, '_')}_expenses.csv"`);
    res.status(200).send(csvContent);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to export CSV.' });
  }
});

export default router;
