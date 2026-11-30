'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import {
  TrendingUp,
  DollarSign,
  PackageCheck,
  Boxes,
  AlertTriangle,
  Users,
  Building2,
  Wrench,
  Calendar,
  ArrowUpRight,
  ShoppingCart,
  Plus,
  ArrowRight,
  Package,
  ShoppingBag,
} from 'lucide-react';
import Link from 'next/link';
import { formatPKR, api } from '@/lib/api';
import { ManualSaleModal } from '@/components/sales/ManualSaleModal';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [isOwnerSetup, setIsOwnerSetup] = useState(true);
  const [showManualSale, setShowManualSale] = useState(false);
  const [stats, setStats] = useState({
    todaySales: 0,
    todayGrossProfit: 0,
    todayNetProfit: 0,
    totalProducts: 0,
    totalInventoryQty: 0,
    inventoryValue: 0,
    customerReceivables: 0,
    supplierPayables: 0,
    monthlySales: 0,
    monthlyExpenses: 0,
    totalRepairs: 0,
    pendingRepairs: 0,
  });

  const fetchDashboard = async () => {
    try {
      const [healthRes, statsRes] = await Promise.allSettled([
        api.get('/health'),
        api.get('/dashboard/stats'),
      ]);

      if (healthRes.status === 'fulfilled' && healthRes.value?.data?.isOwnerSetup === false) {
        setIsOwnerSetup(false);
      }

      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* First time setup banner if owner is not yet registered */}
        {!isOwnerSetup && (
          <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/10 rounded-xl backdrop-blur-sm">
                <AlertTriangle className="w-6 h-6 text-yellow-300" />
              </div>
              <div>
                <h3 className="font-bold text-base">Shop Initial Setup Required</h3>
                <p className="text-sm text-blue-100">
                  Register your main shop owner account to configure business details, currency, and start inventory.
                </p>
              </div>
            </div>
            <Link
              href="/setup"
              className="px-5 py-2.5 bg-white text-blue-700 font-bold text-sm rounded-xl hover:bg-blue-50 transition shadow whitespace-nowrap"
            >
              Start Owner Setup &rarr;
            </Link>
          </div>
        )}

        {/* Top Header Row with Date & Quick Action */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Business Dashboard</h2>
            <p className="text-sm text-slate-500 flex items-center gap-2 mt-0.5">
              <Calendar className="w-4 h-4 text-slate-400" />
              Real-time shop performance & interactive analytics (PKR)
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowManualSale(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-sm rounded-xl shadow-sm shadow-emerald-500/25 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>+ Manual Sale</span>
            </button>
            <Link
              href="/pos"
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-sm rounded-xl shadow-sm shadow-blue-500/25 transition"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>New POS Sale</span>
            </Link>
            <Link
              href="/products?add=1"
              className="flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm border border-slate-200 rounded-xl shadow-sm transition"
            >
              <Plus className="w-4 h-4 text-slate-500" />
              <span>Add Product</span>
            </Link>
          </div>
        </div>

        {/* 7 Primary Performance Statistic Cards (All Products first as requested) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {/* Card 1: All Products (Product Catalogue & Stock) */}
          <Link
            href="/products"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-blue-600 transition-colors">
                All Products
              </span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Package className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                {Number(stats.totalProducts || 0).toLocaleString()} Items
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500 font-medium">
                  {Number(stats.totalInventoryQty || 0).toLocaleString()} in stock
                </p>
                <span className="text-xs text-slate-400 group-hover:text-blue-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 2: Today's Total Sales */}
          <Link
            href="/reports/today-sales"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-blue-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-blue-600 transition-colors">
                Today's Sales
              </span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                {formatPKR(stats.todaySales)}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5" /> Cash & credit
                </p>
                <span className="text-xs text-slate-400 group-hover:text-blue-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 3: Today's Net Profit */}
          <Link
            href="/reports/net-profit"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-teal-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-teal-600 transition-colors">
                Today's Net Profit
              </span>
              <div className="p-2 bg-teal-50 text-teal-600 rounded-xl group-hover:bg-teal-600 group-hover:text-white transition-colors">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-teal-600 transition-colors">
                {formatPKR(stats.todayNetProfit)}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500 font-medium">Gross - Expenses</p>
                <span className="text-xs text-slate-400 group-hover:text-teal-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 4: Monthly Sales */}
          <Link
            href="/reports/monthly-sales"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-purple-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-purple-600 transition-colors">
                Monthly Sales
              </span>
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-purple-600 transition-colors">
                {formatPKR(stats.monthlySales)}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500 font-medium">Current month trend</p>
                <span className="text-xs text-slate-400 group-hover:text-purple-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 5: Customer Receivables */}
          <Link
            href="/reports/customer-receivables"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-sky-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-sky-600 transition-colors">
                Customer Receivables
              </span>
              <div className="p-2 bg-sky-50 text-sky-600 rounded-xl group-hover:bg-sky-600 group-hover:text-white transition-colors">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                {formatPKR(stats.customerReceivables)}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500 font-medium">Customer Udhaar</p>
                <span className="text-xs text-slate-400 group-hover:text-sky-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 6: Supplier Payables */}
          <Link
            href="/reports/supplier-payables"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-rose-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-rose-600 transition-colors">
                Supplier Payables
              </span>
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-rose-600 transition-colors">
                {formatPKR(stats.supplierPayables)}
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-rose-600 font-medium">Pending vendor dues</p>
                <span className="text-xs text-slate-400 group-hover:text-rose-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>

          {/* Card 7: Active Repair Tickets */}
          <Link
            href="/reports/active-repairs"
            className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition block relative overflow-hidden"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider group-hover:text-indigo-600 transition-colors">
                Active Repair Tickets
              </span>
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Wrench className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-2xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                {stats.pendingRepairs} Pending
              </div>
              <div className="flex items-center justify-between mt-2">
                <p className="text-xs text-slate-500 font-medium">
                  {stats.totalRepairs} total tickets
                </p>
                <span className="text-xs text-slate-400 group-hover:text-indigo-600 flex items-center gap-0.5 font-medium transition-colors">
                  Details <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </div>

      <ManualSaleModal
        isOpen={showManualSale}
        onClose={() => setShowManualSale(false)}
        onSuccess={fetchDashboard}
      />
    </AppLayout>
  );
}
