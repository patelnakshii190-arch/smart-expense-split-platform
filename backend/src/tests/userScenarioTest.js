import { calculateGroupBalances } from '../utils/debtSimplifier.js';

console.log('--- Testing User Scenario: Friends A, B, C, D ---');

const members = [
  { id: 'usr_A', name: 'A' },
  { id: 'usr_B', name: 'B' },
  { id: 'usr_C', name: 'C' },
  { id: 'usr_D', name: 'D' }
];

// Expense 1: A pays ₹1,000 for Dinner (equal split 4 ways = ₹250 each)
// Expense 2: B pays ₹500 for Tickets (equal split 4 ways = ₹125 each)
// Expense 3: C pays ₹300 for Snacks (equal split 4 ways = ₹75 each)

const expenses = [
  {
    id: 'exp_1',
    paid_by: 'usr_A',
    amount: 1000,
    splits: [
      { user_id: 'usr_A', owed_amount: 250 },
      { user_id: 'usr_B', owed_amount: 250 },
      { user_id: 'usr_C', owed_amount: 250 },
      { user_id: 'usr_D', owed_amount: 250 }
    ]
  },
  {
    id: 'exp_2',
    paid_by: 'usr_B',
    amount: 500,
    splits: [
      { user_id: 'usr_A', owed_amount: 125 },
      { user_id: 'usr_B', owed_amount: 125 },
      { user_id: 'usr_C', owed_amount: 125 },
      { user_id: 'usr_D', owed_amount: 125 }
    ]
  },
  {
    id: 'exp_3',
    paid_by: 'usr_C',
    amount: 300,
    splits: [
      { user_id: 'usr_A', owed_amount: 75 },
      { user_id: 'usr_B', owed_amount: 75 },
      { user_id: 'usr_C', owed_amount: 75 },
      { user_id: 'usr_D', owed_amount: 75 }
    ]
  }
];

const result = calculateGroupBalances(members, expenses, []);

console.log('\n📊 Member Net Balances:');
result.netBalances.forEach(b => {
  console.log(`  - Member ${b.user.name}: ${b.netBalance >= 0 ? '+' : ''}₹${b.netBalance} (${b.status})`);
});

console.log('\n💡 Simplified Settlement Plan:');
result.simplifiedSettlements.forEach(s => {
  console.log(`  👉 ${s.fromUser.name} → ${s.toUser.name} ₹${s.amount}`);
});

console.log(`\nTotal Group Spend: ₹${result.totalGroupSpend}`);
