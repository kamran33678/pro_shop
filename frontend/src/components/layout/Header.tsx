'use client';

import React from 'react';
import Link from 'next/link';
import { Menu, ScanBarcode, ShoppingCart, Wrench, Shield, User as UserIcon } from 'lucide-react';
import { isAdmin, UserSession } from '@/lib/auth';

interface HeaderProps {
  onToggleSidebar: () => void;
  shopName?: string;
  user?: UserSession | null;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  shopName = 'PRO SHOP',
  user,
}) => {
  const userIsAdmin = isAdmin(user);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-14 sm:h-16 px-3 sm:px-6 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm w-full">
      {/* Left side: Hamburger Button + Shop Brand */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          onClick={onToggleSidebar}
          className="p-2 -ml-1 text-slate-700 hover:text-slate-900 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition lg:hidden focus:outline-none flex-shrink-0"
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight truncate">
              {shopName}
            </h1>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              PKR
            </span>
          </div>
          <p className="text-[11px] text-slate-400 hidden sm:block truncate">
            Mobile Shop POS & Repair Portal
          </p>
        </div>
      </div>

      {/* Right side: Quick Action Buttons + User Profile (Logout moved to Sidebar) */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
        {/* Scanner Shortcut */}
        <Link
          href="/scanner"
          className="p-2 sm:px-3 sm:py-1.5 text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 active:scale-95 rounded-xl transition flex items-center gap-1.5"
          title="Open Barcode & IMEI Scanner"
        >
          <ScanBarcode className="w-4 h-4 text-blue-600" />
          <span className="text-xs font-semibold hidden md:inline">Scanner</span>
        </Link>

        {/* Repairs Shortcut */}
        <Link
          href="/repairs"
          className="p-2 sm:px-3 sm:py-1.5 text-teal-700 hover:text-teal-800 bg-teal-50 hover:bg-teal-100 active:scale-95 border border-teal-200 rounded-xl transition flex items-center gap-1.5"
          title="Repairs"
        >
          <Wrench className="w-4 h-4 text-teal-600" />
          <span className="text-xs font-semibold hidden md:inline">Repairs</span>
        </Link>

        {/* POS Button */}
        <Link
          href="/pos"
          className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-xl shadow-sm shadow-blue-500/20 transition"
        >
          <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <span>POS</span>
        </Link>

        {/* User Profile Badge (Clicking opens Sidebar menu, no logout here) */}
        {user && (
          <button
            onClick={onToggleSidebar}
            className="flex items-center gap-2 pl-2 border-l border-slate-200 hover:bg-slate-50 p-1.5 rounded-xl transition cursor-pointer text-left focus:outline-none"
            title="View User / Open Sidebar"
          >
            <div className={`w-8 h-8 rounded-full ${userIsAdmin ? 'bg-blue-600' : 'bg-emerald-600'} text-white font-bold flex items-center justify-center text-xs shadow-sm flex-shrink-0`}>
              {user.name ? user.name.substring(0, 2).toUpperCase() : 'PS'}
            </div>
            <div className="hidden sm:flex flex-col items-start">
              <span className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[120px]">
                {user.name}
              </span>
              <span className={`text-[10px] font-semibold uppercase flex items-center gap-0.5 ${
                userIsAdmin ? 'text-blue-600' : 'text-emerald-600'
              }`}>
                {userIsAdmin ? <Shield className="w-2.5 h-2.5" /> : <UserIcon className="w-2.5 h-2.5" />}
                {userIsAdmin ? 'Admin' : 'Staff'}
              </span>
            </div>
          </button>
        )}
      </div>
    </header>
  );
};
