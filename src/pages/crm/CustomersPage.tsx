import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Edit3, Plus, Search, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Customer } from '../../types/crm';
import { formatDateIN, formatINR } from '../../utils/calculations';

export const CustomersPage: React.FC = () => {
  const { state, activeCompany, createCustomer, updateCustomer } = useCrm();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    alternatePhone: '',
    email: '',
    address: '',
    reference: '',
    notes: '',
  });

  const companyCustomers = useMemo(
    () => state.customers.filter((c) => c.companyId === activeCompany.id),
    [state.customers, activeCompany.id]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companyCustomers;
    return companyCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q) ||
        (c.address ?? '').toLowerCase().includes(q)
    );
  }, [companyCustomers, search]);

  const selected =
    companyCustomers.find((c) => c.id === selectedId) ?? filtered[0] ?? companyCustomers[0];

  const customerBookings = useMemo(
    () =>
      selected
        ? state.bookings.filter(
            (b) => b.companyId === activeCompany.id && b.customerId === selected.id
          )
        : [],
    [state.bookings, activeCompany.id, selected]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      phone: '',
      alternatePhone: '',
      email: '',
      address: '',
      reference: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      name: c.name,
      phone: c.phone,
      alternatePhone: c.alternatePhone ?? '',
      email: c.email ?? '',
      address: c.address ?? '',
      reference: c.reference ?? '',
      notes: c.notes ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    if (editing) {
      updateCustomer(editing.id, form);
      setSelectedId(editing.id);
    } else {
      const created = createCustomer(form);
      setSelectedId(created.id);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative sm:w-80">
          <Search className="w-4 h-4 text-slate-ink absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, phone, city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
          />
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-6 bg-white border border-ink/12 rounded-xl overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                <th className="py-2.5 px-4 font-semibold">Customer</th>
                <th className="py-2.5 px-4 font-semibold">Phone</th>
                <th className="py-2.5 px-4 font-semibold text-right">Bookings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-8 text-center text-slate-ink">
                    No customers found. Convert a lead or add a customer manually.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const bCount = state.bookings.filter((b) => b.customerId === c.id).length;
                  const active = selected?.id === c.id;
                  return (
                    <tr
                      key={c.id}
                      onClick={() => setSelectedId(c.id)}
                      className={`cursor-pointer transition-colors ${
                        active ? 'bg-paper-warm/70' : 'hover:bg-paper/50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">{c.name}</div>
                        <div className="text-[11px] text-slate-ink">
                          {c.email || c.address || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-ink">
                        {c.phone}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-ink">
                        {bCount}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="xl:col-span-6 bg-white border border-ink/12 rounded-xl p-5 space-y-5">
          {!selected ? (
            <p className="text-xs text-slate-ink">Select a customer to view profile and trip history.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-ink/10">
                <div>
                  <h2 className="font-display text-lg font-semibold text-ink">{selected.name}</h2>
                  <div className="text-xs font-mono tabular-nums text-slate-ink mt-0.5">
                    {selected.phone}
                    {selected.alternatePhone ? ` / ${selected.alternatePhone}` : ''}
                  </div>
                  {selected.email && (
                    <div className="text-xs text-slate-ink mt-0.5">{selected.email}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/crm/bookings')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-medium hover:bg-ink-soft"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    New Booking
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Address</div>
                  <div className="mt-0.5 text-ink">{selected.address || '—'}</div>
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Reference / Source</div>
                  <div className="mt-0.5 text-ink">{selected.reference || 'Direct'}</div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-[11px] uppercase tracking-wider text-slate-ink">Traveler Preferences & Notes</div>
                  <div className="mt-0.5 text-ink">{selected.notes || 'No notes recorded.'}</div>
                </div>
              </div>

              <div className="pt-4 border-t border-ink/10">
                <div className="text-xs font-semibold text-ink mb-3">
                  Booking History ({customerBookings.length})
                </div>
                {customerBookings.length === 0 ? (
                  <p className="text-xs text-slate-ink">No bookings created for this customer yet.</p>
                ) : (
                  <div className="divide-y divide-ink/8 border border-ink/10 rounded-lg">
                    {customerBookings.map((b) => (
                      <div key={b.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-ink">
                            {b.referenceCode} · {b.packageName}
                          </div>
                          <div className="text-[11px] text-slate-ink mt-0.5">
                            {formatDateIN(b.startDate)} → {formatDateIN(b.endDate)} · {b.adults}A
                            {b.children ? `, ${b.children}C` : ''} · {b.templateName}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="font-semibold text-ink">{formatINR(b.totalAmount)}</div>
                          <div className="text-[11px] capitalize text-pine">{b.status}</div>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editing ? 'Edit Customer' : 'Add Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Primary Phone *</label>
                  <input
                    required
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Alternate Phone</label>
                  <input
                    type="tel"
                    value={form.alternatePhone}
                    onChange={(e) => setForm({ ...form, alternatePhone: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Reference</label>
                  <input
                    type="text"
                    value={form.reference}
                    onChange={(e) => setForm({ ...form, reference: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium text-ink hover:bg-paper"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
