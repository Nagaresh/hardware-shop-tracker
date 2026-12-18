import React from 'react';
import { History, LayoutDashboard, LogOut, Wrench } from 'lucide-react';
import { getStorageMode } from '../services/ledgerService';

export default function Header({ user, activeTab, onTabChange, onLogout, loggingOut }) {
  const storageMode = getStorageMode();

  return (
    <header className="sticky top-0 z-30 bg-slate-900 text-white shadow-md">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-3">
          {/* Brand & shop name */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-sm">
              <Wrench className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base sm:text-lg font-bold tracking-tight">
                  {user?.shopName || 'My Hardware Shop'}
                </h1>
                <span
                  className={`hidden sm:inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    storageMode === 'supabase'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {storageMode === 'supabase' ? 'Supabase Sync' : 'Local Mode'}
                </span>
              </div>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => onTabChange('dashboard')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <History className="h-4 w-4" />
              History
            </button>
          </nav>

          {/* Logout */}
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-2 text-sm font-semibold text-slate-100 transition cursor-pointer disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 text-rose-400" />
            <span>{loggingOut ? 'Exiting...' : 'Logout'}</span>
          </button>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="grid grid-cols-2 gap-2 pb-3 md:hidden">
          <button
            type="button"
            onClick={() => onTabChange('dashboard')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            Today&apos;s Dashboard
          </button>
          <button
            type="button"
            onClick={() => onTabChange('history')}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition cursor-pointer ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <History className="h-4 w-4" />
            History &amp; Reports
          </button>
        </div>
      </div>
    </header>
  );
}
