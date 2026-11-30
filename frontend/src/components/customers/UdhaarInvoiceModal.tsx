'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Users,
  DollarSign,
  User,
  Phone,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  Printer,
  Package,
  Layers
} from 'lucide-react';
import { api, formatPKR } from '@/lib/api';

interface UdhaarInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (createdInvoice?: any) => void;
  preselectedCustomer?: { id: string; name: string; phone: string };
}

export const UdhaarInvoiceModal: React.FC<UdhaarInvoiceModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedCustomer,
}) => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);

  // Form Fields
  const [customerMode, setCustomerMode] = useState<'EXISTING' | 'NEW'>('EXISTING');
  const [selectedCustomerId, setSelectedCustomerId] = useState(preselectedCustomer?.id || '');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');

  const [itemMode, setItemMode] = useState<'CUSTOM' | 'STOCK'>('CUSTOM');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [totalAmount, setTotalAmount] = useState<string>('');
  const [paidAmount, setPaidAmount] = useState<string>('0');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdInvoice, setCreatedInvoice] = useState<any | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    setError('');
    setCreatedInvoice(null);

    async function loadData() {
      setLoadingInitial(true);
      try {
        const [custRes, prodRes] = await Promise.all([
          api.get('/customers'),
          api.get('/products'),
        ]);
        setCustomers(custRes.data || []);
        setProducts(prodRes.data || []);

        if (preselectedCustomer) {
          setSelectedCustomerId(preselectedCustomer.id);
          setCustomerMode('EXISTING');
        }
      } catch (err) {
        console.error('Failed to load customers/products for Udhaar modal:', err);
      } finally {
        setLoadingInitial(false);
      }
    }

    loadData();
  }, [isOpen, preselectedCustomer]);

  if (!isOpen) return null;

  const total = Number(totalAmount) || 0;
  const paid = Number(paidAmount) || 0;
  const balanceRemaining = Math.max(0, total - paid);

  const handleProductSelect = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setItemDescription(prod.name);
      setTotalAmount(String(prod.sellingPrice || ''));
      setPaidAmount('0');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (customerMode === 'EXISTING' && !selectedCustomerId) {
      setError('Please select an existing customer or switch to "New Customer".');
      return;
    }

    if (customerMode === 'NEW' && !newCustomerPhone.trim()) {
      setError('Customer phone number is required.');
      return;
    }

    if (itemMode === 'CUSTOM' && !itemDescription.trim()) {
      setError('Please provide an item description or reason for Udhaar.');
      return;
    }

    if (total <= 0) {
      setError('Please enter a valid invoice amount greater than 0.');
      return;
    }

    setSaving(true);

    try {
      const payload: any = {
        quantity: 1,
        sellingPrice: total,
        paymentMethod: 'CREDIT',
        paidAmount: paid,
        saleDate: invoiceDate ? new Date(invoiceDate).toISOString() : new Date().toISOString(),
        notes: notes.trim() || `Customer Udhaar: ${itemDescription.trim()}`,
      };

      if (itemMode === 'STOCK' && selectedProductId) {
        payload.productId = selectedProductId;
      } else {
        payload.customProductName = itemDescription.trim() || 'Credit Purchase (ادھار)';
      }

      if (customerMode === 'EXISTING') {
        payload.customerId = selectedCustomerId;
      } else {
        payload.customerName = newCustomerName.trim() || 'Credit Customer';
        payload.customerPhone = newCustomerPhone.trim();
      }

      const res = await api.post('/sales/manual', payload);
      setCreatedInvoice(res.data);

      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create Udhaar invoice.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500 rounded-xl">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <span>New Udhaar / Credit Invoice</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300">
                  نیا ادھار کھاتہ
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Record credit sale, issue invoice &amp; update customer balance
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* If Invoice Created, show success & printable slip */}
        {createdInvoice ? (
          <div className="p-6 space-y-4 overflow-y-auto">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
              <div className="p-2 bg-emerald-600 text-white rounded-xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-emerald-900 text-sm">
                  Udhaar Invoice Created Successfully!
                </h4>
                <p className="text-xs text-emerald-700">
                  Invoice # <strong className="font-mono text-sm">{createdInvoice.invoiceNumber}</strong> has been added to customer ledger.
                </p>
              </div>
            </div>

            {/* Printable Invoice Slip */}
            <div id="udhaar-invoice-print" className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 font-mono text-xs text-slate-800">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h3 className="font-extrabold text-base uppercase text-slate-900">PRO SHOP</h3>
                <p className="text-[11px] text-slate-500 font-sans">Customer Credit Invoice (ادھار بل)</p>
                <div className="inline-block mt-2 px-3 py-1 bg-amber-500 text-slate-900 rounded-lg font-bold text-sm">
                  {createdInvoice.invoiceNumber}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">CUSTOMER:</span>
                  <span className="font-bold">{createdInvoice.customer?.name}</span>
                  <span className="block">{createdInvoice.customer?.phone}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">INVOICE DATE:</span>
                  <span>{new Date(createdInvoice.createdAt).toLocaleDateString()}</span>
                  <span className="block">{new Date(createdInvoice.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">ITEM / PARTICULARS:</span>
                  <span className="font-sans font-medium text-right max-w-[200px]">
                    {createdInvoice.items?.[0]?.product?.name || itemDescription}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PAYMENT TYPE:</span>
                  <span className="font-bold text-amber-700">CREDIT (ادھار)</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Total Amount:</span>
                  <span className="font-bold">{formatPKR(createdInvoice.netAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Paid / Advance:</span>
                  <span className="text-emerald-700 font-bold">{formatPKR(createdInvoice.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-rose-700 font-extrabold text-sm pt-1 border-t border-slate-200">
                  <span>Outstanding Udhaar:</span>
                  <span>{formatPKR(createdInvoice.balanceAmount)}</span>
                </div>
              </div>

              <p className="text-[10px] text-center text-slate-400 font-sans pt-2">
                This transaction has been added to the customer ledger account.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Invoice Form */
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Customer Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setCustomerMode('EXISTING')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  customerMode === 'EXISTING'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Existing Customer
              </button>
              <button
                type="button"
                onClick={() => setCustomerMode('NEW')}
                className={`py-1.5 text-xs font-bold rounded-lg transition ${
                  customerMode === 'NEW'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                + New Customer
              </button>
            </div>

            {/* Customer Selection or Entry */}
            {customerMode === 'EXISTING' ? (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Select Customer *
                </label>
                {loadingInitial ? (
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-400 flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                    <span>Loading customers...</span>
                  </div>
                ) : (
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  >
                    <option value="">-- Choose Customer ({customers.length} registered) --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) - Current Udhaar: {formatPKR(c.currentBalance)}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="03001234567"
                    value={newCustomerPhone}
                    onChange={(e) => setNewCustomerPhone(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Asad Mehmood"
                    value={newCustomerName}
                    onChange={(e) => setNewCustomerName(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Item / Particulars Mode */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700">
                  Item / Particulars for Udhaar *
                </label>
                <button
                  type="button"
                  onClick={() => setItemMode(itemMode === 'CUSTOM' ? 'STOCK' : 'CUSTOM')}
                  className="text-[11px] text-amber-600 hover:text-amber-700 font-semibold underline"
                >
                  {itemMode === 'CUSTOM' ? 'Select from stock instead' : 'Type custom description'}
                </button>
              </div>

              {itemMode === 'STOCK' ? (
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductSelect(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                >
                  <option value="">-- Choose Product from Stock --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock: {p.currentStock}) - {formatPKR(p.sellingPrice)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  required
                  placeholder="e.g. Samsung A54, Glass &amp; Charger, Old Khata Balance..."
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              )}
            </div>

            {/* Total Amount & Paid Amount */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Total Amount (PKR) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 5000"
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                  <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">PKR</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cash Received / Paid (PKR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0 if full credit"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Balance Udhaar Summary */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between text-xs">
              <span className="font-semibold text-amber-900">Added to Customer Udhaar (ادھار):</span>
              <span className="font-extrabold text-rose-600 text-sm">{formatPKR(balanceRemaining)}</span>
            </div>

            {/* Date & Remarks */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={invoiceDate}
                  onChange={(e) => setInvoiceDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Remarks / Due Date
                </label>
                <input
                  type="text"
                  placeholder="e.g. Promised next Friday"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || total <= 0}
                className="flex-1 py-2.5 px-4 bg-amber-600 hover:bg-amber-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md shadow-amber-500/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Udhaar Invoice...</span>
                  </>
                ) : (
                  <>
                    <FileText className="w-4 h-4" />
                    <span>Create &amp; Save Udhaar Invoice</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
