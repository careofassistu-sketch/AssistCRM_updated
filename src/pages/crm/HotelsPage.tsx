import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Power, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Hotel } from '../../types/crm';
import { formatINR } from '../../utils/calculations';

export const HotelsPage: React.FC = () => {
  const { state, activeCompany, saveHotel, toggleHotelActive } = useCrm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Hotel | null>(null);

  const [form, setForm] = useState({
    name: '',
    location: '',
    roomType: '',
    vendorPricePerNight: 3500,
    customerPricePerNight: 4500,
    maxAdultsPerRoom: 2,
    maxChildrenPerRoom: 1,
    contactPhone: '',
    isActive: true,
  });

  const hotels = useMemo(
    () => state.hotels.filter((h) => h.companyId === activeCompany.id),
    [state.hotels, activeCompany.id]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({
      name: '',
      location: '',
      roomType: 'Deluxe Room',
      vendorPricePerNight: 3500,
      customerPricePerNight: 4500,
      maxAdultsPerRoom: 2,
      maxChildrenPerRoom: 1,
      contactPhone: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (h: Hotel) => {
    setEditing(h);
    setForm({
      name: h.name,
      location: h.location,
      roomType: h.roomType,
      vendorPricePerNight: h.vendorPricePerNight,
      customerPricePerNight: h.customerPricePerNight,
      maxAdultsPerRoom: h.maxAdultsPerRoom,
      maxChildrenPerRoom: h.maxChildrenPerRoom,
      contactPhone: h.contactPhone,
      isActive: h.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.location.trim()) return;
    saveHotel({
      ...(editing ? { id: editing.id } : {}),
      ...form,
      vendorPricePerNight: Number(form.vendorPricePerNight) || 0,
      customerPricePerNight: Number(form.customerPricePerNight) || 0,
      maxAdultsPerRoom: Math.max(1, Number(form.maxAdultsPerRoom) || 2),
      maxChildrenPerRoom: Math.max(0, Number(form.maxChildrenPerRoom) || 0),
    });
    setModalOpen(false);
  };

  const marginPreview = Number(form.customerPricePerNight) - Number(form.vendorPricePerNight);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-ink max-w-2xl">
          Dual pricing tracks your vendor cost per night alongside the customer offer rate used in automatic booking and vendor-due calculations. Room capacity drives automatic room counts per group size.
        </p>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Hotel / Homestay
        </button>
      </div>

      <div className="bg-white border border-ink/12 rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[760px]">
          <thead>
            <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
              <th className="py-3 px-4 font-semibold">Property</th>
              <th className="py-3 px-4 font-semibold">Room Capacity</th>
              <th className="py-3 px-4 font-semibold text-right">Vendor Cost / Night</th>
              <th className="py-3 px-4 font-semibold text-right">Customer Rate / Night</th>
              <th className="py-3 px-4 font-semibold text-right">Margin / Night</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/8 text-xs">
            {hotels.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-ink">
                  No hotels registered for {activeCompany.name}.
                </td>
              </tr>
            ) : (
              hotels.map((h) => {
                const margin = h.customerPricePerNight - h.vendorPricePerNight;
                return (
                  <tr key={h.id} className="hover:bg-paper/40">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink">{h.name}</div>
                      <div className="text-[11px] text-slate-ink">
                        {h.location} · {h.roomType}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-ink">
                      {h.maxAdultsPerRoom}A + {h.maxChildrenPerRoom}C / room
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-ink">
                      {formatINR(h.vendorPricePerNight)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-ink">
                      {formatINR(h.customerPricePerNight)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                        margin >= 0 ? 'text-pine' : 'text-red-700'
                      }`}
                    >
                      {margin >= 0 ? '+' : ''}
                      {formatINR(margin)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[11px] font-semibold ${
                          h.isActive ? 'text-pine' : 'text-slate-ink'
                        }`}
                      >
                        {h.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(h)}
                          className="p-1.5 rounded-lg border border-ink/15 text-ink hover:bg-paper"
                          title="Edit hotel"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHotelActive(h.id)}
                          className="p-1.5 rounded-lg border border-ink/15 text-slate-ink hover:text-ink hover:bg-paper"
                          title={h.isActive ? 'Deactivate' : 'Activate'}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-lg overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editing ? 'Edit Hotel / Homestay' : 'Add Hotel / Homestay'}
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
                  <label className="block font-medium text-ink mb-1">Property Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Location *</label>
                  <input
                    required
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Room Category</label>
                  <input
                    type="text"
                    value={form.roomType}
                    onChange={(e) => setForm({ ...form, roomType: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Vendor Cost / Night (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.vendorPricePerNight}
                    onChange={(e) =>
                      setForm({ ...form, vendorPricePerNight: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Customer Offer Rate / Night (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.customerPricePerNight}
                    onChange={(e) =>
                      setForm({ ...form, customerPricePerNight: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Max Adults / Room</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={form.maxAdultsPerRoom}
                    onChange={(e) => setForm({ ...form, maxAdultsPerRoom: Number(e.target.value) })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Max Children / Room</label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={form.maxChildrenPerRoom}
                    onChange={(e) =>
                      setForm({ ...form, maxChildrenPerRoom: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-paper border border-ink/10 flex items-center justify-between">
                <span className="text-slate-ink">Estimated Margin per Room-Night</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    marginPreview >= 0 ? 'text-pine' : 'text-red-700'
                  }`}
                >
                  {marginPreview >= 0 ? '+' : ''}
                  {formatINR(marginPreview)}
                </span>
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
                  Save Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
