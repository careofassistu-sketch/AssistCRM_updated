import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Power, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { TransportAgent, Vehicle } from '../../types/crm';
import { formatINR } from '../../utils/calculations';

export const TransportPage: React.FC = () => {
  const { state, activeCompany, saveTransportAgent, saveVehicle, toggleVehicleActive } = useCrm();

  const agents = useMemo(
    () => state.transportAgents.filter((a) => a.companyId === activeCompany.id),
    [state.transportAgents, activeCompany.id]
  );

  const [selectedAgentId, setSelectedAgentId] = useState<number | null>(null);
  const selectedAgent = agents.find((a) => a.id === selectedAgentId) ?? agents[0];

  const agentVehicles = useMemo(
    () =>
      selectedAgent
        ? state.vehicles.filter(
            (v) => v.companyId === activeCompany.id && v.agentId === selectedAgent.id
          )
        : [],
    [state.vehicles, activeCompany.id, selectedAgent]
  );

  // Agent modal
  const [agentModal, setAgentModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState<TransportAgent | null>(null);
  const [agentForm, setAgentForm] = useState({ name: '', phone: '', city: '', notes: '', isActive: true });

  // Vehicle modal
  const [vehicleModal, setVehicleModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    vehicleType: 'Toyota Innova Crysta',
    vehicleNumber: '',
    seatCapacity: 6,
    vendorPricePerDay: 4000,
    customerPricePerDay: 5000,
    isActive: true,
  });

  const openAddAgent = () => {
    setEditingAgent(null);
    setAgentForm({ name: '', phone: '', city: '', notes: '', isActive: true });
    setAgentModal(true);
  };

  const openEditAgent = (a: TransportAgent) => {
    setEditingAgent(a);
    setAgentForm({ name: a.name, phone: a.phone, city: a.city, notes: a.notes ?? '', isActive: a.isActive });
    setAgentModal(true);
  };

  const handleSaveAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!agentForm.name.trim()) return;
    saveTransportAgent({ ...(editingAgent ? { id: editingAgent.id } : {}), ...agentForm });
    setAgentModal(false);
  };

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVehicleForm({
      vehicleType: 'Toyota Innova Crysta',
      vehicleNumber: '',
      seatCapacity: 6,
      vendorPricePerDay: 4000,
      customerPricePerDay: 5000,
      isActive: true,
    });
    setVehicleModal(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    setEditingVehicle(v);
    setVehicleForm({
      vehicleType: v.vehicleType,
      vehicleNumber: v.vehicleNumber,
      seatCapacity: v.seatCapacity,
      vendorPricePerDay: v.vendorPricePerDay,
      customerPricePerDay: v.customerPricePerDay,
      isActive: v.isActive,
    });
    setVehicleModal(true);
  };

  const handleSaveVehicle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !vehicleForm.vehicleType.trim()) return;
    saveVehicle({
      ...(editingVehicle ? { id: editingVehicle.id } : {}),
      agentId: selectedAgent.id,
      ...vehicleForm,
      seatCapacity: Math.max(1, Number(vehicleForm.seatCapacity) || 4),
      vendorPricePerDay: Number(vehicleForm.vendorPricePerDay) || 0,
      customerPricePerDay: Number(vehicleForm.customerPricePerDay) || 0,
    });
    setVehicleModal(false);
  };

  const vMargin = Number(vehicleForm.customerPricePerDay) - Number(vehicleForm.vendorPricePerDay);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Transport Agents */}
        <div className="xl:col-span-4 bg-white border border-ink/12 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-ink/10 flex items-center justify-between">
            <span className="text-xs font-semibold text-ink">
              Transport Agents ({agents.length})
            </span>
            <button
              type="button"
              onClick={openAddAgent}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-[11px] font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Agent
            </button>
          </div>
          <div className="divide-y divide-ink/8">
            {agents.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-ink">
                No transport agents added yet.
              </div>
            ) : (
              agents.map((a) => {
                const count = state.vehicles.filter((v) => v.agentId === a.id).length;
                const active = selectedAgent?.id === a.id;
                return (
                  <div
                    key={a.id}
                    onClick={() => setSelectedAgentId(a.id)}
                    className={`px-4 py-3.5 cursor-pointer flex items-start justify-between gap-2 transition-colors ${
                      active ? 'bg-paper-warm/70' : 'hover:bg-paper/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink truncate">{a.name}</div>
                      <div className="text-[11px] text-slate-ink font-mono tabular-nums mt-0.5">
                        {a.city} · {a.phone}
                      </div>
                      <div className="text-[11px] text-slate-ink mt-1">
                        {count} vehicle{count === 1 ? '' : 's'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditAgent(a);
                      }}
                      className="p-1.5 rounded-lg border border-ink/15 text-slate-ink hover:text-ink hover:bg-white"
                      title="Edit agent"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Vehicles scoped to selected agent */}
        <div className="xl:col-span-8 bg-white border border-ink/12 rounded-xl overflow-hidden">
          {!selectedAgent ? (
            <div className="p-8 text-center text-xs text-slate-ink">
              Select a transport agent to manage their vehicles and daily rates.
            </div>
          ) : (
            <>
              <div className="px-5 py-4 border-b border-ink/10 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">
                    {selectedAgent.name} — Fleet
                  </h2>
                  <p className="text-xs text-slate-ink mt-0.5">
                    {selectedAgent.city} · {selectedAgent.phone}
                    {selectedAgent.notes ? ` · ${selectedAgent.notes}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddVehicle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink-soft"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Vehicle
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[600px]">
                  <thead>
                    <tr className="border-b border-ink/10 bg-paper/60 text-[11px] uppercase tracking-wider text-slate-ink">
                      <th className="py-2.5 px-4 font-semibold">Vehicle</th>
                      <th className="py-2.5 px-4 font-semibold">Seats</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Vendor / Day</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Customer / Day</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Margin</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/8 text-xs">
                    {agentVehicles.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-ink">
                          No vehicles registered under {selectedAgent.name}.
                        </td>
                      </tr>
                    ) : (
                      agentVehicles.map((v) => {
                        const margin = v.customerPricePerDay - v.vendorPricePerDay;
                        return (
                          <tr key={v.id} className="hover:bg-paper/40">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-ink">{v.vehicleType}</div>
                              <div className="text-[11px] font-mono text-slate-ink">
                                {v.vehicleNumber || 'Unassigned plate'} ·{' '}
                                {v.isActive ? 'Active' : 'Inactive'}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono tabular-nums text-slate-ink">
                              {v.seatCapacity}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-ink">
                              {formatINR(v.vendorPricePerDay)}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-ink">
                              {formatINR(v.customerPricePerDay)}
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-mono tabular-nums font-semibold ${
                                margin >= 0 ? 'text-pine' : 'text-red-700'
                              }`}
                            >
                              {margin >= 0 ? '+' : ''}
                              {formatINR(margin)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openEditVehicle(v)}
                                  className="p-1.5 rounded-lg border border-ink/15 text-ink hover:bg-paper"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleVehicleActive(v.id)}
                                  className="p-1.5 rounded-lg border border-ink/15 text-slate-ink hover:text-ink hover:bg-paper"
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
            </>
          )}
        </div>
      </div>

      {/* Agent Modal */}
      {agentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingAgent ? 'Edit Transport Agent' : 'Add Transport Agent'}
              </h3>
              <button
                type="button"
                onClick={() => setAgentModal(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAgent} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-ink mb-1">Agency / Operator Name *</label>
                <input
                  required
                  type="text"
                  value={agentForm.name}
                  onChange={(e) => setAgentForm({ ...agentForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Phone</label>
                  <input
                    type="tel"
                    value={agentForm.phone}
                    onChange={(e) => setAgentForm({ ...agentForm, phone: e.target.value })}
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Base City</label>
                  <input
                    type="text"
                    value={agentForm.city}
                    onChange={(e) => setAgentForm({ ...agentForm, city: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={agentForm.notes}
                  onChange={(e) => setAgentForm({ ...agentForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAgentModal(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Agent
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vehicle Modal */}
      {vehicleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingVehicle ? 'Edit Vehicle' : 'Add Vehicle'}
              </h3>
              <button
                type="button"
                onClick={() => setVehicleModal(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveVehicle} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-ink mb-1">Vehicle Type *</label>
                <input
                  required
                  type="text"
                  value={vehicleForm.vehicleType}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, vehicleType: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Registration Number</label>
                  <input
                    type="text"
                    value={vehicleForm.vehicleNumber}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, vehicleNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Seat Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={vehicleForm.seatCapacity}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, seatCapacity: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Vendor Cost / Day (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={vehicleForm.vendorPricePerDay}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, vendorPricePerDay: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Customer Rate / Day (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={vehicleForm.customerPricePerDay}
                    onChange={(e) =>
                      setVehicleForm({ ...vehicleForm, customerPricePerDay: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
              </div>
              <div className="p-3 rounded-lg bg-paper border border-ink/10 flex items-center justify-between">
                <span className="text-slate-ink">Estimated Daily Margin</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    vMargin >= 0 ? 'text-pine' : 'text-red-700'
                  }`}
                >
                  {vMargin >= 0 ? '+' : ''}
                  {formatINR(vMargin)}
                </span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVehicleModal(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
