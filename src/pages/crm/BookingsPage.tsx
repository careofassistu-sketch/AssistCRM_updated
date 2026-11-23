import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Edit3,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Booking, BookingExtraCharge, BookingStatus } from '../../types/crm';
import {
  addDays,
  calculateBookingFromItinerary,
  defaultStartDatePlusDays,
  formatDateIN,
  formatINR,
} from '../../utils/calculations';

export const BookingsPage: React.FC = () => {
  const { state, activeCompany, createBooking, updateBooking } = useCrm();
  const navigate = useNavigate();

  const bookings = useMemo(
    () => state.bookings.filter((b) => b.companyId === activeCompany.id),
    [state.bookings, activeCompany.id]
  );
  const customers = useMemo(
    () => state.customers.filter((c) => c.companyId === activeCompany.id),
    [state.customers, activeCompany.id]
  );
  const packages = useMemo(
    () => state.packages.filter((p) => p.companyId === activeCompany.id),
    [state.packages, activeCompany.id]
  );
  const hotels = useMemo(
    () => state.hotels.filter((h) => h.companyId === activeCompany.id),
    [state.hotels, activeCompany.id]
  );
  const vehicles = useMemo(
    () => state.vehicles.filter((v) => v.companyId === activeCompany.id),
    [state.vehicles, activeCompany.id]
  );
  const agents = useMemo(
    () => state.transportAgents.filter((a) => a.companyId === activeCompany.id),
    [state.transportAgents, activeCompany.id]
  );

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selectedBooking = bookings.find((b) => b.id === selectedId) ?? bookings[0];

  // Wizard / Edit modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [customerId, setCustomerId] = useState<number>(customers[0]?.id ?? 0);
  const [packageId, setPackageId] = useState<number>(packages[0]?.id ?? 0);
  const [templateId, setTemplateId] = useState<number>(packages[0]?.templates[0]?.id ?? 0);
  const [startDate, setStartDate] = useState<string>(defaultStartDatePlusDays(20));
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [status, setStatus] = useState<BookingStatus>('confirmed');
  const [notes, setNotes] = useState<string>('');
  const [extraCharges, setExtraCharges] = useState<BookingExtraCharge[]>([]);
  const [extraDesc, setExtraDesc] = useState('');
  const [extraAmt, setExtraAmt] = useState('');

  const openCreateModal = () => {
    const firstPkg = packages[0];
    setCustomerId(customers[0]?.id ?? 0);
    setPackageId(firstPkg?.id ?? 0);
    setTemplateId(firstPkg?.templates[0]?.id ?? 0);
    setStartDate(defaultStartDatePlusDays(20));
    setAdults(2);
    setChildren(0);
    setStatus('confirmed');
    setNotes('');
    setExtraCharges([]);
    setModalMode('create');
  };

  const openEditModal = (b: Booking) => {
    setCustomerId(b.customerId);
    setPackageId(b.packageId);
    setTemplateId(b.templateId);
    setStartDate(b.startDate);
    setAdults(b.adults);
    setChildren(b.children);
    setStatus(b.status);
    setNotes(b.notes);
    setExtraCharges(b.extraCharges.map((e) => ({ ...e })));
    setModalMode('edit');
  };

  const chosenPkg = packages.find((p) => p.id === packageId) ?? packages[0];
  const chosenTpl =
    chosenPkg?.templates.find((t) => t.id === templateId) ?? chosenPkg?.templates[0];

  const liveCalc = useMemo(() => {
    if (!chosenTpl) return null;
    return calculateBookingFromItinerary({
      template: chosenTpl,
      startDate,
      adults,
      children,
      hotels,
      vehicles,
      agents,
      extraCharges,
    });
  }, [chosenTpl, startDate, adults, children, hotels, vehicles, agents, extraCharges]);

  const addExtraCharge = () => {
    const amt = Math.round(Number(extraAmt) || 0);
    if (!extraDesc.trim() || amt <= 0) return;
    setExtraCharges((prev) => [
      ...prev,
      { id: Date.now(), description: extraDesc.trim(), amount: amt },
    ]);
    setExtraDesc('');
    setExtraAmt('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenPkg || !chosenTpl) return;
    if (modalMode === 'create') {
      if (!customerId) return;
      const created = createBooking({
        customerId,
        packageId: chosenPkg.id,
        templateId: chosenTpl.id,
        startDate,
        adults: Math.max(1, adults),
        children: Math.max(0, children),
        notes,
        extraCharges,
      });
      if (created) setSelectedId(created.id);
    } else if (modalMode === 'edit' && selectedBooking) {
      updateBooking(selectedBooking.id, {
        startDate,
        adults: Math.max(1, adults),
        children: Math.max(0, children),
        status,
        notes,
        extraCharges,
        templateId: chosenTpl.id,
      });
    }
    setModalMode(null);
  };

  const selectedCustomer = selectedBooking
    ? state.customers.find((c) => c.id === selectedBooking.customerId)
    : undefined;
  const selectedPkgObj = selectedBooking
    ? state.packages.find((p) => p.id === selectedBooking.packageId)
    : undefined;
  const selectedTplObj = selectedPkgObj?.templates.find(
    (t) => t.id === selectedBooking?.templateId
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <p className="text-xs text-slate-ink max-w-2xl">
          Bookings automatically compute real calendar dates, room counts from hotel capacity, consecutive hotel stays, inclusive vehicle days, and create linked vendor dues.
        </p>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={customers.length === 0 || packages.length === 0}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-40 text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Booking
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Bookings List */}
        <div className="xl:col-span-4 bg-white border border-ink/12 rounded-xl overflow-hidden no-print">
          <div className="px-4 py-3 border-b border-ink/10 text-xs font-semibold text-ink">
            All Bookings ({bookings.length})
          </div>
          <div className="divide-y divide-ink/8">
            {bookings.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-ink">No bookings yet.</div>
            ) : (
              bookings.map((b) => {
                const cust = state.customers.find((c) => c.id === b.customerId);
                const active = selectedBooking?.id === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedId(b.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      active ? 'bg-paper-warm/70' : 'hover:bg-paper/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[11px] font-semibold text-marigold-deep">
                          {b.referenceCode}
                        </div>
                        <div className="text-xs font-semibold text-ink truncate mt-0.5">
                          {cust?.name ?? 'Customer'} · {b.destination}
                        </div>
                        <div className="text-[11px] text-slate-ink truncate mt-0.5">
                          {b.packageName}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-xs font-semibold text-ink tabular-nums">
                          {formatINR(b.totalAmount)}
                        </div>
                        <div className="text-[11px] capitalize text-pine mt-0.5">{b.status}</div>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-ink font-mono mt-1.5">
                      {formatDateIN(b.startDate)} → {formatDateIN(b.endDate)} · {b.adults}A
                      {b.children ? ` + ${b.children}C` : ''}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Booking Detail + Printable Itinerary */}
        <div className="xl:col-span-8 bg-white border border-ink/12 rounded-xl p-5 lg:p-6 space-y-6 print-sheet">
          {!selectedBooking ? (
            <div className="p-8 text-center text-xs text-slate-ink">
              Select a booking to inspect stays, transport, cost breakdown, and printable itinerary.
            </div>
          ) : (
            <>
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-ink/10">
                <div>
                  <div className="text-xs font-mono text-marigold-deep font-semibold">
                    {selectedBooking.referenceCode} · {selectedBooking.status.toUpperCase()}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-ink mt-0.5">
                    {selectedBooking.packageName}
                  </h2>
                  <div className="text-xs text-slate-ink mt-1">
                    Traveler: <span className="font-semibold text-ink">{selectedCustomer?.name}</span>{' '}
                    ({selectedCustomer?.phone}) · Template: {selectedBooking.templateName}
                  </div>
                  <div className="text-xs font-mono text-slate-ink mt-1">
                    {formatDateIN(selectedBooking.startDate)} → {formatDateIN(selectedBooking.endDate)} ·{' '}
                    {selectedBooking.adults} Adult{selectedBooking.adults > 1 ? 's' : ''}
                    {selectedBooking.children > 0
                      ? `, ${selectedBooking.children} Child${selectedBooking.children > 1 ? 'ren' : ''}`
                      : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => openEditModal(selectedBooking)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Itinerary PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/crm/billing')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-medium hover:bg-ink-soft"
                  >
                    <ReceiptIndianRupee className="w-3.5 h-3.5" />
                    Billing
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/crm/vendor-payments')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    Vendors
                  </button>
                </div>
              </div>

              {/* Cost Breakdown Table */}
              <div className="space-y-4">
                <h3 className="font-display text-sm font-semibold text-ink">
                  Stays, Transport & Cost Breakdown
                </h3>
                <div className="border border-ink/10 rounded-lg overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-paper/60 border-b border-ink/10 text-[11px] uppercase tracking-wider text-slate-ink">
                        <th className="py-2 px-3 font-semibold">Component</th>
                        <th className="py-2 px-3 font-semibold">Schedule & Calculation</th>
                        <th className="py-2 px-3 font-semibold text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink/8">
                      {selectedBooking.hotelStays.map((stay) => (
                        <tr key={`h-${stay.id}`}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-ink">{stay.hotelName}</div>
                            <div className="text-[11px] text-slate-ink">{stay.location}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-ink tabular-nums">
                            {formatDateIN(stay.checkInDate)} → {formatDateIN(stay.checkOutDate)} ·{' '}
                            {stay.nights}N × {stay.rooms} room{stay.rooms > 1 ? 's' : ''} ×{' '}
                            {formatINR(stay.ratePerNight)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink tabular-nums">
                            {formatINR(stay.totalCost)}
                          </td>
                        </tr>
                      ))}
                      {selectedBooking.vehicleAssignments.map((va) => (
                        <tr key={`v-${va.id}`}>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-ink">{va.vehicleType}</div>
                            <div className="text-[11px] text-slate-ink">{va.agentName}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-[11px] text-slate-ink tabular-nums">
                            {formatDateIN(va.startDate)} → {formatDateIN(va.endDate)} ·{' '}
                            {va.inclusiveDays} inclusive days × {formatINR(va.ratePerDay)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink tabular-nums">
                            {formatINR(va.totalCost)}
                          </td>
                        </tr>
                      ))}
                      {selectedBooking.extraCharges.map((ex) => (
                        <tr key={`e-${ex.id}`}>
                          <td className="py-2.5 px-3 font-semibold text-ink">{ex.description}</td>
                          <td className="py-2.5 px-3 text-[11px] text-slate-ink">Extra Charge</td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-ink tabular-nums">
                            {formatINR(ex.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-paper/70 border-t border-ink/15">
                        <td colSpan={2} className="py-2.5 px-3 font-semibold text-ink">
                          Total Booking Value
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-sm font-bold text-ink tabular-nums">
                          {formatINR(selectedBooking.totalAmount)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Day-by-Day Real-Date Itinerary */}
              {selectedTplObj && (
                <div className="space-y-3 pt-2 border-t border-ink/10">
                  <h3 className="font-display text-sm font-semibold text-ink">
                    Day-by-Day Travel Itinerary
                  </h3>
                  <div className="divide-y divide-ink/10 border border-ink/10 rounded-lg">
                    {selectedTplObj.days.map((day) => {
                      const realDate = addDays(selectedBooking.startDate, day.dayNumber - 1);
                      const hotel = state.hotels.find((h) => h.id === day.hotelId);
                      return (
                        <div key={day.dayNumber} className="p-3.5 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-semibold text-ink">
                              <span className="font-mono text-marigold-deep mr-2">
                                Day {day.dayNumber}
                              </span>
                              {day.title}
                            </div>
                            <span className="font-mono text-[11px] text-slate-ink">
                              {formatDateIN(realDate)}
                            </span>
                          </div>
                          <p className="text-slate-ink mt-1 leading-relaxed">{day.description}</p>
                          {hotel && (
                            <div className="text-[11px] text-pine font-medium mt-1.5">
                              Overnight Stay: {hotel.name}, {hotel.location}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedBooking.notes && (
                <div className="text-xs text-slate-ink pt-2 border-t border-ink/10">
                  <span className="font-semibold text-ink">Special Notes:</span> {selectedBooking.notes}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Create / Edit Booking Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-2xl my-8 overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {modalMode === 'create' ? 'Create Booking from Itinerary' : `Edit ${selectedBooking?.referenceCode}`}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {modalMode === 'create' && (
                  <div>
                    <label className="block font-medium text-ink mb-1">Customer *</label>
                    <select
                      value={customerId}
                      onChange={(e) => setCustomerId(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                    >
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block font-medium text-ink mb-1">Tour Package</label>
                  <select
                    disabled={modalMode === 'edit'}
                    value={packageId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setPackageId(id);
                      const p = packages.find((pkg) => pkg.id === id);
                      setTemplateId(p?.templates[0]?.id ?? 0);
                    }}
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg disabled:bg-paper"
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.durationDays}D/{p.durationNights}N)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-ink mb-1">Itinerary Template</label>
                  <select
                    value={templateId}
                    onChange={(e) => setTemplateId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    {(chosenPkg?.templates ?? []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-ink mb-1">Start Date *</label>
                  <input
                    required
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-medium text-ink mb-1">Adults</label>
                    <input
                      type="number"
                      min={1}
                      max={40}
                      value={adults}
                      onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-ink mb-1">Children</label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={children}
                      onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                    />
                  </div>
                </div>

                {modalMode === 'edit' && (
                  <div>
                    <label className="block font-medium text-ink mb-1">Booking Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as BookingStatus)}
                      className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Extra Charges */}
              <div className="space-y-2 pt-2 border-t border-ink/10">
                <div className="font-semibold text-ink">Ad-Hoc Extra Charges (Permits, Flights, Decor)</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={extraDesc}
                    onChange={(e) => setExtraDesc(e.target.value)}
                    placeholder="Charge description..."
                    className="flex-1 px-3 py-1.5 border border-ink/20 rounded-lg"
                  />
                  <input
                    type="number"
                    min={0}
                    value={extraAmt}
                    onChange={(e) => setExtraAmt(e.target.value)}
                    placeholder="₹ Amount"
                    className="w-28 px-3 py-1.5 font-mono border border-ink/20 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={addExtraCharge}
                    className="px-3 py-1.5 rounded-lg border border-ink/20 font-medium hover:bg-paper"
                  >
                    Add
                  </button>
                </div>
                {extraCharges.length > 0 && (
                  <div className="space-y-1">
                    {extraCharges.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between px-3 py-1.5 bg-paper rounded-lg"
                      >
                        <span>{ex.description}</span>
                        <div className="flex items-center gap-2 font-mono">
                          <span>{formatINR(ex.amount)}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setExtraCharges(extraCharges.filter((item) => item.id !== ex.id))
                            }
                            className="text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Calculation Preview */}
              {liveCalc && (
                <div className="p-4 rounded-xl bg-paper border border-ink/12 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">Auto-Calculated Itinerary Cost</span>
                    <span className="font-mono text-[11px] text-slate-ink">
                      {formatDateIN(startDate)} → {formatDateIN(liveCalc.endDate)}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-slate-ink">
                    {liveCalc.hotelStays.map((s) => (
                      <div key={s.id} className="flex justify-between">
                        <span>
                          {s.hotelName}: {s.nights}N × {s.rooms} room{s.rooms > 1 ? 's' : ''} ×{' '}
                          {formatINR(s.ratePerNight)}
                        </span>
                        <span className="font-mono text-ink">{formatINR(s.totalCost)}</span>
                      </div>
                    ))}
                    {liveCalc.vehicleAssignments.map((v) => (
                      <div key={v.id} className="flex justify-between">
                        <span>
                          {v.vehicleType}: {v.inclusiveDays} days × {formatINR(v.ratePerDay)}
                        </span>
                        <span className="font-mono text-ink">{formatINR(v.totalCost)}</span>
                      </div>
                    ))}
                    {liveCalc.extraSubtotal > 0 && (
                      <div className="flex justify-between">
                        <span>Extra Charges</span>
                        <span className="font-mono text-ink">
                          {formatINR(liveCalc.extraSubtotal)}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-2 border-t border-ink/10 flex justify-between text-xs font-bold text-ink">
                    <span>Estimated Booking Total</span>
                    <span className="font-mono tabular-nums">{formatINR(liveCalc.totalAmount)}</span>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-ink mb-1">Booking Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  {modalMode === 'create' ? 'Confirm Booking & Auto-Link Vendors' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
