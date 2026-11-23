import React, { useMemo, useState } from 'react';
import { useCrm } from '../../context/CrmContext';
import { formatDateIN, formatINR } from '../../utils/calculations';

export const ReportsPage: React.FC = () => {
  const { state, activeCompany } = useCrm();

  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  const bookings = useMemo(
    () => state.bookings.filter((b) => b.companyId === activeCompany.id),
    [state.bookings, activeCompany.id]
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const created = b.createdAt.slice(0, 10);
      if (fromDate && created < fromDate) return false;
      if (toDate && created > toDate) return false;
      return true;
    });
  }, [bookings, fromDate, toDate]);

  const bills = useMemo(
    () => state.bills.filter((b) => b.companyId === activeCompany.id),
    [state.bills, activeCompany.id]
  );

  const vendorDues = useMemo(
    () => state.vendorPayments.filter((v) => v.companyId === activeCompany.id),
    [state.vendorPayments, activeCompany.id]
  );

  const bookingRows = useMemo(() => {
    return filteredBookings.map((b) => {
      const customer = state.customers.find((c) => c.id === b.customerId);
      const bBills = bills.filter((bill) => bill.bookingId === b.id);
      const billed = bBills.reduce((s, bill) => s + bill.finalTotal, 0) || b.totalAmount;
      const collected = bBills.reduce(
        (s, bill) => s + bill.payments.reduce((ps, p) => ps + p.amount, 0),
        0
      );
      const bVendors = vendorDues.filter((v) => v.bookingId === b.id);
      const vendorOwed = bVendors.reduce((s, v) => s + v.amountOwed, 0);
      const vendorPaid = bVendors.reduce((s, v) => s + v.amountPaid, 0);

      // Compute true underlying vendor cost reference using hotel/vehicle vendorPrice when available
      const hotelVendorCost = b.hotelStays.reduce((sum, st) => {
        const h = state.hotels.find((item) => item.id === st.hotelId);
        const rate = h ? h.vendorPricePerNight : st.ratePerNight;
        return sum + st.nights * st.rooms * rate;
      }, 0);
      const vehicleVendorCost = b.vehicleAssignments.reduce((sum, va) => {
        const v = state.vehicles.find((item) => item.id === va.vehicleId);
        const rate = v ? v.vendorPricePerDay : va.ratePerDay;
        return sum + va.inclusiveDays * rate;
      }, 0);
      const estimatedCost = hotelVendorCost + vehicleVendorCost;
      const estimatedProfit = billed - estimatedCost;

      return {
        booking: b,
        customerName: customer?.name ?? 'Customer',
        billed,
        collected,
        outstanding: Math.max(0, billed - collected),
        vendorOwed,
        vendorPaid,
        estimatedProfit,
      };
    });
  }, [filteredBookings, bills, vendorDues, state.customers, state.hotels, state.vehicles]);

  const totals = useMemo(() => {
    return bookingRows.reduce(
      (acc, r) => ({
        billed: acc.billed + r.billed,
        collected: acc.collected + r.collected,
        outstanding: acc.outstanding + r.outstanding,
        vendorOwed: acc.vendorOwed + r.vendorOwed,
        vendorPaid: acc.vendorPaid + r.vendorPaid,
        estimatedProfit: acc.estimatedProfit + r.estimatedProfit,
      }),
      { billed: 0, collected: 0, outstanding: 0, vendorOwed: 0, vendorPaid: 0, estimatedProfit: 0 }
    );
  }, [bookingRows]);

  const allTimeVendorSummary = useMemo(() => {
    const map = new Map<string, { vendorName: string; type: string; owed: number; paid: number }>();
    vendorDues.forEach((d) => {
      const key = `${d.vendorName}__${d.type}`;
      const existing = map.get(key) ?? {
        vendorName: d.vendorName,
        type: d.type,
        owed: 0,
        paid: 0,
      };
      existing.owed += d.amountOwed;
      existing.paid += d.amountPaid;
      map.set(key, existing);
    });
    return Array.from(map.values()).sort((a, b) => b.owed - b.paid - (a.owed - a.paid));
  }, [vendorDues]);

  return (
    <div className="space-y-6">
      {/* Date Range Filter */}
      <div className="bg-white border border-ink/12 rounded-xl p-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-3 text-xs">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-slate-ink mb-1">
              From Booking Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-1.5 font-mono border border-ink/20 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-slate-ink mb-1">
              To Booking Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-1.5 font-mono border border-ink/20 rounded-lg"
            />
          </div>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
              className="px-3 py-1.5 rounded-lg border border-ink/15 text-ink hover:bg-paper"
            >
              Clear Filter
            </button>
          )}
        </div>
        <div className="text-xs text-slate-ink">
          Showing <span className="font-mono font-semibold text-ink">{bookingRows.length}</span>{' '}
          booking{bookingRows.length === 1 ? '' : 's'} for {activeCompany.name}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Total Billed</div>
          <div className="font-mono text-xl font-bold text-ink tabular-nums mt-1">
            {formatINR(totals.billed)}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Collected</div>
          <div className="font-mono text-xl font-bold text-pine tabular-nums mt-1">
            {formatINR(totals.collected)}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Customer Due</div>
          <div className="font-mono text-xl font-bold text-marigold-deep tabular-nums mt-1">
            {formatINR(totals.outstanding)}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Vendor Payable</div>
          <div className="font-mono text-xl font-bold text-ink tabular-nums mt-1">
            {formatINR(Math.max(0, totals.vendorOwed - totals.vendorPaid))}
          </div>
        </div>
        <div className="bg-white border border-ink/12 rounded-xl p-4 col-span-2 lg:col-span-1">
          <div className="text-[11px] uppercase tracking-wider text-slate-ink">Est. Margin</div>
          <div
            className={`font-mono text-xl font-bold tabular-nums mt-1 ${
              totals.estimatedProfit >= 0 ? 'text-pine' : 'text-red-700'
            }`}
          >
            {formatINR(totals.estimatedProfit)}
          </div>
        </div>
      </div>

      {/* Per-Booking P&L Breakdown */}
      <div className="bg-white border border-ink/12 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-ink/10">
          <h2 className="font-display text-base font-semibold text-ink">
            Per-Booking Financial Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px] text-xs">
            <thead>
              <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                <th className="py-2.5 px-4 font-semibold">Booking</th>
                <th className="py-2.5 px-4 font-semibold">Travel Dates</th>
                <th className="py-2.5 px-4 font-semibold text-right">Billed</th>
                <th className="py-2.5 px-4 font-semibold text-right">Collected</th>
                <th className="py-2.5 px-4 font-semibold text-right">Customer Due</th>
                <th className="py-2.5 px-4 font-semibold text-right">Vendor Paid / Owed</th>
                <th className="py-2.5 px-4 font-semibold text-right">Est. Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {bookingRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-ink">
                    No bookings in the selected date window.
                  </td>
                </tr>
              ) : (
                bookingRows.map((row) => (
                  <tr key={row.booking.id} className="hover:bg-paper/40">
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-ink">
                        {row.booking.referenceCode}
                      </div>
                      <div className="text-[11px] text-slate-ink">
                        {row.customerName} · {row.booking.destination}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-ink">
                      {formatDateIN(row.booking.startDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-ink">
                      {formatINR(row.billed)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-pine">
                      {formatINR(row.collected)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-marigold-deep">
                      {formatINR(row.outstanding)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-ink">
                      {formatINR(row.vendorPaid)} / {formatINR(row.vendorOwed)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        row.estimatedProfit >= 0 ? 'text-pine' : 'text-red-700'
                      }`}
                    >
                      {formatINR(row.estimatedProfit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* All-Time Vendor Payment Status */}
      <div className="bg-white border border-ink/12 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-ink/10">
          <h2 className="font-display text-base font-semibold text-ink">
            All-Time Vendor Settlement Status
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px] text-xs">
            <thead>
              <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                <th className="py-2.5 px-4 font-semibold">Vendor</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold text-right">Total Owed</th>
                <th className="py-2.5 px-4 font-semibold text-right">Total Paid</th>
                <th className="py-2.5 px-4 font-semibold text-right">Pending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {allTimeVendorSummary.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-ink">
                    No vendor payment records yet.
                  </td>
                </tr>
              ) : (
                allTimeVendorSummary.map((v) => {
                  const bal = Math.max(0, v.owed - v.paid);
                  return (
                    <tr key={`${v.vendorName}-${v.type}`} className="hover:bg-paper/40">
                      <td className="py-3 px-4 font-semibold text-ink">{v.vendorName}</td>
                      <td className="py-3 px-4 capitalize text-slate-ink">{v.type}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {formatINR(v.owed)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-pine">
                        {formatINR(v.paid)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                          bal === 0 ? 'text-pine' : 'text-marigold-deep'
                        }`}
                      >
                        {bal === 0 ? 'Settled' : formatINR(bal)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
