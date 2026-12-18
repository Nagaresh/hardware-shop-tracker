import { isSupabaseConfigured, supabase } from '../lib/supabase.js';
import { getTodayDateString } from '../utils/format.js';

const LOCAL_USERS_KEY = 'loha_local_users_v1';
const LOCAL_SESSION_KEY = 'loha_local_session_v1';
const localTxKey = (userId) => `loha_local_tx_v1_${userId}`;

const authListeners = new Set();

function notifyLocalAuth(session) {
  for (const listener of authListeners) {
    listener(session);
  }
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple fallback if WebCrypto is unavailable in non-secure context
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    shopName: user.user_metadata?.shop_name || user.shopName || 'My Hardware Shop',
  };
}

export function getStorageMode() {
  return isSupabaseConfigured ? 'supabase' : 'local';
}

export async function getCurrentUser() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return normalizeUser(data.session?.user ?? null);
  }
  const session = readLocalJson(LOCAL_SESSION_KEY, null);
  return normalizeUser(session?.user ?? null);
}

export function subscribeAuthChanges(callback) {
  if (isSupabaseConfigured) {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      callback(normalizeUser(session?.user ?? null));
    });
    return () => subscription.unsubscribe();
  }
  authListeners.add(callback);
  return () => authListeners.delete(callback);
}

export async function signUpWithEmail({ email, password, shopName }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanShop = (shopName || '').trim() || 'My Hardware Shop';

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { shop_name: cleanShop },
      },
    });
    if (error) throw error;
    return {
      user: normalizeUser(data.user),
      needsEmailVerification: !data.session,
    };
  }

  const users = readLocalJson(LOCAL_USERS_KEY, []);
  if (users.some((u) => u.email === cleanEmail)) {
    throw new Error('An account with this email already exists. Please log in.');
  }

  const salt = generateId();
  const passwordHash = await hashPassword(password, salt);
  const newUser = {
    id: generateId(),
    email: cleanEmail,
    shopName: cleanShop,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  writeLocalJson(LOCAL_USERS_KEY, users);

  const sessionUser = normalizeUser(newUser);
  writeLocalJson(LOCAL_SESSION_KEY, { user: sessionUser });
  notifyLocalAuth(sessionUser);
  return { user: sessionUser, needsEmailVerification: false };
}

export async function signInWithEmail({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw error;
    return normalizeUser(data.user);
  }

  const users = readLocalJson(LOCAL_USERS_KEY, []);
  const found = users.find((u) => u.email === cleanEmail);
  if (!found) {
    throw new Error('Invalid email or password.');
  }
  const passwordHash = await hashPassword(password, found.salt);
  if (passwordHash !== found.passwordHash) {
    throw new Error('Invalid email or password.');
  }

  const sessionUser = normalizeUser(found);
  writeLocalJson(LOCAL_SESSION_KEY, { user: sessionUser });
  notifyLocalAuth(sessionUser);
  return sessionUser;
}

export async function signOutUser() {
  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    return;
  }
  localStorage.removeItem(LOCAL_SESSION_KEY);
  notifyLocalAuth(null);
}

export async function listTransactions({ userId, startDate, endDate }) {
  if (!userId) return [];

  if (isSupabaseConfigured) {
    let query = supabase
      .from('transactions')
      .select('id, user_id, entry_date, type, amount, payment_mode, description, created_at, updated_at')
      .eq('user_id', userId)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (startDate) {
      query = query.gte('entry_date', startDate);
    }
    if (endDate) {
      query = query.lte('entry_date', endDate);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row) => ({
      ...row,
      amount: Number(row.amount),
    }));
  }

  const all = readLocalJson(localTxKey(userId), []);
  return all
    .filter((row) => {
      if (startDate && row.entry_date < startDate) return false;
      if (endDate && row.entry_date > endDate) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.entry_date !== b.entry_date) {
        return a.entry_date < b.entry_date ? 1 : -1;
      }
      return a.created_at < b.created_at ? 1 : -1;
    });
}

function assertNotFutureDate(entryDate, type) {
  const today = getTodayDateString();
  if (entryDate && entryDate > today) {
    throw new Error(
      type === 'income'
        ? 'Cannot record sales (income) for a future date.'
        : 'Cannot record entries for a future date.'
    );
  }
}

export async function createTransaction({
  userId,
  entry_date,
  type,
  amount,
  payment_mode,
  description,
}) {
  assertNotFutureDate(entry_date, type);

  const payload = {
    user_id: userId,
    entry_date,
    type,
    amount: Number(Number(amount).toFixed(2)),
    payment_mode,
    description: (description || '').trim(),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('transactions')
      .insert(payload)
      .select('id, user_id, entry_date, type, amount, payment_mode, description, created_at, updated_at')
      .single();

    if (error) throw error;
    return { ...data, amount: Number(data.amount) };
  }

  const now = new Date().toISOString();
  const created = {
    id: generateId(),
    ...payload,
    created_at: now,
    updated_at: now,
  };
  const all = readLocalJson(localTxKey(userId), []);
  all.unshift(created);
  writeLocalJson(localTxKey(userId), all);
  return created;
}

export async function updateTransaction(
  id,
  { userId, entry_date, type, amount, payment_mode, description }
) {
  assertNotFutureDate(entry_date, type);

  const updates = {
    entry_date,
    type,
    amount: Number(Number(amount).toFixed(2)),
    payment_mode,
    description: (description || '').trim(),
  };

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('transactions')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('id, user_id, entry_date, type, amount, payment_mode, description, created_at, updated_at')
      .single();

    if (error) throw error;
    return { ...data, amount: Number(data.amount) };
  }

  const all = readLocalJson(localTxKey(userId), []);
  const idx = all.findIndex((row) => row.id === id);
  if (idx === -1) {
    throw new Error('Entry not found.');
  }
  const updated = {
    ...all[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  all[idx] = updated;
  writeLocalJson(localTxKey(userId), all);
  return updated;
}

export async function deleteTransaction(id, { userId }) {
  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);
    if (error) throw error;
    return;
  }

  const all = readLocalJson(localTxKey(userId), []);
  writeLocalJson(
    localTxKey(userId),
    all.filter((row) => row.id !== id)
  );
}
