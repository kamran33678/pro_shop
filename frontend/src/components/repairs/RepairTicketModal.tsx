'use client';

import React, { useState } from 'react';
import {
  X,
  Wrench,
  Smartphone,
  User,
  Phone,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Receipt,
  Printer
} from 'lucide-react';
import { api, formatPKR } from '@/lib/api';

interface RepairTicketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (createdTicket?: any) => void;
}

export const RepairTicketModal: React.FC<RepairTicketModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [formData, setFormData] = useState({
    customerName: '',
    customerPhone: '',
    deviceBrand: '',
    deviceModel: '',
    imeiOrSerial: '',
    reportedProblem: '',
    deviceCondition: 'Normal Wear / Scratched',
    accessoriesReceived: 'Device Only',
    estimatedCost: '',
    labourCharge: '500',
    paidAmount: '0',
    notes: '',
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdTicket, setCreatedTicket] = useState<any | null>(null);

  if (!isOpen) return null;

  const totalCost = Number(formData.estimatedCost) || Number(formData.labourCharge) || 0;
  const advancePaid = Number(formData.paidAmount) || 0;
  const balanceRemaining = Math.max(0, totalCost - advancePaid);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.customerPhone.trim()) {
      setError('Customer phone number is required.');
      return;
    }

    if (!formData.deviceBrand.trim() || !formData.deviceModel.trim()) {
      setError('Device brand and model are required.');
      return;
    }

    if (!formData.reportedProblem.trim()) {
      setError('Please describe the reported fault / problem.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        customerName: formData.customerName.trim() || 'Walk-in Customer',
        customerPhone: formData.customerPhone.trim(),
        deviceBrand: formData.deviceBrand.trim(),
        deviceModel: formData.deviceModel.trim(),
        imeiOrSerial: formData.imeiOrSerial.trim() || undefined,
        reportedProblem: formData.reportedProblem.trim(),
        deviceCondition: formData.deviceCondition,
        accessoriesReceived: formData.accessoriesReceived,
        labourCharge: Number(formData.labourCharge) || 0,
        estimatedCost: Number(formData.estimatedCost) || Number(formData.labourCharge) || 0,
        paidAmount: advancePaid,
      };

      const res = await api.post('/repairs', payload);
      setCreatedTicket(res.data);

      if (onSuccess) {
        onSuccess(res.data);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create repair ticket.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600 rounded-xl">
              <Wrench className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-base flex items-center gap-1.5">
                <span>New Repair Ticket &amp; Invoice</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                  نیا ریپیئرنگ ٹوکن
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Receive customer device, log fault, and generate service ticket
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

        {/* If Ticket is Created, show success & printable receipt */}
        {createdTicket ? (
          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3">
              <div className="p-2 bg-emerald-600 text-white rounded-xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-emerald-900 text-sm">
                  Repair Ticket Created Successfully!
                </h4>
                <p className="text-xs text-emerald-700">
                  Ticket # <strong className="font-mono text-sm">{createdTicket.ticketNumber}</strong> has been logged.
                </p>
              </div>
            </div>

            {/* Printable Ticket Slip */}
            <div id="repair-ticket-print" className="p-5 bg-slate-50 border border-slate-200 rounded-2xl space-y-4 font-mono text-xs text-slate-800">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <h3 className="font-extrabold text-base uppercase text-slate-900">PRO SHOP</h3>
                <p className="text-[11px] text-slate-500 font-sans">Mobile POS &amp; Repair Center</p>
                <div className="inline-block mt-2 px-3 py-1 bg-slate-900 text-white rounded-lg font-bold text-sm">
                  {createdTicket.ticketNumber}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px]">CUSTOMER:</span>
                  <span className="font-bold">{createdTicket.customer?.name}</span>
                  <span className="block">{createdTicket.customer?.phone}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">DATE &amp; TIME:</span>
                  <span>{new Date(createdTicket.createdAt).toLocaleDateString()}</span>
                  <span className="block">{new Date(createdTicket.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">DEVICE:</span>
                  <span className="font-bold">{createdTicket.deviceBrand} {createdTicket.deviceModel}</span>
                </div>
                {createdTicket.imeiOrSerial && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">IMEI:</span>
                    <span>{createdTicket.imeiOrSerial}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">FAULT:</span>
                  <span className="font-sans font-medium text-right max-w-[200px]">{createdTicket.reportedProblem}</span>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
                <div className="flex justify-between">
                  <span>Estimated Total:</span>
                  <span className="font-bold">{formatPKR(createdTicket.finalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Advance Paid:</span>
                  <span className="text-emerald-700 font-bold">{formatPKR(createdTicket.paidAmount)}</span>
                </div>
                <div className="flex justify-between text-rose-700 font-extrabold pt-1 border-t border-slate-200">
                  <span>Remaining Balance:</span>
                  <span>{formatPKR(createdTicket.balanceAmount)}</span>
                </div>
              </div>

              <p className="text-[10px] text-center text-slate-400 font-sans pt-2">
                Kindly present this slip when receiving your repaired device.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handlePrint}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Print Ticket Slip</span>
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
          /* Intake Form */
          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
            
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Customer Info */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Phone *
                </label>
                <input
                  type="text"
                  required
                  placeholder="03001234567"
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Customer Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Usman Ali"
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Device Brand & Model */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Brand (سامسنگ، ٹیکنو، وغیرہ) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Samsung, Infinix, itel, Tecno"
                  value={formData.deviceBrand}
                  onChange={(e) => setFormData({ ...formData, deviceBrand: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Model / Variant *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Galaxy A32, Hot 30, it2160"
                  value={formData.deviceModel}
                  onChange={(e) => setFormData({ ...formData, deviceModel: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* IMEI or Serial */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                IMEI / Serial Number (Optional)
              </label>
              <input
                type="text"
                placeholder="15-digit IMEI number"
                value={formData.imeiOrSerial}
                onChange={(e) => setFormData({ ...formData, imeiOrSerial: e.target.value })}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Fault Description */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Reported Fault / Problem *
              </label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Broken LCD screen, battery draining fast, charging port damaged..."
                value={formData.reportedProblem}
                onChange={(e) => setFormData({ ...formData, reportedProblem: e.target.value })}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Financial Estimates: Estimated Cost, Advance Paid */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Estimated Repair Charges (PKR) *
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 2500"
                    value={formData.estimatedCost}
                    onChange={(e) => setFormData({ ...formData, estimatedCost: e.target.value })}
                    className="w-full pl-3 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                  <span className="absolute right-3 top-2 text-[10px] font-bold text-slate-400">PKR</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Advance Paid by Customer
                </label>
                <input
                  type="number"
                  min="0"
                  value={formData.paidAmount}
                  onChange={(e) => setFormData({ ...formData, paidAmount: e.target.value })}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Remaining Balance Summary */}
            <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl flex items-center justify-between text-xs">
              <span className="font-semibold text-indigo-900">Remaining Balance upon Delivery:</span>
              <span className="font-extrabold text-rose-600 text-sm">{formatPKR(balanceRemaining)}</span>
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
                disabled={saving}
                className="flex-1 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-500/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Ticket...</span>
                  </>
                ) : (
                  <>
                    <Wrench className="w-4 h-4" />
                    <span>Create Ticket &amp; Invoice</span>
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
