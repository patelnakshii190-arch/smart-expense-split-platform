import { calculateGroupBalances } from '../utils/debtSimplifier.js';

console.log('--- Testing Equal Split Across All Group Members ---');

const members = [
  { id: 'usr_patel', user_id: 'usr_patel', name: 'patel nakshi' },
  { id: 'usr_diyanshi', user_id: 'usr_diyanshi', name: 'diyanshi' },
  { id: 'usr_friend3', user_id: 'usr_friend3', name: 'Friend 3' }
];

// Scenario: Dinner ₹800 paid by patel nakshi, split equally across all 3 members (₹266.67 each)
const expenses = [
  {
    id: 'exp_dinner',
    paid_by: 'usr_patel',
    amount: 800,
    splits: [
      { user_id: 'usr_patel', owed_amount: 266.67 },
      { user_id: 'usr_diyanshi', owed_amount: 266.67 },
      { user_id: 'usr_friend3', owed_amount: 266.66 }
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
