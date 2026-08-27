import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbFilePath = path.join(__dirname, '..', '..', 'data.json');

console.log('🌱 Seeding Continuous Live Group Data into database...');

const raw = fs.readFileSync(dbFilePath, 'utf8');
const data = JSON.parse(raw);

// Find patel nakshi user
const userPatel = data.users.find(u => u.email === 'patelnakshii190@gmail.com');
if (!userPatel) {
  console.error('patel nakshi user not found!');
  process.exit(1);
}

// 1. Ensure 4 friends exist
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

// 2. Find or Create Group "Goa Vacation & Party"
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

// Ensure group members
const groupMemberUserIds = [userPatel.id, userDiyanshi.id, userRahul.id, userAmit.id];
groupMemberUserIds.forEach((uid, index) => {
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

// Clear previous expenses for this group to insert clean continuous multi-payer expenses
const oldExpIds = data.expenses.filter(e => e.group_id === group.id).map(e => e.id);
data.expenses = data.expenses.filter(e => e.group_id !== group.id);
data.expense_splits = data.expense_splits.filter(s => !oldExpIds.includes(s.expense_id));
data.settlements = data.settlements.filter(s => s.group_id !== group.id);

// 3. Add Continuous Expense 1: Dinner (₹800) - Paid ₹400 by patel nakshi, ₹400 by diyanshi
const exp1_patel = {
  id: `exp_dinner_1_${Date.now()}`,
  group_id: group.id,
  paid_by: userPatel.id,
  title: 'Dinner (patel nakshi\'s part)',
  amount: 400,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Shared Dinner bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

const exp1_diyanshi = {
  id: `exp_dinner_2_${Date.now()}`,
  group_id: group.id,
  paid_by: userDiyanshi.id,
  title: 'Dinner (diyanshi\'s part)',
  amount: 400,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Shared Dinner bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

// Splits for 4 members (₹100 per sub-expense per person = ₹200 total fair share each)
[exp1_patel, exp1_diyanshi].forEach(exp => {
  data.expenses.push(exp);
  groupMemberUserIds.forEach((uid, idx) => {
    data.expense_splits.push({
      id: `sp_${exp.id}_${idx}`,
      expense_id: exp.id,
      user_id: uid,
      owed_amount: 100,
      share_percentage: 25,
      share_count: 1
    });
  });
});

// 4. Add Continuous Expense 2: Party Snacks (₹800) - Paid ₹300 by patel nakshi, ₹300 by diyanshi, ₹200 by rahul
const exp2_patel = {
  id: `exp_party_1_${Date.now()}`,
  group_id: group.id,
  paid_by: userPatel.id,
  title: 'Party Snacks (patel nakshi\'s part)',
  amount: 300,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Party Snacks bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

const exp2_diyanshi = {
  id: `exp_party_2_${Date.now()}`,
  group_id: group.id,
  paid_by: userDiyanshi.id,
  title: 'Party Snacks (diyanshi\'s part)',
  amount: 300,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Party Snacks bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

const exp2_rahul = {
  id: `exp_party_3_${Date.now()}`,
  group_id: group.id,
  paid_by: userRahul.id,
  title: 'Party Snacks (rahul\'s part)',
  amount: 200,
  currency: 'INR',
  category: 'Food & Dining',
  split_type: 'EQUAL',
  notes: 'Party Snacks bill total ₹800',
  date: new Date().toISOString(),
  created_at: new Date().toISOString()
};

data.expenses.push(exp2_patel);
groupMemberUserIds.forEach((uid, idx) => {
  data.expense_splits.push({
    id: `sp_${exp2_patel.id}_${idx}`,
    expense_id: exp2_patel.id,
    user_id: uid,
    owed_amount: 75,
    share_percentage: 25,
    share_count: 1
  });
});

data.expenses.push(exp2_diyanshi);
groupMemberUserIds.forEach((uid, idx) => {
  data.expense_splits.push({
    id: `sp_${exp2_diyanshi.id}_${idx}`,
    expense_id: exp2_diyanshi.id,
    user_id: uid,
    owed_amount: 75,
    share_percentage: 25,
    share_count: 1
  });
});

data.expenses.push(exp2_rahul);
groupMemberUserIds.forEach((uid, idx) => {
  data.expense_splits.push({
    id: `sp_${exp2_rahul.id}_${idx}`,
    expense_id: exp2_rahul.id,
    user_id: uid,
    owed_amount: 50,
    share_percentage: 25,
    share_count: 1
  });
});

// Save to data.json
fs.writeFileSync(dbFilePath, JSON.stringify(data, null, 2), 'utf8');

console.log('✅ Continuous live group "Goa Vacation & Party" seeded successfully into data.json!');
