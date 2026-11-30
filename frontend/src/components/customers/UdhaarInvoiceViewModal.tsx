'use client';

import React from 'react';
import { X, Printer, FileText, User, Phone, CheckCircle2 } from 'lucide-react';
import { formatPKR } from '@/lib/api';

interface UdhaarInvoiceViewModalProps {
  invoice: any | null;
  onClose: () => void;
}

export const UdhaarInvoiceViewModal: React.FC<UdhaarInvoiceViewModalProps> = ({
  invoice,
  onClose,
}) => {
  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const customerName = invoice.customer?.name || 'Customer';
  const customerPhone = invoice.customer?.phone || 'No phone';
  const itemName =
    invoice.items?.[0]?.product?.name ||
    invoice.notes?.replace('Customer Udhaar: ', '') ||
    'Credit Purchase (ادھار)';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm sm:text-base">Customer Credit (Udhaar) Invoice</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Invoice Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div id="udhaar-invoice-print-area" className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 font-mono text-xs text-slate-800">
            {/* Shop Header */}
            <div className="text-center border-b border-dashed border-slate-300 pb-3">
              <h2 className="font-extrabold text-lg uppercase text-slate-900">PRO SHOP</h2>
              <p className="text-[11px] text-slate-500 font-sans">Customer Credit Invoice (ادھار بل)</p>
              <div className="inline-block mt-2 px-3 py-1 bg-amber-500 text-slate-900 rounded-lg font-bold text-sm">
                INVOICE # {invoice.invoiceNumber}
              </div>
            </div>

            {/* Customer & Date */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px]">CUSTOMER:</span>
                <span className="font-bold text-slate-900">{customerName}</span>
                <span className="block text-slate-600">{customerPhone}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 block text-[10px]">DATE:</span>
                <span>{new Date(invoice.createdAt).toLocaleDateString()}</span>
                <span className="block text-slate-500">{new Date(invoice.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>

            {/* Item Particulars */}
            <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">PARTICULARS:</span>
                <span className="font-bold text-slate-900 font-sans text-right max-w-[220px]">
                  {itemName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">PAYMENT STATUS:</span>
                <span className="font-bold text-amber-700">CREDIT (ادھار کھاتہ)</span>
              </div>
              {invoice.notes && (
                <div className="flex justify-between pt-1">
                  <span className="text-slate-500">REMARKS:</span>
                  <span className="font-sans text-slate-600 text-right">{invoice.notes}</span>
                </div>
              )}
            </div>

            {/* Financial Details */}
            <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
              <div className="flex justify-between font-bold">
                <span>Total Bill Amount:</span>
                <span className="text-slate-900">{formatPKR(invoice.netAmount || invoice.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Paid / Advance:</span>
                <span className="font-bold">{formatPKR(invoice.paidAmount || 0)}</span>
              </div>
              <div className="flex justify-between text-rose-700 font-extrabold text-sm pt-1 border-t border-slate-300">
                <span>Remaining Udhaar:</span>
                <span>{formatPKR(invoice.balanceAmount)}</span>
              </div>
            </div>

            <p className="text-[10px] text-center text-slate-400 font-sans pt-2">
              Customer copy for Khata records. Thank you for your business!
            </p>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 py-2.5 px-4 bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Invoice Slip</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
