import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  Printer,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { BillLineItem } from '../../types/crm';
import {
  calculateBillTotals,
  defaultStartDatePlusDays,
  formatDateIN,
  formatINR,
  generateEmiSchedule,
  isWithin24Hours,
} from '../../utils/calculations';

export const BillingPage: React.FC = () => {
  const { state, activeCompany, createBill, logCustomerPayment, sendWhatsAppMessage } = useCrm();

  const bills = useMemo(
    () => state.bills.filter((b) => b.companyId === activeCompany.id),
    [state.bills, activeCompany.id]
  );
  const bookings = useMemo(
    () => state.bookings.filter((b) => b.companyId === activeCompany.id),
    [state.bookings, activeCompany.id]
  );

  const [selectedBillId, setSelectedBillId] = useState<number | null>(null);
  const selectedBill = bills.find((b) => b.id === selectedBillId) ?? bills[0];

  // Create Bill Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [bookingId, setBookingId] = useState<number>(bookings[0]?.id ?? 0);
  const [lineItems, setLineItems] = useState<BillLineItem[]>([]);
  const [discountType, setDiscountType] = useState<'none' | 'percent' | 'fixed'>('none');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'full' | 'emi'>('full');
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [emiCount, setEmiCount] = useState<number>(3);
  const [firstDueDate, setFirstDueDate] = useState<string>(defaultStartDatePlusDays(15));
  const [intervalMonths, setIntervalMonths] = useState<number>(1);

  // Log Payment Modal
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<'UPI' | 'Bank Transfer' | 'Card' | 'Cash'>('UPI');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payInstallmentId, setPayInstallmentId] = useState<number | undefined>(undefined);
  const [payError, setPayError] = useState('');

  // WhatsApp Send feedback
  const [waSentNotice, setWaSentNotice] = useState<string | null>(null);

  const populateLineItemsFromBooking = (bId: number) => {
    const b = bookings.find((bk) => bk.id === bId);
    if (!b) return;
    const hotelSum = b.hotelStays.reduce((s, h) => s + h.totalCost, 0);
    const vehicleSum = b.vehicleAssignments.reduce((s, v) => s + v.totalCost, 0);
    const items: BillLineItem[] = [];
    if (hotelSum > 0) {
      items.push({
        id: 1,
        description: `Hotel Accommodation (${b.hotelStays.length} stay${b.hotelStays.length > 1 ? 's' : ''})`,
        amount: hotelSum,
      });
    }
    if (vehicleSum > 0) {
      items.push({
        id: 2,
        description: `Private Transport (${b.vehicleAssignments.map((v) => v.vehicleType).join(', ')})`,
        amount: vehicleSum,
      });
    }
    b.extraCharges.forEach((ex, idx) => {
      items.push({ id: 10 + idx, description: ex.description, amount: ex.amount });
    });
    if (items.length === 0) {
      items.push({ id: 1, description: `${b.packageName} (${b.templateName})`, amount: b.totalAmount });
    }
    setLineItems(items);
    setAdvanceAmount(Math.round(b.totalAmount * 0.3));
  };

  const openCreateBill = () => {
    const firstUnbilled =
      bookings.find((bk) => !bills.some((bl) => bl.bookingId === bk.id)) ?? bookings[0];
    if (!firstUnbilled) return;
    setBookingId(firstUnbilled.id);
    populateLineItemsFromBooking(firstUnbilled.id);
    setDiscountType('none');
    setDiscountValue(0);
    setPaymentMode('emi');
    setEmiCount(2);
    setFirstDueDate(defaultStartDatePlusDays(15));
    setIntervalMonths(1);
    setCreateOpen(true);
  };

  const billPreviewTotals = useMemo(
    () => calculateBillTotals(lineItems, discountType, discountValue),
    [lineItems, discountType, discountValue]
  );

  const emiPreview = useMemo(() => {
    if (paymentMode !== 'emi') return [];
    const remaining = Math.max(0, billPreviewTotals.finalTotal - Math.max(0, advanceAmount));
    return generateEmiSchedule(remaining, emiCount, firstDueDate, intervalMonths);
  }, [paymentMode, billPreviewTotals.finalTotal, advanceAmount, emiCount, firstDueDate, intervalMonths]);

  const handleCreateBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingId || lineItems.length === 0) return;
    const created = createBill({
      bookingId,
      lineItems,
      discountType,
      discountValue,
      paymentMode,
      advanceAmount,
      emiCount,
      firstDueDate,
      intervalMonths,
    });
    if (created) setSelectedBillId(created.id);
    setCreateOpen(false);
  };

  const selectedCustomer = selectedBill
    ? state.customers.find((c) => c.id === selectedBill.customerId)
    : undefined;
  const selectedBooking = selectedBill
    ? state.bookings.find((b) => b.id === selectedBill.bookingId)
    : undefined;
  const linkedLead = selectedCustomer?.leadId
    ? state.leads.find((l) => l.id === selectedCustomer.leadId)
    : undefined;

  const totalCollected = selectedBill
    ? selectedBill.payments.reduce((s, p) => s + p.amount, 0)
    : 0;
  const balanceDue = selectedBill ? Math.max(0, selectedBill.finalTotal - totalCollected) : 0;

  const openLogPayment = (installmentId?: number, suggestedAmount?: number) => {
    setPayError('');
    setPayInstallmentId(installmentId);
    setPayAmount(String(suggestedAmount ?? balanceDue));
    setPayMethod('UPI');
    setPayRef('');
    setPayNotes(installmentId ? `EMI installment payment` : '');
    setPayModalOpen(true);
  };

  const handleLogPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBill) return;
    setPayError('');
    const res = logCustomerPayment(selectedBill.id, {
      amount: Math.round(Number(payAmount) || 0),
      paidOn: new Date().toISOString().slice(0, 10),
      method: payMethod,
      reference: payRef.trim() || `TXN-${Date.now().toString().slice(-6)}`,
      installmentId: payInstallmentId,
      notes: payNotes.trim() || undefined,
    });
    if (!res.ok) {
      setPayError(res.error ?? 'Unable to log payment.');
      return;
    }
    setPayModalOpen(false);
  };

  const handleSendInvoiceWhatsApp = () => {
    if (!selectedBill || !selectedCustomer) return;
    const signedUrl = `https://crm.uniquedestination.in/pdf/invoice/${selectedBill.invoiceNumber}?sig=e9a2c4f8`;
    if (linkedLead) {
      sendWhatsAppMessage(linkedLead.id, {
        direction: 'outbound',
        type: 'invoice',
        body: `Invoice ${selectedBill.invoiceNumber} for ${selectedBooking?.packageName ?? 'your tour'}\nTotal: ${formatINR(selectedBill.finalTotal)} | Paid: ${formatINR(totalCollected)} | Balance: ${formatINR(balanceDue)}\nDownload PDF: ${signedUrl}`,
      });
    }
    setWaSentNotice(`Invoice PDF link queued to ${selectedCustomer.phone} (${signedUrl}).`);
    setTimeout(() => setWaSentNotice(null), 5000);
  };

  const waWindowOpen = linkedLead ? isWithin24Hours(linkedLead.lastInboundAt) : false;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <p className="text-xs text-slate-ink max-w-2xl">
          Generate itemized invoices with percentage or fixed discounts, split balances into EMI installment schedules, print invoices to PDF, and log customer payments.
        </p>
        <button
          type="button"
          onClick={openCreateBill}
          disabled={bookings.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-40 text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Generate Bill
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Bills List */}
        <div className="xl:col-span-4 bg-white border border-ink/12 rounded-xl overflow-hidden no-print">
          <div className="px-4 py-3 border-b border-ink/10 text-xs font-semibold text-ink">
            Invoices ({bills.length})
          </div>
          <div className="divide-y divide-ink/8">
            {bills.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-ink">No bills generated yet.</div>
            ) : (
              bills.map((bill) => {
                const cust = state.customers.find((c) => c.id === bill.customerId);
                const paid = bill.payments.reduce((s, p) => s + p.amount, 0);
                const rem = Math.max(0, bill.finalTotal - paid);
                const active = selectedBill?.id === bill.id;
                return (
                  <button
                    key={bill.id}
                    type="button"
                    onClick={() => setSelectedBillId(bill.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      active ? 'bg-paper-warm/70' : 'hover:bg-paper/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs font-semibold text-ink">
                          {bill.invoiceNumber}
                        </div>
                        <div className="text-xs text-slate-ink mt-0.5">{cust?.name ?? 'Customer'}</div>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-xs font-semibold text-ink">
                          {formatINR(bill.finalTotal)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            rem === 0 ? 'text-pine' : 'text-marigold-deep'
                          }`}
                        >
                          {rem === 0 ? 'Paid in Full' : `Due ${formatINR(rem)}`}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-ink mt-1.5">
                      {bill.paymentMode === 'emi'
                        ? `EMI (${bill.installments.length} installments)`
                        : 'Full Payment'}{' '}
                      · {formatDateIN(bill.createdAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Invoice Detail & Printable Sheet */}
        <div className="xl:col-span-8 bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-6 print-sheet">
          {!selectedBill ? (
            <div className="p-8 text-center text-xs text-slate-ink">
              Select an invoice to view breakdown, EMI schedule, and payment log.
            </div>
          ) : (
            <>
              {/* Invoice Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-ink/10">
                <div>
                  <div className="font-mono text-xs font-semibold text-marigold-deep">
                    {selectedBill.invoiceNumber} · {selectedBooking?.referenceCode}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-ink mt-0.5">
                    {activeCompany.name}
                  </h2>
                  <div className="text-xs text-slate-ink mt-0.5">
                    {activeCompany.address} · GSTIN: {activeCompany.gstNumber || 'N/A'}
                  </div>
                  <div className="text-xs text-ink mt-2">
                    Billed To: <span className="font-semibold">{selectedCustomer?.name}</span> ·{' '}
                    <span className="font-mono">{selectedCustomer?.phone}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Invoice PDF
                  </button>
                  <button
                    type="button"
                    onClick={handleSendInvoiceWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-pine/30 text-pine text-xs font-medium hover:bg-pine hover:text-white transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send on WhatsApp
                  </button>
                  {balanceDue > 0 && (
                    <button
                      type="button"
                      onClick={() => openLogPayment(undefined, balanceDue)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Log Payment
                    </button>
                  )}
                </div>
              </div>

              {waSentNotice && (
                <div className="p-3 rounded-lg bg-pine/10 border border-pine/20 text-xs text-pine flex items-center gap-2 no-print">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{waSentNotice}</span>
                </div>
              )}

              {linkedLead && !waWindowOpen && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2 no-print">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>
                    WhatsApp 24h session window is closed for {selectedCustomer?.name}; sending invoice PDF will dispatch via approved template link.
                  </span>
                </div>
              )}

              {/* Financial KPI Strip */}
              <div className="grid grid-cols-3 gap-4 p-4 rounded-xl bg-paper border border-ink/10">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Final Total</div>
                  <div className="font-mono text-lg font-bold text-ink tabular-nums mt-0.5">
                    {formatINR(selectedBill.finalTotal)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Collected</div>
                  <div className="font-mono text-lg font-bold text-pine tabular-nums mt-0.5">
                    {formatINR(totalCollected)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Balance Due</div>
                  <div
                    className={`font-mono text-lg font-bold tabular-nums mt-0.5 ${
                      balanceDue === 0 ? 'text-pine' : 'text-marigold-deep'
                    }`}
                  >
                    {formatINR(balanceDue)}
                  </div>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="border border-ink/10 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-paper/60 border-b border-ink/10 text-[11px] uppercase tracking-wider text-slate-ink">
                      <th className="py-2 px-3 font-semibold">Description</th>
                      <th className="py-2 px-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/8">
                    {selectedBill.lineItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2.5 px-3 text-ink">{item.description}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-ink">
                          {formatINR(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-paper/50 border-t border-ink/12 font-mono tabular-nums">
                    <tr>
                      <td className="py-2 px-3 font-sans text-slate-ink">Subtotal</td>
                      <td className="py-2 px-3 text-right">{formatINR(selectedBill.subtotal)}</td>
                    </tr>
                    {selectedBill.discountAmount > 0 && (
                      <tr>
                        <td className="py-2 px-3 font-sans text-pine">
                          Discount (
                          {selectedBill.discountType === 'percent'
                            ? `${selectedBill.discountValue}%`
                            : 'Fixed'}
                          )
                        </td>
                        <td className="py-2 px-3 text-right text-pine">
                          -{formatINR(selectedBill.discountAmount)}
                        </td>
                      </tr>
                    )}
                    <tr className="font-bold text-ink border-t border-ink/10">
                      <td className="py-2.5 px-3 font-sans">Final Invoice Total</td>
                      <td className="py-2.5 px-3 text-right text-sm">
                        {formatINR(selectedBill.finalTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* EMI Installments Schedule */}
              {selectedBill.installments.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    EMI Installment Schedule
                  </h3>
                  <div className="border border-ink/10 rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-paper/60 border-b border-ink/10 text-[11px] uppercase tracking-wider text-slate-ink">
                          <th className="py-2 px-3 font-semibold">Installment</th>
                          <th className="py-2 px-3 font-semibold">Due Date</th>
                          <th className="py-2 px-3 font-semibold text-right">Amount</th>
                          <th className="py-2 px-3 font-semibold text-right">Paid</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold text-right no-print">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-ink/8">
                        {selectedBill.installments.map((inst) => {
                          const left = Math.max(0, inst.amount - inst.paidAmount);
                          return (
                            <tr key={inst.id}>
                              <td className="py-2.5 px-3 font-medium text-ink">
                                EMI #{inst.installmentNumber}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-slate-ink">
                                {formatDateIN(inst.dueDate)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                                {formatINR(inst.amount)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-pine">
                                {formatINR(inst.paidAmount)}
                              </td>
                              <td className="py-2.5 px-3 capitalize font-medium">
                                <span
                                  className={
                                    inst.status === 'paid'
                                      ? 'text-pine'
                                      : inst.status === 'partial'
                                      ? 'text-amber-700'
                                      : 'text-slate-ink'
                                  }
                                >
                                  {inst.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right no-print">
                                {left > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => openLogPayment(inst.id, left)}
                                    className="text-marigold-deep font-semibold hover:underline"
                                  >
                                    Record {formatINR(left)}
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Payment History */}
              <div className="space-y-2.5 pt-2 border-t border-ink/10">
                <h3 className="font-display text-sm font-semibold text-ink">
                  Customer Payment Receipts ({selectedBill.payments.length})
                </h3>
                {selectedBill.payments.length === 0 ? (
                  <p className="text-xs text-slate-ink">No payments recorded yet.</p>
                ) : (
                  <div className="divide-y divide-ink/8 border border-ink/10 rounded-lg text-xs">
                    {selectedBill.payments.map((p) => (
                      <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-medium text-ink">
                            {p.method} · <span className="font-mono text-[11px]">{p.reference}</span>
                          </div>
                          <div className="text-[11px] text-slate-ink">
                            {formatDateIN(p.paidOn)}
                            {p.notes ? ` · ${p.notes}` : ''}
                          </div>
                        </div>
                        <div className="font-mono font-semibold text-pine tabular-nums">
                          +{formatINR(p.amount)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Generate Bill Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-2xl my-8 overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Generate Customer Bill & EMI Schedule
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBill} className="p-5 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block font-medium text-ink mb-1">Booking *</label>
                <select
                  value={bookingId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setBookingId(id);
                    populateLineItemsFromBooking(id);
                  }}
                  className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                >
                  {bookings.map((bk) => {
                    const c = state.customers.find((cust) => cust.id === bk.customerId);
                    return (
                      <option key={bk.id} value={bk.id}>
                        {bk.referenceCode} — {c?.name ?? 'Customer'} ({bk.packageName} · {formatINR(bk.totalAmount)})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink">Line Items</span>
                  <button
                    type="button"
                    onClick={() =>
                      setLineItems([...lineItems, { id: Date.now(), description: '', amount: 0 }])
                    }
                    className="text-marigold-deep font-semibold hover:underline"
                  >
                    + Add Line Item
                  </button>
                </div>
                {lineItems.map((item, idx) => (
                  <div key={item.id} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={item.description}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((li, i) =>
                            i === idx ? { ...li, description: e.target.value } : li
                          )
                        )
                      }
                      placeholder="Item description"
                      className="flex-1 px-3 py-1.5 border border-ink/20 rounded-lg"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={item.amount}
                      onChange={(e) =>
                        setLineItems(
                          lineItems.map((li, i) =>
                            i === idx ? { ...li, amount: Number(e.target.value) } : li
                          )
                        )
                      }
                      className="w-28 px-3 py-1.5 font-mono border border-ink/20 rounded-lg"
                    />
                    {lineItems.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                        className="p-1.5 text-red-700"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Discount */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-ink/10">
                <div>
                  <label className="block font-medium text-ink mb-1">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as 'none' | 'percent' | 'fixed')
                    }
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    <option value="none">No Discount</option>
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">
                    Discount Value {discountType === 'percent' ? '(%)' : '(₹)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={discountType === 'none'}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg disabled:bg-paper"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Advance Paid Today (₹)</label>
                  <input
                    type="number"
                    min={0}
                    max={billPreviewTotals.finalTotal}
                    value={advanceAmount}
                    onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
              </div>

              {/* Payment Mode & EMI */}
              <div className="space-y-3 pt-2 border-t border-ink/10">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMode('full')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      paymentMode === 'full'
                        ? 'bg-ink text-white border-ink'
                        : 'border-ink/15 text-ink hover:bg-paper'
                    }`}
                  >
                    Full Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMode('emi')}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium ${
                      paymentMode === 'emi'
                        ? 'bg-ink text-white border-ink'
                        : 'border-ink/15 text-ink hover:bg-paper'
                    }`}
                  >
                    EMI Installment Schedule
                  </button>
                </div>

                {paymentMode === 'emi' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-medium text-ink mb-1">Installments</label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={emiCount}
                        onChange={(e) => setEmiCount(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-ink mb-1">First Due Date</label>
                      <input
                        type="date"
                        value={firstDueDate}
                        onChange={(e) => setFirstDueDate(e.target.value)}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-ink mb-1">Interval (Months)</label>
                      <input
                        type="number"
                        min={1}
                        max={6}
                        value={intervalMonths}
                        onChange={(e) => setIntervalMonths(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Live Totals Preview */}
              <div className="p-4 rounded-xl bg-paper border border-ink/12 space-y-1.5 font-mono tabular-nums">
                <div className="flex justify-between text-slate-ink">
                  <span className="font-sans">Subtotal</span>
                  <span>{formatINR(billPreviewTotals.subtotal)}</span>
                </div>
                {billPreviewTotals.discountAmount > 0 && (
                  <div className="flex justify-between text-pine">
                    <span className="font-sans">Discount</span>
                    <span>-{formatINR(billPreviewTotals.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-ink text-sm pt-1 border-t border-ink/10">
                  <span className="font-sans">Final Total</span>
                  <span>{formatINR(billPreviewTotals.finalTotal)}</span>
                </div>
                {emiPreview.length > 0 && (
                  <div className="pt-2 border-t border-ink/10 space-y-1 text-[11px] text-slate-ink">
                    <div className="font-sans font-semibold text-ink">EMI Preview (remainder absorbed on last installment):</div>
                    {emiPreview.map((inst) => (
                      <div key={inst.installmentNumber} className="flex justify-between">
                        <span>
                          EMI #{inst.installmentNumber} · Due {formatDateIN(inst.dueDate)}
                        </span>
                        <span className="text-ink">{formatINR(inst.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save & Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Customer Payment Modal */}
      {payModalOpen && selectedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 no-print">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Log Payment — {selectedBill.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogPayment} className="p-5 space-y-3.5 text-xs">
              {payError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">
                  {payError}
                </div>
              )}
              <div className="text-slate-ink">
                Remaining Balance:{' '}
                <span className="font-mono font-semibold text-ink">{formatINR(balanceDue)}</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    max={balanceDue}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Payment Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) =>
                      setPayMethod(e.target.value as 'UPI' | 'Bank Transfer' | 'Card' | 'Cash')
                    }
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Card">Card</option>
                    <option value="Cash">Cash</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Transaction Reference</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="UTR / UPI Ref No."
                  className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Notes</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-pine hover:bg-pine/90 text-white font-semibold"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
