import React, { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { VendorDueType, VendorPaymentDue } from '../../types/crm';
import { formatDateIN, formatINR } from '../../utils/calculations';

export const VendorPaymentsPage: React.FC = () => {
  const { state, activeCompany, addVendorDue, logVendorPayment } = useCrm();

  const bookings = useMemo(
    () => state.bookings.filter((b) => b.companyId === activeCompany.id),
    [state.bookings, activeCompany.id]
  );
  const hotels = useMemo(
    () => state.hotels.filter((h) => h.companyId === activeCompany.id),
    [state.hotels, activeCompany.id]
  );
  const vehicles = useMemo(
    () => state.vehicles.filter((v) => v.companyId === activeCompany.id),
    [state.vehicles, activeCompany.id]
  );
  const allDues = useMemo(
    () => state.vendorPayments.filter((v) => v.companyId === activeCompany.id),
    [state.vendorPayments, activeCompany.id]
  );

  const [bookingFilter, setBookingFilter] = useState<string>('all');

  // Add Due Modal (3-tab: Hotel Stay / Vehicle / Other)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [dueTab, setDueTab] = useState<VendorDueType>('hotel');
  const [dueBookingId, setDueBookingId] = useState<number>(bookings[0]?.id ?? 0);
  const [dueHotelId, setDueHotelId] = useState<number>(hotels[0]?.id ?? 0);
  const [dueNights, setDueNights] = useState<number>(2);
  const [dueRooms, setDueRooms] = useState<number>(1);
  const [dueVehicleId, setDueVehicleId] = useState<number>(vehicles[0]?.id ?? 0);
  const [dueDays, setDueDays] = useState<number>(3);
  const [otherVendorName, setOtherVendorName] = useState('');
  const [otherDesc, setOtherDesc] = useState('');
  const [otherAmount, setOtherAmount] = useState<number>(0);

  // Pay Vendor Modal
  const [payingDue, setPayingDue] = useState<VendorPaymentDue | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque'>('Bank Transfer');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [payError, setPayError] = useState('');

  const filteredDues = useMemo(() => {
    if (bookingFilter === 'all') return allDues;
    return allDues.filter((d) => String(d.bookingId) === bookingFilter);
  }, [allDues, bookingFilter]);

  const totalOwed = filteredDues.reduce((s, d) => s + d.amountOwed, 0);
  const totalPaid = filteredDues.reduce((s, d) => s + d.amountPaid, 0);
  const totalBalance = Math.max(0, totalOwed - totalPaid);

  const handleAddDue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dueBookingId) return;

    if (dueTab === 'hotel') {
      const h = hotels.find((item) => item.id === dueHotelId);
      if (!h) return;
      const amt = dueNights * dueRooms * h.customerPricePerNight;
      addVendorDue({
        bookingId: dueBookingId,
        type: 'hotel',
        vendorName: h.name,
        description: `${h.location} — ${h.roomType}`,
        calculationMeta: `${dueNights} nights × ${dueRooms} rooms × ${formatINR(h.customerPricePerNight)}/night`,
        amountOwed: amt,
      });
    } else if (dueTab === 'vehicle') {
      const v = vehicles.find((item) => item.id === dueVehicleId);
      if (!v) return;
      const agent = state.transportAgents.find((a) => a.id === v.agentId);
      const amt = dueDays * v.customerPricePerDay;
      addVendorDue({
        bookingId: dueBookingId,
        type: 'vehicle',
        vendorName: agent?.name ?? 'Transport Agent',
        description: `${v.vehicleType} (${v.vehicleNumber})`,
        calculationMeta: `${dueDays} inclusive days × ${formatINR(v.customerPricePerDay)}/day`,
        amountOwed: amt,
      });
    } else {
      if (!otherVendorName.trim() || otherAmount <= 0) return;
      addVendorDue({
        bookingId: dueBookingId,
        type: 'other',
        vendorName: otherVendorName,
        description: otherDesc || 'Activity / Permit / Local Vendor',
        calculationMeta: 'Manual vendor due',
        amountOwed: otherAmount,
      });
    }
    setAddModalOpen(false);
  };

  const openPayModal = (due: VendorPaymentDue) => {
    setPayingDue(due);
    setPayAmount(String(Math.max(0, due.amountOwed - due.amountPaid)));
    setPayMethod('Bank Transfer');
    setPayRef('');
    setPayNotes('');
    setPayError('');
  };

  const handleLogVendorPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingDue) return;
    setPayError('');
    const res = logVendorPayment(payingDue.id, {
      amount: Math.round(Number(payAmount) || 0),
      paidOn: new Date().toISOString().slice(0, 10),
      method: payMethod,
      reference: payRef.trim() || `VND-${Date.now().toString().slice(-6)}`,
      notes: payNotes.trim() || undefined,
    });
    if (!res.ok) {
      setPayError(res.error ?? 'Could not record payment.');
      return;
    }
    setPayingDue(null);
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary & Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Total Vendor Dues</div>
          <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-1">
            {formatINR(totalOwed)}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Paid to Vendors</div>
          <div className="font-mono text-2xl font-bold text-pine tabular-nums mt-1">
            {formatINR(totalPaid)}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Pending Payable</div>
          <div className="font-mono text-2xl font-bold text-marigold-deep tabular-nums mt-1">
            {formatINR(totalBalance)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={bookingFilter}
          onChange={(e) => setBookingFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-white border border-ink/15 rounded-lg"
        >
          <option value="all">All Bookings ({allDues.length} vendor records)</option>
          {bookings.map((b) => (
            <option key={b.id} value={b.id}>
              {b.referenceCode} — {b.packageName}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={bookings.length === 0}
          onClick={() => {
            setDueBookingId(bookings[0]?.id ?? 0);
            setDueHotelId(hotels[0]?.id ?? 0);
            setDueVehicleId(vehicles[0]?.id ?? 0);
            setAddModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-40 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Vendor Due
        </button>
      </div>

      {/* Vendor Dues Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredDues.length === 0 ? (
          <div className="lg:col-span-2 bg-white border border-ink/12 rounded-xl p-8 text-center text-xs text-slate-ink">
            No vendor dues found for this selection.
          </div>
        ) : (
          filteredDues.map((due) => {
            const bk = state.bookings.find((b) => b.id === due.bookingId);
            const remaining = Math.max(0, due.amountOwed - due.amountPaid);
            const pct = due.amountOwed > 0 ? Math.min(100, Math.round((due.amountPaid / due.amountOwed) * 100)) : 100;
            return (
              <div
                key={due.id}
                className="bg-white border border-ink/12 rounded-xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-slate-ink uppercase">
                        {bk?.referenceCode ?? `Booking #${due.bookingId}`} · {due.type}
                      </div>
                      <h3 className="text-sm font-semibold text-ink mt-0.5">{due.vendorName}</h3>
                      <div className="text-xs text-slate-ink">{due.description}</div>
                      <div className="text-[11px] font-mono text-slate-ink mt-1">
                        {due.calculationMeta}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-bold text-ink">{formatINR(due.amountOwed)}</div>
                      <div
                        className={`text-[11px] font-semibold ${
                          remaining === 0 ? 'text-pine' : 'text-marigold-deep'
                        }`}
                      >
                        {remaining === 0 ? 'Settled' : `Bal ${formatINR(remaining)}`}
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="h-1.5 w-full bg-paper-warm rounded-full overflow-hidden">
                      <div
                        className={`h-full ${remaining === 0 ? 'bg-pine' : 'bg-marigold'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] font-mono text-slate-ink tabular-nums">
                      <span>Paid: {formatINR(due.amountPaid)}</span>
                      <span>{pct}%</span>
                    </div>
                  </div>

                  {/* Payment Logs */}
                  {due.logs.length > 0 && (
                    <div className="pt-2 border-t border-ink/8 space-y-1">
                      {due.logs.map((log) => (
                        <div
                          key={log.id}
                          className="flex items-center justify-between text-[11px] text-slate-ink"
                        >
                          <span>
                            {formatDateIN(log.paidOn)} · {log.method} ({log.reference})
                          </span>
                          <span className="font-mono font-medium text-pine tabular-nums">
                            {formatINR(log.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {remaining > 0 && (
                  <div className="pt-2 border-t border-ink/8 flex justify-end">
                    <button
                      type="button"
                      onClick={() => openPayModal(due)}
                      className="px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink-soft"
                    >
                      Log Vendor Payout
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Vendor Due Modal (3 tabs) */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-lg shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">Add Vendor Due</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddDue} className="p-5 space-y-4 text-xs">
              <div className="flex gap-1.5 border-b border-ink/10 pb-3">
                {(['hotel', 'vehicle', 'other'] as VendorDueType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDueTab(t)}
                    className={`px-3 py-1.5 rounded-lg capitalize font-medium ${
                      dueTab === t
                        ? 'bg-ink text-white'
                        : 'border border-ink/15 text-slate-ink hover:text-ink'
                    }`}
                  >
                    {t === 'hotel' ? 'Hotel Stay' : t === 'vehicle' ? 'Vehicle Assignment' : 'Other Vendor'}
                  </button>
                ))}
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Linked Booking *</label>
                <select
                  value={dueBookingId}
                  onChange={(e) => setDueBookingId(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.referenceCode} — {b.packageName}
                    </option>
                  ))}
                </select>
              </div>

              {dueTab === 'hotel' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-ink mb-1">Hotel</label>
                    <select
                      value={dueHotelId}
                      onChange={(e) => setDueHotelId(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                    >
                      {hotels.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name} ({formatINR(h.customerPricePerNight)}/night)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-ink mb-1">Nights</label>
                      <input
                        type="number"
                        min={1}
                        value={dueNights}
                        onChange={(e) => setDueNights(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-ink mb-1">Rooms</label>
                      <input
                        type="number"
                        min={1}
                        value={dueRooms}
                        onChange={(e) => setDueRooms(Math.max(1, Number(e.target.value)))}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              {dueTab === 'vehicle' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-ink mb-1">Vehicle</label>
                    <select
                      value={dueVehicleId}
                      onChange={(e) => setDueVehicleId(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.vehicleType} — {v.vehicleNumber} ({formatINR(v.customerPricePerDay)}/day)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium text-ink mb-1">Inclusive Days</label>
                    <input
                      type="number"
                      min={1}
                      value={dueDays}
                      onChange={(e) => setDueDays(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {dueTab === 'other' && (
                <div className="space-y-3">
                  <div>
                    <label className="block font-medium text-ink mb-1">Vendor Name *</label>
                    <input
                      required
                      type="text"
                      value={otherVendorName}
                      onChange={(e) => setOtherVendorName(e.target.value)}
                      placeholder="e.g. Ladakh Permit Office / Shikara Operator"
                      className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-ink mb-1">Description</label>
                      <input
                        type="text"
                        value={otherDesc}
                        onChange={(e) => setOtherDesc(e.target.value)}
                        className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-ink mb-1">Amount Owed (₹) *</label>
                      <input
                        required
                        type="number"
                        min={1}
                        value={otherAmount}
                        onChange={(e) => setOtherAmount(Number(e.target.value))}
                        className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Vendor Due
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Vendor Payment Modal with Overpayment Guard */}
      {payingDue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                Pay Vendor: {payingDue.vendorName}
              </h3>
              <button
                type="button"
                onClick={() => setPayingDue(null)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLogVendorPayment} className="p-5 space-y-3.5 text-xs">
              {payError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 font-medium">
                  {payError}
                </div>
              )}
              <div className="p-3 rounded-lg bg-paper border border-ink/10 flex justify-between">
                <span className="text-slate-ink">Maximum Payable Balance</span>
                <span className="font-mono font-bold text-ink tabular-nums">
                  {formatINR(Math.max(0, payingDue.amountOwed - payingDue.amountPaid))}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Payout Amount (₹) *</label>
                  <input
                    required
                    type="number"
                    min={1}
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Method</label>
                  <select
                    value={payMethod}
                    onChange={(e) =>
                      setPayMethod(
                        e.target.value as 'Bank Transfer' | 'UPI' | 'Cash' | 'Cheque'
                      )
                    }
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Reference / UTR</label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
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
                  onClick={() => setPayingDue(null)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-pine hover:bg-pine/90 text-white font-semibold"
                >
                  Confirm Vendor Payout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
