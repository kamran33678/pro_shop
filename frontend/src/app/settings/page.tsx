'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Settings, Store, Save, Shield, CheckCircle2, AlertTriangle, Loader2, Image as ImageIcon } from 'lucide-react';
import { api } from '@/lib/api';

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Form Fields
  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [currency, setCurrency] = useState('PKR');
  const [timezone, setTimezone] = useState('Asia/Karachi');
  const [logoUrl, setLogoUrl] = useState('');
  const [receiptHeader, setReceiptHeader] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV-');
  const [repairTicketPrefix, setRepairTicketPrefix] = useState('REP-');

  // Load existing settings from database on mount
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await api.get('/settings');
        if (res.data) {
          const s = res.data;
          setShopName(s.shopName || '');
          setPhone(s.phone || '');
          setEmail(s.email || '');
          setAddress(s.address || '');
          setCurrency(s.currency || 'PKR');
          setTimezone(s.timezone || 'Asia/Karachi');
          setLogoUrl(s.logoUrl || '');
          setReceiptHeader(s.receiptHeader || '');
          setReceiptFooter(s.receiptFooter || '');
          setInvoicePrefix(s.invoicePrefix || 'INV-');
          setRepairTicketPrefix(s.repairTicketPrefix || 'REP-');

          // Cache in local storage for instant layout rendering
          localStorage.setItem('pro_shop_settings', JSON.stringify(s));
        }
      } catch (err: any) {
        console.error('Failed to load shop settings:', err);
        setErrorMessage('Failed to load current settings from database. Please refresh.');
      } finally {
        setLoading(false);
      }
    }

    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    if (!shopName.trim()) {
      setErrorMessage('Shop Name cannot be empty.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        shopName: shopName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        currency: currency.trim() || 'PKR',
        timezone: timezone.trim() || 'Asia/Karachi',
        logoUrl: logoUrl.trim() || null,
        receiptHeader: receiptHeader.trim(),
        receiptFooter: receiptFooter.trim(),
        invoicePrefix: invoicePrefix.trim() || 'INV-',
        repairTicketPrefix: repairTicketPrefix.trim() || 'REP-',
      };

      const res = await api.patch('/settings', payload);

      if (res.data) {
        setSuccessMessage('Shop settings saved successfully to the database!');
        // Update local cache
        localStorage.setItem('pro_shop_settings', JSON.stringify(res.data));
        // Trigger live app layout update across Header and Sidebar
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('shop-settings-updated'));
        }
      }
    } catch (err: any) {
      console.error('Error saving settings:', err);
      setErrorMessage(
        err.response?.data?.message || 'Failed to save shop settings to database. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Shop Settings & Configuration</h2>
          <p className="text-sm text-slate-500">
            Business identity, thermal receipt headers, and store configuration
          </p>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <span className="font-semibold">{successMessage}</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-800 text-sm animate-in fade-in">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <span className="font-semibold">{errorMessage}</span>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
            <p className="text-xs text-slate-500 mt-2 font-medium">Loading shop settings from database...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {/* Business Information Card */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b pb-2">
                <Store className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Business Identity & Contact</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    Shop / Business Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. PRO SHOP Mobile & Electronics"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Currency Code</label>
                  <input
                    type="text"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    placeholder="PKR"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-700"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Shop Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="info@proshop.pk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Shop Physical Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Shop # 12, Main Mobile Market, Pakistan"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>Shop Logo URL (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Direct web image link (PNG or JPG). If left empty, the standard PRO SHOP mobile badge will be used.
                  </p>
                </div>
              </div>
            </div>

            {/* Invoicing & Receipt Configuration */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b pb-2">
                <Settings className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-sm text-slate-900">Receipt & Numbering Configuration</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Sales Invoice Prefix</label>
                  <input
                    type="text"
                    value={invoicePrefix}
                    onChange={(e) => setInvoicePrefix(e.target.value)}
                    placeholder="INV-"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Repair Ticket Prefix</label>
                  <input
                    type="text"
                    value={repairTicketPrefix}
                    onChange={(e) => setRepairTicketPrefix(e.target.value)}
                    placeholder="REP-"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Thermal Receipt Header Note</label>
                  <input
                    type="text"
                    value={receiptHeader}
                    onChange={(e) => setReceiptHeader(e.target.value)}
                    placeholder="Thank you for choosing PRO SHOP!"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Thermal Receipt Footer Policy</label>
                  <textarea
                    rows={2}
                    value={receiptFooter}
                    onChange={(e) => setReceiptFooter(e.target.value)}
                    placeholder="Warranty claims require original invoice. Mobile devices once sold are non-refundable."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm resize-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-between border-t border-slate-100">
                <p className="text-[11px] text-slate-400">
                  Changes will be saved permanently to your live database.
                </p>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>{saving ? 'Saving Changes...' : 'Save Business Settings'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </AppLayout>
  );
}
