import { calculateGroupBalances } from '../utils/debtSimplifier.js';

console.log('--- Testing Multi-Payer Scenario ---');

const members = [
  { id: 'usr_P1', name: 'Person 1' },
  { id: 'usr_P2', name: 'Person 2' },
  { id: 'usr_P3', name: 'Person 3' },
  { id: 'usr_P4', name: 'Person 4' }
];

// Scenario: Person 1 pays ₹500 and Person 2 pays ₹300 (Total ₹800) for 4 members (₹200 each)
const expenses = [
  {
    id: 'exp_1',
    paid_by: 'usr_P1',
    amount: 500,
    splits: [
      { user_id: 'usr_P1', owed_amount: 125 },
      { user_id: 'usr_P2', owed_amount: 125 },
      { user_id: 'usr_P3', owed_amount: 125 },
      { user_id: 'usr_P4', owed_amount: 125 }
    ]
  },
  {
    id: 'exp_2',
    paid_by: 'usr_P2',
    amount: 300,
    splits: [
      { user_id: 'usr_P1', owed_amount: 75 },
      { user_id: 'usr_P2', owed_amount: 75 },
      { user_id: 'usr_P3', owed_amount: 75 },
      { user_id: 'usr_P4', owed_amount: 75 }
    ]
  }
];

const result = calculateGroupBalances(members, expenses, []);

console.log('\n📊 Member Net Shares & Balances:');
result.netBalances.forEach(b => {
  console.log(`  - ${b.user.name}: ${b.netBalance >= 0 ? '+' : ''}₹${b.netBalance} (${b.status})`);
});

console.log('\n💡 Calculated Settlement Transfers:');
result.simplifiedSettlements.forEach(s => {
  console.log(`  👉 ${s.fromUser.name} gives ₹${s.amount} to ${s.toUser.name}`);
});

console.log(`\nTotal Group Spend: ₹${result.totalGroupSpend}`);
