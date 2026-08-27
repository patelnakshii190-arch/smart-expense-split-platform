import { calculateGroupBalances } from '../utils/debtSimplifier.js';

console.log('--- Testing Debt Simplification Engine ---');

const members = [
  { id: 'user_1', name: 'Alice' },
  { id: 'user_2', name: 'Bob' },
  { id: 'user_3', name: 'Charlie' },
  { id: 'user_4', name: 'David' }
];

// Scenario:
// 1. Alice paid $120 for Dinner (split equally 4 ways = $30 each)
//    Alice: paid 120, owes 30 => net +90
//    Bob: paid 0, owes 30 => net -30
//    Charlie: paid 0, owes 30 => net -30
//    David: paid 0, owes 30 => net -30
const expenses = [
  {
    id: 'exp_1',
    paid_by: 'user_1',
    amount: 120,
    splits: [
      { user_id: 'user_1', owed_amount: 30 },
      { user_id: 'user_2', owed_amount: 30 },
      { user_id: 'user_3', owed_amount: 30 },
      { user_id: 'user_4', owed_amount: 30 }
    ]
  },
  // 2. Bob paid $60 for Taxi (split between Bob and Charlie, $30 each)
  //    Bob: paid 60, owes 30 => net +30
  //    Charlie: owes 30 => net -30
  {
    id: 'exp_2',
    paid_by: 'user_2',
    amount: 60,
    splits: [
      { user_id: 'user_2', owed_amount: 30 },
      { user_id: 'user_3', owed_amount: 30 }
    ]
  }
];

// Net expected:
// Alice: +90
// Bob: -30 (from exp 1) + 30 (from exp 2) = 0
// Charlie: -30 (from exp 1) - 30 (from exp 2) = -60
// David: -30 (from exp 1) = -30
// Total sum = 90 + 0 - 60 - 30 = 0.

// Simplified settlement plan:
// Charlie pays Alice $60
// David pays Alice $30
// Total transactions: 2 instead of 3!

const result = calculateGroupBalances(members, expenses, []);

console.log('Net Balances:', JSON.stringify(result.netBalances, null, 2));
console.log('Simplified Settlements:', JSON.stringify(result.simplifiedSettlements, null, 2));
console.log('Total Spend:', result.totalGroupSpend);

// Assertions
if (result.simplifiedSettlements.length === 2 && result.totalGroupSpend === 180) {
  console.log('✅ TEST PASSED: Debt Simplification Engine works flawlessly!');
} else {
  console.error('❌ TEST FAILED!');
  process.exit(1);
}
