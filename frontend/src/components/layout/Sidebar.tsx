'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Boxes,
  Package,
  FolderTree,
  ArrowLeftRight,
  ScanBarcode,
  ShoppingCart,
  Truck,
  Users,
  Building2,
  Wrench,
  Landmark,
  Receipt,
  UserCheck,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Smartphone,
  ChevronRight,
  ChevronDown,
  Shield,
  User as UserIcon,
  X,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { api } from '@/lib/api';
import { clearAuthSession, isAdmin, hasPermission, UserSession } from '@/lib/auth';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user?: UserSession | null;
  shopName?: string;
  logoUrl?: string;
}

interface NavItem {
  label: string;
  href: string;
  icon: any;
  permission?: string;
  adminOnly?: boolean;
}

// 1. Core Essential Items (Always directly visible - primary 5 options)
const primaryNavItems: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Sales / POS', href: '/pos', icon: ShoppingCart, permission: 'pos' },
  { label: 'Barcode & Scanner', href: '/scanner', icon: ScanBarcode, permission: 'scanner' },
  { label: 'Products & Stock', href: '/products', icon: Package, permission: 'products' },
  { label: 'Repairing Hub', href: '/repairs', icon: Wrench, permission: 'repairs' },
];

// 2. Secondary Management Tools (Collapsible under 'More Tools')
const secondaryNavItems: NavItem[] = [
  // Relocated Analytics & Reports from Main Dashboard
  { label: 'Gross Profit', href: '/reports/gross-profit', icon: DollarSign, permission: 'reports' },
  { label: 'Inventory Valuation', href: '/reports/inventory-valuation', icon: Boxes, permission: 'inventory' },
  { label: 'Sales Report', href: '/reports/today-sales', icon: TrendingUp, permission: 'reports' },
  { label: 'Active Repairs Report', href: '/reports/active-repairs', icon: Wrench, permission: 'repairs' },

  // Existing Management Tools
  { label: 'Customers & Udhaar', href: '/customers', icon: Users, permission: 'customers' },
  { label: 'Suppliers & Payables', href: '/suppliers', icon: Building2, permission: 'suppliers' },
  { label: 'Purchases', href: '/purchases', icon: Truck, permission: 'purchases' },
  { label: 'Shop Expenses', href: '/expenses', icon: Receipt, permission: 'expenses' },
  { label: 'Accounts & Ledger', href: '/accounts', icon: Landmark, permission: 'accounts' },
  { label: 'Reports & Analytics', href: '/reports', icon: BarChart3, permission: 'reports' },
  { label: 'Employees & Roles', href: '/employees', icon: UserCheck, adminOnly: true },
  { label: 'Shop Settings', href: '/settings', icon: Settings, adminOnly: true },
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onClose,
  user,
  shopName = 'PRO SHOP',
  logoUrl,
}) => {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore network failure on logout
    } finally {
      clearAuthSession();
      router.replace('/login');
    }
  };

  const userIsAdmin = isAdmin(user);

  // Filter primary items by role and permissions
  const visiblePrimary = primaryNavItems.filter((item) => {
    if (userIsAdmin) return true;
    if (item.adminOnly) return false;
    if (!item.permission) return true;
    return hasPermission(user, item.permission);
  });

  // Filter secondary items by role and permissions
  const visibleSecondary = secondaryNavItems.filter((item) => {
    if (userIsAdmin) return true;
    if (item.adminOnly) return false;
    if (!item.permission) return true;
    return hasPermission(user, item.permission);
  });

  // Keep 'More' open if currently on a secondary page
  const isCurrentInSecondary = visibleSecondary.some(
    (item) => pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href))
  );

  const [showMore, setShowMore] = useState(isCurrentInSecondary);

  useEffect(() => {
    if (isCurrentInSecondary) {
      setShowMore(true);
    }
  }, [pathname, isCurrentInSecondary]);

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/70 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col w-[82vw] max-w-xs sm:w-72 bg-slate-900 text-slate-100 transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } border-r border-slate-800 shadow-2xl`}
      >
        {/* Brand header */}
        <div className="flex items-center justify-between h-14 sm:h-16 px-4 sm:px-6 bg-slate-950 border-b border-slate-800 flex-shrink-0">
          <Link href="/" onClick={onClose} className="flex items-center gap-2.5 min-w-0">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={shopName}
                className="w-9 h-9 rounded-xl object-contain bg-white/10 border border-slate-700 p-0.5 flex-shrink-0"
              />
            ) : (
              <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-400 text-white font-bold shadow-lg shadow-blue-500/20 flex-shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-base font-bold tracking-tight text-white flex items-center gap-1.5 truncate">
                <span className="truncate">{shopName}</span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 flex-shrink-0">
                  Cloud
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium truncate">Mobile Management</p>
            </div>
          </Link>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 lg:hidden focus:outline-none"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card with Quick Logout */}
        <div className="px-3.5 py-2.5 mx-3 my-2 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-full ${userIsAdmin ? 'bg-blue-600' : 'bg-emerald-600'} text-white font-bold flex items-center justify-center text-xs shadow flex-shrink-0`}>
              {user?.name ? user.name.substring(0, 2).toUpperCase() : 'PS'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{user?.name || 'Authorized User'}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                    userIsAdmin
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {userIsAdmin ? (
                    <>
                      <Shield className="w-2.5 h-2.5 text-blue-400" />
                      <span>Admin</span>
                    </>
                  ) : (
                    <>
                      <UserIcon className="w-2.5 h-2.5 text-emerald-400" />
                      <span>Staff</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 px-3 py-2 space-y-1 overflow-y-auto overscroll-contain">
          {/* Main Essential Options (Only 4-5 core items) */}
          <div className="space-y-1">
            {visiblePrimary.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80 active:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 flex-shrink-0 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-4 h-4 text-blue-200 flex-shrink-0" />}
                </Link>
              );
            })}
          </div>

          {/* Secondary Management Tools (Collapsible) */}
          {visibleSecondary.length > 0 && (
            <div className="pt-2 border-t border-slate-800/80 mt-2">
              <button
                type="button"
                onClick={() => setShowMore(!showMore)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-semibold text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <span>More Tools</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 border border-slate-700/80">
                    {visibleSecondary.length}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    showMore ? 'rotate-180 text-blue-400' : 'text-slate-400'
                  }`}
                />
              </button>

              {showMore && (
                <div className="mt-1 space-y-0.5 pl-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  {visibleSecondary.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onClose}
                        className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                          isActive
                            ? 'bg-blue-600/90 text-white font-semibold'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-3.5 h-3.5 flex-shrink-0 transition-colors ${
                              isActive ? 'text-white' : 'text-slate-500 group-hover:text-blue-400'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-blue-200 flex-shrink-0" />}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
