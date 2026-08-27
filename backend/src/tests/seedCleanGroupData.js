import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.join(__dirname, '..', '..', 'data.json');

console.log('🌱 Seeding Single-Item Multiple Payers Group Data...');

const raw = fs.readFileSync(dbFilePath, 'utf8');
const data = JSON.parse(raw);

let userPatel = data.users.find(u => u.email === 'patelnakshii190@gmail.com');
if (!userPatel) {
  userPatel = data.users[0];
}

let userDiyanshi = data.users.find(u => u.name === 'diyanshi');
if (!userDiyanshi) {
  userDiyanshi = {
    id: `usr_diyanshi_${Date.now()}`,
    name: 'diyanshi',
    email: 'diyanshi@member.local',
    password_hash: 'guest_account_no_login',
    currency: 'INR',
    avatar_color: '#7C3AED',
    created_at: new Date().toISOString()
  };
  data.users.push(userDiyanshi);
}

let userRahul = data.users.find(u => u.name === 'rahul');
if (!userRahul) {
  userRahul = {
    id: `usr_rahul_${Date.now()}`,
    name: 'rahul',
    email: 'rahul@member.local',
    password_hash: 'guest_account_no_login',
    currency: 'INR',
    avatar_color: '#4F46E5',
    created_at: new Date().toISOString()
  };
  data.users.push(userRahul);
}

let userAmit = data.users.find(u => u.name === 'amit');
if (!userAmit) {
  userAmit = {
    id: `usr_amit_${Date.now()}`,
    name: 'amit',
    email: 'amit@member.local',
    password_hash: 'guest_account_no_login',
    currency: 'INR',
    avatar_color: '#10B981',
    created_at: new Date().toISOString()
  };
  data.users.push(userAmit);
}

// Find or Create Group "Goa Vacation & Party"
let group = data.groups.find(g => g.created_by === userPatel.id && g.name.includes('Goa'));
if (!group) {
  group = {
    id: `grp_goa_${Date.now()}`,
    name: 'Goa Vacation & Party',
    description: '4 Friends Shared Trip Expenses',
    category: 'Trip',
    invite_code: 'GOA2026',
    created_by: userPatel.id,
    created_at: new Date().toISOString()
  };
  data.groups.push(group);
}

const memberIds = [userPatel.id, userDiyanshi.id, userRahul.id, userAmit.id];

// Ensure all 4 members belong to group
memberIds.forEach((uid, index) => {
  const exists = data.group_members.some(m => m.group_id === group.id && m.user_id === uid);
  if (!exists) {
    data.group_members.push({
      id: `gm_${Date.now()}_${index}`,
      group_id: group.id,
      user_id: uid,
      role: index === 0 ? 'admin' : 'member',
      joined_at: new Date().toISOString()
    });
  }
});

// Clear previous expenses for this group
const oldExpIds = data.expenses.filter(e => e.group_id === group.id).map(e => e.id);
data.expenses = data.expenses.filter(e => e.group_id !== group.id);
data.expense_splits = data.expense_splits.filter(s => !oldExpIds.includes(s.expense_id));
data.settlements = data.settlements.filter(s => s.group_id !== group.id);

// Single Expense 1: Dinner Party (₹800) - Paid by patel nakshi (₹400), diyanshi (₹400)
const exp1 = {
  id: `exp_dinner_${Date.now()}`,
  group_id: group.id,
  paid_by: userPatel.id,
  multiple_payers: [
    { user_id: userPatel.id, name: userPatel.name, amount: 400 },
    { user_id: userDiyanshi.id, name: userDiyanshi.name, amount: 400 }
  ],
  title: 'Dinner Party',
  amount: 800,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Shared Dinner bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

data.expenses.push(exp1);
memberIds.forEach((uid, idx) => {
  data.expense_splits.push({
    id: `sp_${exp1.id}_${idx}`,
    expense_id: exp1.id,
    user_id: uid,
    owed_amount: 200,
    share_percentage: 25,
    share_count: 1
  });
});

fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), 'utf8');
console.log('✅ Single-item Multiple Payers group seeded cleanly!');
