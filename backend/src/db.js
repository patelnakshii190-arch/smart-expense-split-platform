import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.join(__dirname, '..', 'data.json');

// Default Database Schema
const initialData = {
  users: [],
  groups: [],
  group_members: [],
  expenses: [],
  expense_splits: [],
  settlements: [],
  activities: []
};

// Memory Cache + Atomic File Sync
let db = { ...initialData };

function loadDb() {
  try {
    if (fs.existsSync(dbFilePath)) {
      const raw = fs.readFileSync(dbFilePath, 'utf8');
      const parsed = JSON.parse(raw);
      db = { ...initialData, ...parsed };
    } else {
      saveDb();
    }
  } catch (err) {
    console.error('Error loading database file, initializing fresh:', err);
    saveDb();
  }
}

function saveDb() {
  try {
    const dir = path.dirname(dbFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(dbFilePath, JSON.stringify(db, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

// Initialize on import
loadDb();

export const DB = {
  // --- USERS ---
  findUserByEmail(email) {
    return db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },
  findUserById(id) {
    return db.users.find(u => u.id === id);
  },
  createUser(user) {
    const newUser = {
      id: user.id,
      name: user.name,
      email: user.email.toLowerCase(),
      password_hash: user.password_hash,
      currency: user.currency || 'INR',
      avatar_color: user.avatar_color || '#4F46E5',
      created_at: new Date().toISOString()
    };
    db.users.push(newUser);
    saveDb();
    return newUser;
  },

  // --- GROUPS ---
  findGroupById(id) {
    return db.groups.find(g => g.id === id);
  },
  findGroupByInviteCode(code) {
    return db.groups.find(g => g.invite_code.toUpperCase() === code.toUpperCase());
  },
  getGroupsForUser(userId) {
    const memberGroupIds = db.group_members
      .filter(m => m.user_id === userId)
      .map(m => m.group_id);

    return db.groups.filter(g => memberGroupIds.includes(g.id));
  },
  createGroup(groupData) {
    const newGroup = {
      id: groupData.id,
      name: groupData.name,
      description: groupData.description || '',
      category: groupData.category || 'Trip',
      invite_code: groupData.invite_code,
      created_by: groupData.created_by,
      created_at: new Date().toISOString()
    };
    db.groups.push(newGroup);

    db.group_members.push({
      id: `gm_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      group_id: newGroup.id,
      user_id: groupData.created_by,
      role: 'admin',
      joined_at: new Date().toISOString()
    });

    saveDb();
    return newGroup;
  },
  deleteGroup(groupId) {
    db.groups = db.groups.filter(g => g.id !== groupId);
    db.group_members = db.group_members.filter(m => m.group_id !== groupId);
    const groupExpenseIds = db.expenses.filter(e => e.group_id === groupId).map(e => e.id);
    db.expenses = db.expenses.filter(e => e.group_id !== groupId);
    db.expense_splits = db.expense_splits.filter(s => !groupExpenseIds.includes(s.expense_id));
    db.settlements = db.settlements.filter(s => s.group_id !== groupId);
    db.activities = db.activities.filter(a => a.group_id !== groupId);
    saveDb();
    return true;
  },

  // --- GROUP MEMBERS ---
  getGroupMembers(groupId) {
    const memberRecords = db.group_members.filter(m => m.group_id === groupId);
    return memberRecords.map(m => {
      const user = DB.findUserById(m.user_id);
      return {
        id: m.user_id,
        user_id: m.user_id,
        group_member_id: m.id,
        group_id: m.group_id,
        role: m.role,
        joined_at: m.joined_at,
        name: user ? user.name : 'Unknown',
        email: user ? user.email : '',
        avatar_color: user ? user.avatar_color : '#4F46E5',
        currency: user ? user.currency : 'INR'
      };
    });
  },
  isUserInGroup(groupId, userId) {
    return db.group_members.some(m => m.group_id === groupId && m.user_id === userId);
  },
  addMemberToGroup(groupId, userId, role = 'member') {
    if (this.isUserInGroup(groupId, userId)) return null;

    const newMember = {
      id: `gm_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      group_id: groupId,
      user_id: userId,
      role,
      joined_at: new Date().toISOString()
    };
    db.group_members.push(newMember);
    saveDb();
    return newMember;
  },

  // --- EXPENSES & SPLITS ---
  getGroupExpenses(groupId) {
    const groupExpenses = db.expenses
      .filter(e => e.group_id === groupId)
      .sort((a, b) => new Date(b.date || b.created_at) - new Date(a.date || a.created_at));

    return groupExpenses.map(expense => {
      const paidByUser = DB.findUserById(expense.paid_by);
      const splits = db.expense_splits
        .filter(s => s.expense_id === expense.id)
        .map(s => {
          const u = DB.findUserById(s.user_id);
          return {
            ...s,
            userName: u ? u.name : 'Unknown'
          };
        });

      return {
        ...expense,
        paidByName: paidByUser ? paidByUser.name : 'Unknown',
        paidByColor: paidByUser ? paidByUser.avatar_color : '#4F46E5',
        splits
      };
    });
  },
  createExpense(expenseData, splitsData) {
    const newExpense = {
      id: expenseData.id,
      group_id: expenseData.group_id,
      paid_by: expenseData.paid_by,
      title: expenseData.title,
      amount: Number(expenseData.amount),
      currency: expenseData.currency || 'INR',
      category: expenseData.category || 'General',
      split_type: expenseData.split_type || 'EQUAL',
      notes: expenseData.notes || '',
      date: expenseData.date || new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    db.expenses.push(newExpense);

    splitsData.forEach(split => {
      db.expense_splits.push({
        id: `sp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        expense_id: newExpense.id,
        user_id: split.user_id,
        owed_amount: Number(split.owed_amount),
        share_percentage: Number(split.share_percentage || 0),
        share_count: Number(split.share_count || 1)
      });
    });

    saveDb();
    return newExpense;
  },
  deleteExpense(expenseId) {
    db.expenses = db.expenses.filter(e => e.id !== expenseId);
    db.expense_splits = db.expense_splits.filter(s => s.expense_id !== expenseId);
    saveDb();
    return true;
  },

  // --- SETTLEMENTS ---
  getGroupSettlements(groupId) {
    const list = db.settlements
      .filter(s => s.group_id === groupId)
      .sort((a, b) => new Date(b.date || b.created_at) - new Date(a.date || a.created_at));

    return list.map(st => {
      const payer = DB.findUserById(st.payer_id);
      const payee = DB.findUserById(st.payee_id);
      return {
        ...st,
        payerName: payer ? payer.name : 'Unknown',
        payeeName: payee ? payee.name : 'Unknown'
      };
    });
  },
  createSettlement(data) {
    const newSettlement = {
      id: data.id,
      group_id: data.group_id,
      payer_id: data.payer_id,
      payee_id: data.payee_id,
      amount: Number(data.amount),
      currency: data.currency || 'INR',
      notes: data.notes || '',
      date: data.date || new Date().toISOString(),
      created_at: new Date().toISOString()
    };

    db.settlements.push(newSettlement);
    saveDb();
    return newSettlement;
  },

  // --- ACTIVITIES ---
  getGroupActivities(groupId) {
    return db.activities
      .filter(a => a.group_id === groupId)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 50)
      .map(act => {
        const u = DB.findUserById(act.user_id);
        return {
          ...act,
          userName: u ? u.name : 'System'
        };
      });
  },
  addActivity(groupId, userId, action, details) {
    const act = {
      id: `act_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      group_id: groupId,
      user_id: userId,
      action,
      details,
      created_at: new Date().toISOString()
    };
    db.activities.push(act);
    saveDb();
    return act;
  }
};
