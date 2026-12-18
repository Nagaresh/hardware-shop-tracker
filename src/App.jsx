import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  createTransaction,
  deleteTransaction,
  getCurrentUser,
  listTransactions,
  signOutUser,
  subscribeAuthChanges,
  updateTransaction,
} from './services/ledgerService';
import { getTodayDateString } from './utils/format';
import AuthScreen from './components/AuthScreen';
import Header from './components/Header';
import DashboardView from './components/DashboardView';
import HistoryView from './components/HistoryView';
import EntryFormModal from './components/EntryFormModal';

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'history'
  const [selectedDate, setSelectedDate] = useState(getTodayDateString);
  const [entries, setEntries] = useState([]);
  const [entriesLoading, setEntriesLoading] = useState(false);
  const [dataError, setDataError] = useState('');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState('income');
  const [editingEntry, setEditingEntry] = useState(null);

  useEffect(() => {
    let mounted = true;
    getCurrentUser()
      .then((currentUser) => {
        if (mounted) setUser(currentUser);
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const unsubscribe = subscribeAuthChanges((nextUser) => {
      setUser(nextUser);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const loadEntries = useCallback(async () => {
    if (!user?.id) {
      setEntries([]);
      return;
    }
    setEntriesLoading(true);
    setDataError('');
    try {
      const rows = await listTransactions({ userId: user.id });
      setEntries(rows);
    } catch (err) {
      setDataError(
        err?.message ||
          'Unable to load transactions. Ensure the Supabase schema SQL has been applied.'
      );
    } finally {
      setEntriesLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const dashboardEntries = useMemo(
    () => entries.filter((item) => item.entry_date === selectedDate),
    [entries, selectedDate]
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await signOutUser();
      setEntries([]);
    } finally {
      setLoggingOut(false);
    }
  }

  function handleSelectDate(nextDate) {
    if (!nextDate) return;
    const today = getTodayDateString();
    setSelectedDate(nextDate > today ? today : nextDate);
  }

  function handleOpenAddModal(type) {
    setEditingEntry(null);
    setModalInitialType(type);
    setModalOpen(true);
  }

  function handleOpenEditModal(entry) {
    setEditingEntry(entry);
    setModalInitialType(entry.type);
    setModalOpen(true);
  }

  async function handleSaveEntry(payload) {
    if (!user?.id) return;
    if (payload.id) {
      const updated = await updateTransaction(payload.id, {
        userId: user.id,
        entry_date: payload.entry_date,
        type: payload.type,
        amount: payload.amount,
        payment_mode: payload.payment_mode,
        description: payload.description,
      });
      setEntries((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
    } else {
      const created = await createTransaction({
        userId: user.id,
        entry_date: payload.entry_date,
        type: payload.type,
        amount: payload.amount,
        payment_mode: payload.payment_mode,
        description: payload.description,
      });
      setEntries((prev) => [created, ...prev]);
    }
  }

  async function handleDeleteEntry(entry) {
    if (!user?.id) return;
    await deleteTransaction(entry.id, { userId: user.id });
    setEntries((prev) => prev.filter((row) => row.id !== entry.id));
  }

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white font-semibold">
        Loading Ledger...
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <Header
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
        loggingOut={loggingOut}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6">
        {dataError && (
          <div className="mb-5 flex items-start gap-2.5 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold">Database Error</p>
              <p>{dataError}</p>
            </div>
            <button
              type="button"
              onClick={loadEntries}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === 'dashboard' ? (
          <DashboardView
            user={user}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            entries={dashboardEntries}
            loading={entriesLoading}
            onOpenAddModal={handleOpenAddModal}
            onEditEntry={handleOpenEditModal}
            onDeleteEntry={handleDeleteEntry}
          />
        ) : (
          <HistoryView
            user={user}
            allEntries={entries}
            loading={entriesLoading}
            onEditEntry={handleOpenEditModal}
            onDeleteEntry={handleDeleteEntry}
          />
        )}
      </main>

      <EntryFormModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        defaultDate={selectedDate}
        editingEntry={editingEntry}
        onClose={() => {
          setModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
      />
    </div>
  );
}
