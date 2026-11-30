'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  ShoppingBag,
  DollarSign,
  User,
  Calendar,
  CreditCard,
  Banknote,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  Layers,
  Phone,
  FileText,
  Search
} from 'lucide-react';
import { api, formatPKR } from '@/lib/api';

interface ManualSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  defaultDate?: string;
}

export const ManualSaleModal: React.FC<ManualSaleModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultDate,
}) => {
  const [mode, setMode] = useState<'INVENTORY' | 'CUSTOM'>('INVENTORY');
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(false);
  const [productSearch, setProductSearch] = useState('');

  // Form Fields
  const [selectedProductId, setSelectedProductId] = useState('');
  const [customProductName, setCustomProductName] = useState('');
  const [sellingPrice, setSellingPrice] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');
  const [purchaseCost, setPurchaseCost] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'JAZZCASH' | 'EASYPAISA' | 'BANK_TRANSFER' | 'CREDIT'>('CASH');
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [saleDate, setSaleDate] = useState(
    defaultDate || new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Load products and customers for selection
  useEffect(() => {
    if (!isOpen) return;

    setError('');
    setSuccessMsg('');

    async function loadData() {
      setLoadingInitial(true);
      try {
        const [prodRes, custRes] = await Promise.all([
          api.get('/products'),
          api.get('/customers'),
        ]);
        setProducts(prodRes.data || []);
        setCustomers(custRes.data || []);
      } catch (err) {
        console.error('Failed to load products/customers for manual sale:', err);
      } finally {
        setLoadingInitial(false);
      }
    }

    loadData();
  }, [isOpen]);

  // When a product is selected from inventory
  const handleProductSelect = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setSellingPrice(String(prod.sellingPrice || ''));
      setPurchaseCost(String(prod.purchaseCost || ''));
      const qty = Number(quantity) || 1;
      const total = (Number(prod.sellingPrice) || 0) * qty;
      setPaidAmount(String(total));
    }
  };

  // Recalculate total & paid amount when price or quantity changes
  const handlePriceChange = (val: string) => {
    setSellingPrice(val);
    const qty = Number(quantity) || 1;
    const total = (Number(val) || 0) * qty;
    if (paymentMethod !== 'CREDIT') {
      setPaidAmount(String(total));
    }
  };

  const handleQuantityChange = (val: string) => {
    setQuantity(val);
    const price = Number(sellingPrice) || 0;
    const total = price * (Number(val) || 1);
    if (paymentMethod !== 'CREDIT') {
      setPaidAmount(String(total));
    }
  };

  const currentTotal = (Number(sellingPrice) || 0) * (Number(quantity) || 1);
  const actualPaid = paidAmount !== '' ? Number(paidAmount) : currentTotal;
  const balanceRemaining = Math.max(0, currentTotal - actualPaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'INVENTORY' && !selectedProductId) {
      setError('Please select a product from the list or switch to "Custom Item".');
      return;
    }

    if (mode === 'CUSTOM' && !customProductName.trim()) {
      setError('Please enter a product or item name.');
      return;
    }

    const priceNum = Number(sellingPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid selling price greater than 0.');
      return;
    }

    const qtyNum = Number(quantity);
    if (isNaN(qtyNum) || qtyNum < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    setSubmitting(true);

    try {
      const payload: any = {
        quantity: qtyNum,
        sellingPrice: priceNum,
        paymentMethod,
        paidAmount: actualPaid,
        notes: notes.trim() || undefined,
        saleDate: saleDate ? new Date(saleDate).toISOString() : new Date().toISOString(),
      };

      if (mode === 'INVENTORY') {
        payload.productId = selectedProductId;
        if (purchaseCost) {
          payload.purchaseCost = Number(purchaseCost);
        }
      } else {
        payload.customProductName = customProductName.trim();
        if (purchaseCost) {
          payload.purchaseCost = Number(purchaseCost);
        }
      }

      if (customerId) {
        payload.customerId = customerId;
      } else if (customerPhone.trim()) {
        payload.customerPhone = customerPhone.trim();
        payload.customerName = customerName.trim() || undefined;
      }

      await api.post('/sales/manual', payload);

      setSuccessMsg('Manual sale successfully recorded and added to sales analytics!');
      
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 900);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save manual sale.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-600 rounded-xl">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <span>Record Manual Sale</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                  دستی سیل کا اندراج
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Add sale directly without scanner &mdash; stock & analytics update live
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

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Mode Switcher: Inventory Product vs Custom Item */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('INVENTORY')}
              className={`py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                mode === 'INVENTORY'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>Existing Product</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('CUSTOM')}
              className={`py-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 ${
                mode === 'CUSTOM'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Custom / Unlisted Item</span>
            </button>
          </div>

          {/* Product Selection / Entry */}
          {mode === 'INVENTORY' ? (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Select Product from Stock *
              </label>

              {/* Quick Filter Box for Products */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter by brand (Samsung, Tecno, itel...), model, name..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => setProductSearch('')}
                    className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {loadingInitial ? (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-400 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span>Loading inventory items...</span>
                </div>
              ) : (
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductSelect(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                >
                  <option value="">
                    -- Choose Product (
                    {
                      products.filter((p) => {
                        if (!productSearch.trim()) return true;
                        const words = productSearch.toLowerCase().trim().split(/\s+/).filter(Boolean);
                        return words.every((w) =>
                          (p.name || '').toLowerCase().includes(w) ||
                          (p.brand || '').toLowerCase().includes(w) ||
                          (p.model || '').toLowerCase().includes(w) ||
                          (p.barcode || '').toLowerCase().includes(w)
                        );
                      }).length
                    }{' '}
                    matching) --
                  </option>
                  {products
                    .filter((p) => {
                      if (!productSearch.trim()) return true;
                      const words = productSearch.toLowerCase().trim().split(/\s+/).filter(Boolean);
                      return words.every((w) =>
                        (p.name || '').toLowerCase().includes(w) ||
                        (p.brand || '').toLowerCase().includes(w) ||
                        (p.model || '').toLowerCase().includes(w) ||
                        (p.barcode || '').toLowerCase().includes(w)
                      );
                    })
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.brand ? `[${p.brand}] ` : ''}{p.name} {p.model ? `(${p.model})` : ''} - Stock: {p.currentStock <= 0 ? '0 (Out of stock)' : p.currentStock} - {formatPKR(p.sellingPrice)}
                      </option>
                    ))}
                </select>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Custom Product / Item Name *
              </label>
              <input
                type="text"
                value={customProductName}
                onChange={(e) => setCustomProductName(e.target.value)}
                placeholder="e.g. 9D Glass Protector, Fast Charger 25W, Used Phone..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          )}

          {/* Pricing & Quantity Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Selling Price (PKR) *
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={sellingPrice}
                  onChange={(e) => handlePriceChange(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">PKR</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => handleQuantityChange(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          {/* Purchase Cost (Optional) & Sale Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 mb-1">
                Purchase Cost (Optional)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={purchaseCost}
                onChange={(e) => setPurchaseCost(e.target.value)}
                placeholder="For profit calculation"
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Sale Date
              </label>
              <input
                type="date"
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Payment Method & Paid Amount */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e: any) => {
                  const m = e.target.value;
                  setPaymentMethod(m);
                  if (m === 'CREDIT') {
                    setPaidAmount('0');
                  } else {
                    setPaidAmount(String(currentTotal));
                  }
                }}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="CASH">Cash (نقد)</option>
                <option value="JAZZCASH">JazzCash</option>
                <option value="EASYPAISA">EasyPaisa</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CREDIT">Credit (ادھار)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Paid Amount (PKR)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Balance Remaining / Udhaar Alert */}
          {balanceRemaining > 0 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center justify-between">
              <span className="font-semibold">Remaining Udhaar (ادھار):</span>
              <span className="font-extrabold text-rose-600">{formatPKR(balanceRemaining)}</span>
            </div>
          )}

          {/* Customer Assignment (Optional) */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Customer Info (Optional / Walking Customer)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
              />
              <input
                type="text"
                placeholder="Phone (03001234567)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">
              Invoice Note / Remarks
            </label>
            <input
              type="text"
              placeholder="e.g. Sold without warranty, screen replaced..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700"
            />
          </div>

          {/* Total Summary Box */}
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-xs text-blue-700 font-semibold block">Total Invoice Amount</span>
              <span className="text-lg font-extrabold text-blue-900">{formatPKR(currentTotal)}</span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 block">Status</span>
              <span className="text-xs font-bold text-emerald-600">
                {balanceRemaining > 0 ? 'Partial / Credit' : 'Paid in Full'}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || currentTotal <= 0}
              className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Sale...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Record &amp; Complete Sale</span>
                </>
              )}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
