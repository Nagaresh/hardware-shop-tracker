import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal localStorage + import.meta.env shim for testing local fallback mode in Node
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};

const {
  createTransaction,
  deleteTransaction,
  getCurrentUser,
  getStorageMode,
  listTransactions,
  signInWithEmail,
  signOutUser,
  signUpWithEmail,
  updateTransaction,
} = await import('../src/services/ledgerService.js');
const { getTodayDateString, shiftDateString } = await import(
  '../src/utils/format.js'
);

test('ledgerService local fallback enforces per-user isolation and full CRUD', async () => {
  localStorage.clear();
  assert.equal(getStorageMode(), 'local');

  // Sign up user 1
  const { user: owner1 } = await signUpWithEmail({
    email: 'owner1@shop.in',
    password: 'secret123',
    shopName: 'Shree Ganesh Hardware',
  });
  assert.equal(owner1.email, 'owner1@shop.in');
  assert.equal(owner1.shopName, 'Shree Ganesh Hardware');

  const current = await getCurrentUser();
  assert.equal(current.id, owner1.id);

  // Duplicate sign up fails
  await assert.rejects(
    () => signUpWithEmail({ email: 'owner1@shop.in', password: 'secret123' }),
    /already exists/
  );

  // Create sale & expense
  const sale = await createTransaction({
    userId: owner1.id,
    entry_date: '2026-12-18',
    type: 'income',
    amount: 2500,
    payment_mode: 'UPI',
    description: 'Cement & pipes',
  });
  const expense = await createTransaction({
    userId: owner1.id,
    entry_date: '2026-12-18',
    type: 'expense',
    amount: 600,
    payment_mode: 'Cash',
    description: 'Transport',
  });

  let rows = await listTransactions({ userId: owner1.id });
  assert.equal(rows.length, 2);

  // Update expense amount
  const updated = await updateTransaction(expense.id, {
    userId: owner1.id,
    entry_date: '2026-12-18',
    type: 'expense',
    amount: 700,
    payment_mode: 'Cash',
    description: 'Transport & loading',
  });
  assert.equal(updated.amount, 700);
  assert.equal(updated.description, 'Transport & loading');

  // Sign out and verify user 2 cannot see owner 1's entries
  await signOutUser();
  assert.equal(await getCurrentUser(), null);

  const { user: owner2 } = await signUpWithEmail({
    email: 'owner2@shop.in',
    password: 'secret123',
    shopName: 'Metro Tools',
  });
  assert.equal((await listTransactions({ userId: owner2.id })).length, 0);

  // Wrong password rejected
  await signOutUser();
  await assert.rejects(
    () => signInWithEmail({ email: 'owner1@shop.in', password: 'wrongpass' }),
    /Invalid email or password/
  );

  // Sign back in as owner 1 and delete sale
  const signedIn = await signInWithEmail({
    email: 'owner1@shop.in',
    password: 'secret123',
  });
  assert.equal(signedIn.id, owner1.id);

  await deleteTransaction(sale.id, { userId: owner1.id });
  rows = await listTransactions({ userId: owner1.id });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].amount, 700);
});

test('ledgerService rejects future-dated income and expense entries', async () => {
  localStorage.clear();
  const { user } = await signUpWithEmail({
    email: 'futurecheck@shop.in',
    password: 'secret123',
  });
  const tomorrow = shiftDateString(getTodayDateString(), 1);

  await assert.rejects(
    () =>
      createTransaction({
        userId: user.id,
        entry_date: tomorrow,
        type: 'income',
        amount: 500,
        payment_mode: 'Cash',
        description: 'Future sale',
      }),
    /future date/i
  );

  const valid = await createTransaction({
    userId: user.id,
    entry_date: getTodayDateString(),
    type: 'income',
    amount: 500,
    payment_mode: 'Cash',
    description: 'Today sale',
  });

  await assert.rejects(
    () =>
      updateTransaction(valid.id, {
        userId: user.id,
        entry_date: tomorrow,
        type: 'income',
        amount: 500,
        payment_mode: 'Cash',
        description: 'Moved to tomorrow',
      }),
    /future date/i
  );
});
