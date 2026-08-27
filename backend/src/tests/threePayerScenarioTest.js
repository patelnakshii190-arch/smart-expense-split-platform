import { calculateGroupBalances } from '../utils/debtSimplifier.js';

console.log('--- Testing 3-Payer Scenario (Person 1: ₹300, Person 2: ₹300, Person 3: ₹200) ---');

const members = [
  { id: 'usr_P1', name: 'Person 1' },
  { id: 'usr_P2', name: 'Person 2' },
  { id: 'usr_P3', name: 'Person 3' },
  { id: 'usr_P4', name: 'Person 4' }
];

// Scenario: 3 Payers for ₹800 Total Bill (Equal share ₹200 each for 4 members)
// Person 1 paid ₹300, Person 2 paid ₹300, Person 3 paid ₹200
const expenses = [
  {
    id: 'exp_p1',
    paid_by: 'usr_P1',
    amount: 300,
    splits: [
      { user_id: 'usr_P1', owed_amount: 75 },
      { user_id: 'usr_P2', owed_amount: 75 },
      { user_id: 'usr_P3', owed_amount: 75 },
      { user_id: 'usr_P4', owed_amount: 75 }
    ]
  },
  {
    id: 'exp_p2',
    paid_by: 'usr_P2',
    amount: 300,
    splits: [
      { user_id: 'usr_P1', owed_amount: 75 },
      { user_id: 'usr_P2', owed_amount: 75 },
      { user_id: 'usr_P3', owed_amount: 75 },
      { user_id: 'usr_P4', owed_amount: 75 }
    ]
  },
  {
    id: 'exp_p3',
    paid_by: 'usr_P3',
    amount: 200,
    splits: [
      { user_id: 'usr_P1', owed_amount: 50 },
      { user_id: 'usr_P2', owed_amount: 50 },
      { user_id: 'usr_P3', owed_amount: 50 },
      { user_id: 'usr_P4', owed_amount: 50 }
    ]
  }
];

const result = calculateGroupBalances(members, expenses, []);

console.log('\n📊 Member Net Shares & Balances:');
result.netBalances.forEach(b => {
  console.log(`  - ${b.user.name}: ${b.netBalance >= 0 ? '+' : ''}₹${b.netBalance} (${b.status})`);
});

console.log('\n💡 Calculated Direct Transfers (Who Gives Whom):');
result.simplifiedSettlements.forEach(s => {
  console.log(`  👉 ${s.fromUser.name} gives ₹${s.amount} to ${s.toUser.name}`);
});

console.log(`\nTotal Group Spend: ₹${result.totalGroupSpend}`);
