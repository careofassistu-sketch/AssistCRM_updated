import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { BookingRequestStatus } from '../../types/crm';
import { formatDateIN, formatDateTimeIN, formatINR } from '../../utils/calculations';

const STATUS_TABS: { value: BookingRequestStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'converted', label: 'Converted' },
  { value: 'closed', label: 'Closed' },
];

export const BookingRequestsPage: React.FC = () => {
  const {
    state,
    activeCompany,
    updateBookingRequestStatus,
    convertBookingRequestToLead,
  } = useCrm();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<BookingRequestStatus | 'all'>('all');

  const requests = useMemo(
    () => state.bookingRequests.filter((r) => r.companyId === activeCompany.id),
    [state.bookingRequests, activeCompany.id]
  );

  const filtered = useMemo(
    () => (filter === 'all' ? requests : requests.filter((r) => r.status === filter)),
    [requests, filter]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto">
          {STATUS_TABS.map((t) => {
            const count =
              t.value === 'all'
                ? requests.length
                : requests.filter((r) => r.status === t.value).length;
            const active = filter === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setFilter(t.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'bg-ink text-white'
                    : 'bg-white border border-ink/12 text-slate-ink hover:text-ink'
                }`}
              >
                {t.label} <span className="font-mono tabular-nums opacity-75 ml-1">{count}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navigate('/marketplace')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-ink/15 bg-white text-xs font-semibold text-ink hover:bg-paper"
        >
          <Compass className="w-3.5 h-3.5 text-marigold-deep" />
          Submit Test Request in Marketplace PWA
        </button>
      </div>

      <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
              <th className="py-3 px-4 font-semibold">Traveler</th>
              <th className="py-3 px-4 font-semibold">Package & Template</th>
              <th className="py-3 px-4 font-semibold">Dates & Pax</th>
              <th className="py-3 px-4 font-semibold text-right">Est. Total</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Workflow</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/8 text-xs">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-ink">
                  No marketplace booking requests in this status. Requests submitted in the Tour Marketplace PWA appear here instantly.
                </td>
              </tr>
            ) : (
              filtered.map((req) => (
                <tr key={req.id} className="hover:bg-paper/40">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{req.travelerName}</div>
                    <div className="font-mono text-[11px] text-slate-ink">
                      {req.travelerPhone} · {req.travelerEmail}
                    </div>
                    <div className="text-[11px] text-slate-ink mt-0.5">
                      Received {formatDateTimeIN(req.createdAt)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{req.packageName}</div>
                    <div className="text-[11px] text-slate-ink">
                      {req.destination} · {req.templateName}
                    </div>
                    {req.notes && (
                      <div className="text-[11px] text-slate-ink mt-0.5 line-clamp-1">
                        “{req.notes}”
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-ink">
                    <div>{formatDateIN(req.startDate)}</div>
                    <div className="text-[11px]">
                      {req.adults} Adult{req.adults > 1 ? 's' : ''}
                      {req.children > 0 ? `, ${req.children} Child` : ''}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-ink tabular-nums">
                    {formatINR(req.estimatedTotal)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={req.status}
                      onChange={(e) =>
                        updateBookingRequestStatus(req.id, e.target.value as BookingRequestStatus)
                      }
                      className="px-2 py-1 text-xs bg-white border border-ink/20 rounded-lg capitalize"
                    >
                      <option value="open">Open</option>
                      <option value="contacted">Contacted</option>
                      <option value="converted">Converted</option>
                      <option value="closed">Closed</option>
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {req.status !== 'converted' ? (
                      <button
                        type="button"
                        onClick={() => {
                          convertBookingRequestToLead(req.id);
                          navigate('/crm/leads');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-pine text-white text-[11px] font-semibold hover:bg-pine/90"
                      >
                        Convert to Lead
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-pine">Synced to Leads</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
