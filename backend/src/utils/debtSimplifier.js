/**
 * Calculate net balances and simplified debt settlement plan for a group.
 * 
 * @param {Array} members - Array of user/member objects
 * @param {Array} expenses - Array of expenses with splits
 * @param {Array} settlements - Array of settlements
 * @returns {Object} { netBalances, simplifiedSettlements, totalGroupSpend }
 */
export function calculateGroupBalances(members, expenses, settlements = []) {
  const netBalances = {};
  const userMap = {};
  let totalGroupSpend = 0;

  members.forEach(m => {
    const uid = m.user_id || m.id;
    netBalances[uid] = 0;
    userMap[uid] = m;
  });

  // 1. Process Expenses
  expenses.forEach(expense => {
    totalGroupSpend += Number(expense.amount || 0);

    // Support multiple payers per single expense item
    if (Array.isArray(expense.multiple_payers) && expense.multiple_payers.length > 0) {
      expense.multiple_payers.forEach(p => {
        const pId = p.user_id || p.id;
        if (netBalances[pId] !== undefined) {
          netBalances[pId] += Number(p.amount || 0);
        } else {
          console.warn(`[DebtSimplifier Warning] Payer ${pId} not found in netBalances keys:`, Object.keys(netBalances));
        }
      });
    } else {
      const paidBy = expense.paid_by;
      if (netBalances[paidBy] !== undefined) {
        netBalances[paidBy] += Number(expense.amount || 0);
      } else {
        console.warn(`[DebtSimplifier Warning] Payer ${paidBy} not found in netBalances keys:`, Object.keys(netBalances));
      }
    }

    if (Array.isArray(expense.splits)) {
      expense.splits.forEach(split => {
        const sId = split.user_id || split.id;
        if (netBalances[sId] !== undefined) {
          netBalances[sId] -= Number(split.owed_amount || 0);
        } else {
          console.warn(`[DebtSimplifier Warning] Split user ${sId} not found in netBalances keys:`, Object.keys(netBalances));
        }
      });
    }
  });

  // 2. Process Direct Settlements (Payments already made)
  settlements.forEach(st => {
    if (netBalances[st.payer_id] !== undefined) {
      netBalances[st.payer_id] += Number(st.amount || 0);
    }
    if (netBalances[st.payee_id] !== undefined) {
      netBalances[st.payee_id] -= Number(st.amount || 0);
    }
  });

  // Round balances to 2 decimal places
  Object.keys(netBalances).forEach(userId => {
    netBalances[userId] = Math.round(netBalances[userId] * 100) / 100;
  });

  // 3. Min Cash Flow Debt Simplification Algorithm
  const debtors = [];  // Array of { id, amount } where amount > 0
  const creditors = []; // Array of { id, amount } where amount > 0

  Object.entries(netBalances).forEach(([userId, balance]) => {
    if (balance < -0.01) {
      debtors.push({ id: userId, amount: Math.abs(balance) });
    } else if (balance > 0.01) {
      creditors.push({ id: userId, amount: balance });
    }
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const simplifiedSettlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];

    const settleAmount = Math.min(debtor.amount, creditor.amount);
    const roundedAmount = Math.round(settleAmount * 100) / 100;

    if (roundedAmount > 0) {
      simplifiedSettlements.push({
        from: debtor.id,
        fromUser: userMap[debtor.id] || { id: debtor.id, name: 'Unknown User' },
        to: creditor.id,
        toUser: userMap[creditor.id] || { id: creditor.id, name: 'Unknown User' },
        amount: roundedAmount
      });
    }

    debtor.amount -= settleAmount;
    creditor.amount -= settleAmount;

    if (debtor.amount < 0.01) i++;
    if (creditor.amount < 0.01) j++;
  }

  const memberBalances = members.map(m => {
    const uid = m.user_id || m.id;
    const balance = netBalances[uid] || 0;
    return {
      user: m,
      netBalance: balance,
      status: balance > 0.01 
        ? 'gets_back' 
        : balance < -0.01 
          ? 'owes' 
          : 'settled'
    };
  });

  return {
    netBalances: memberBalances,
    simplifiedSettlements,
    totalGroupSpend: Math.round(totalGroupSpend * 100) / 100
  };
}
