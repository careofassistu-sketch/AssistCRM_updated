import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCheck,
  Clock,
  FileText,
  Package,
  Plus,
  Search,
  Send,
  UserCheck,
  X,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { Lead, LeadStatus } from '../../types/crm';
import { formatDateIN, formatDateTimeIN, formatINR, isWithin24Hours } from '../../utils/calculations';

const STATUS_OPTIONS: { value: LeadStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
];

const META_TEMPLATES = [
  {
    name: 'welcome_travel_enquiry',
    label: 'Welcome Travel Enquiry',
    preview: (name: string, dest: string) =>
      `Namaste ${name}! Thank you for enquiring about ${dest}. Reply to this message with your preferred dates and group size so we can send a tailored itinerary.`,
  },
  {
    name: 'itinerary_followup_reminder',
    label: 'Itinerary Follow-Up',
    preview: (name: string, dest: string) =>
      `Hi ${name}, checking in on your ${dest} travel plan. Our hotel rates for this season are filling quickly — reply YES to lock your quote.`,
  },
  {
    name: 'payment_schedule_update',
    label: 'Payment / EMI Reminder',
    preview: (name: string, dest: string) =>
      `Hello ${name}, your ${dest} booking schedule is ready. Reply here if you would like us to share the updated invoice and UPI details.`,
  },
];

const STATUS_TEXT_COLOR: Record<LeadStatus, string> = {
  new: 'text-marigold-deep',
  contacted: 'text-ink-soft',
  quoted: 'text-amber-700',
  converted: 'text-pine',
  lost: 'text-red-700',
};

export const LeadsPage: React.FC = () => {
  const { state, activeCompany, userCan, createLead, updateLead, sendWhatsAppMessage } = useCrm();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);

  // Add Lead Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDestination, setNewDestination] = useState('');
  const [newTravelDates, setNewTravelDates] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Composer state
  const [composerTab, setComposerTab] = useState<'reply' | 'template' | 'package'>('reply');
  const [replyText, setReplyText] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState(META_TEMPLATES[0].name);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');

  const companyLeads = useMemo(
    () => state.leads.filter((l) => l.companyId === activeCompany.id),
    [state.leads, activeCompany.id]
  );

  const companyPackages = useMemo(
    () => state.packages.filter((p) => p.companyId === activeCompany.id),
    [state.packages, activeCompany.id]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companyLeads.filter((lead) => {
      if (statusFilter !== 'all' && lead.status !== statusFilter) return false;
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        lead.destination.toLowerCase().includes(q) ||
        lead.source.toLowerCase().includes(q)
      );
    });
  }, [companyLeads, statusFilter, search]);

  const selectedLead: Lead | undefined = useMemo(() => {
    if (selectedLeadId) {
      const found = companyLeads.find((l) => l.id === selectedLeadId);
      if (found) return found;
    }
    return filteredLeads[0] ?? companyLeads[0];
  }, [selectedLeadId, companyLeads, filteredLeads]);

  const within24h = selectedLead ? isWithin24Hours(selectedLead.lastInboundAt) : false;
  const canManage = userCan('leads.manage');

  const handleCreateLead = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!newName.trim() || !newPhone.trim()) {
      setFormError('Name and phone number are required.');
      return;
    }
    const res = createLead({
      name: newName,
      phone: newPhone,
      email: newEmail,
      destination: newDestination || 'General Enquiry',
      travelDates: newTravelDates,
      source: 'manual',
      notes: newNotes,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Could not create lead.');
      return;
    }
    setShowAddModal(false);
    setNewName('');
    setNewPhone('');
    setNewEmail('');
    setNewDestination('');
    setNewTravelDates('');
    setNewNotes('');
    if (res.lead) setSelectedLeadId(res.lead.id);
  };

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !replyText.trim() || !canManage) return;
    sendWhatsAppMessage(selectedLead.id, {
      direction: 'outbound',
      type: 'text',
      body: replyText.trim(),
    });
    setReplyText('');
  };

  const handleSendTemplate = () => {
    if (!selectedLead || !canManage) return;
    const tpl = META_TEMPLATES.find((t) => t.name === selectedTemplate) ?? META_TEMPLATES[0];
    sendWhatsAppMessage(selectedLead.id, {
      direction: 'outbound',
      type: 'template',
      templateName: tpl.name,
      body: tpl.preview(selectedLead.name, selectedLead.destination),
    });
  };

  const chosenPkg =
    companyPackages.find((p) => String(p.id) === selectedPackageId) ?? companyPackages[0];

  const packagePreviewText = chosenPkg
    ? `${chosenPkg.name} (${chosenPkg.durationDays}D/${chosenPkg.durationNights}N — ${chosenPkg.destination})\nStarting from ${formatINR(chosenPkg.publicPriceAdult)} per adult.\n${chosenPkg.summary}\nTemplates available: ${chosenPkg.templates.map((t) => t.name).join(', ')}.`
    : '';

  const handleSharePackage = () => {
    if (!selectedLead || !chosenPkg || !canManage) return;
    sendWhatsAppMessage(selectedLead.id, {
      direction: 'outbound',
      type: 'package',
      packageName: chosenPkg.name,
      body: packagePreviewText,
    });
  };

  return (
    <div className="space-y-5">
      {/* Top Filter & Action Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {STATUS_OPTIONS.map((opt) => {
            const count =
              opt.value === 'all'
                ? companyLeads.length
                : companyLeads.filter((l) => l.status === opt.value).length;
            const active = statusFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-ink text-white'
                    : 'bg-white border border-ink/10 text-slate-ink hover:text-ink hover:border-ink/25'
                }`}
              >
                {opt.label}{' '}
                <span className="font-mono tabular-nums opacity-75 ml-1">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-ink absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, phone, destination..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
            />
          </div>
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Leads List */}
        <div className="xl:col-span-5 bg-white border border-ink/12 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-ink/10 flex items-center justify-between text-xs text-slate-ink">
            <span className="font-semibold text-ink">
              Enquiries ({filteredLeads.length})
            </span>
            <span>Sorted by newest</span>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-ink">No matching leads</p>
              <p className="text-xs text-slate-ink mt-1">
                Try clearing filters or add a manual lead.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-ink/8 max-h-[680px] overflow-y-auto">
              {filteredLeads.map((lead) => {
                const isSelected = selectedLead?.id === lead.id;
                const lastMsg = lead.messages[lead.messages.length - 1];
                const open24h = isWithin24Hours(lead.lastInboundAt);
                return (
                  <button
                    key={lead.id}
                    type="button"
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`w-full text-left px-4 py-3.5 transition-colors ${
                      isSelected ? 'bg-paper-warm/70' : 'hover:bg-paper/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-ink truncate">
                          {lead.name}
                        </div>
                        <div className="text-xs text-slate-ink font-mono tabular-nums mt-0.5">
                          {lead.phone} · {lead.destination}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-[11px] font-semibold uppercase tracking-wide ${STATUS_TEXT_COLOR[lead.status]}`}>
                          {lead.status}
                        </div>
                        <div className="text-[11px] text-slate-ink mt-0.5 capitalize">
                          {lead.source}
                        </div>
                      </div>
                    </div>
                    {lastMsg && (
                      <p className="text-xs text-slate-ink line-clamp-1 mt-2">
                        {lastMsg.direction === 'outbound' ? 'You: ' : ''}
                        {lastMsg.body}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] text-slate-ink mt-2">
                      <span>Follow-up: {formatDateIN(lead.followUpDate)}</span>
                      <span className={open24h ? 'text-pine font-medium' : 'text-amber-700'}>
                        {open24h ? '24h WA Window Open' : 'Template Required'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Conversation & Lead Details */}
        <div className="xl:col-span-7 bg-white border border-ink/12 rounded-xl overflow-hidden">
          {!selectedLead ? (
            <div className="p-10 text-center text-sm text-slate-ink">
              Select a lead to open their WhatsApp conversation and follow-up controls.
            </div>
          ) : (
            <div className="flex flex-col">
              {/* Lead Header & Controls */}
              <div className="p-4 lg:p-5 border-b border-ink/10 bg-paper/50 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-ink">
                        {selectedLead.name}
                      </h2>
                      <span className="text-xs text-slate-ink">
                        · {selectedLead.source.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-xs text-slate-ink font-mono tabular-nums mt-0.5">
                      {selectedLead.phone}
                      {selectedLead.email ? ` · ${selectedLead.email}` : ''}
                    </div>
                    <div className="text-xs text-ink mt-1">
                      Destination: <span className="font-medium">{selectedLead.destination}</span>
                      {selectedLead.travelDates ? ` · ${selectedLead.travelDates}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={!canManage}
                      value={selectedLead.status}
                      onChange={(e) =>
                        updateLead(selectedLead.id, { status: e.target.value as LeadStatus })
                      }
                      className="text-xs font-medium bg-white border border-ink/20 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-marigold"
                    >
                      <option value="new">Status: New</option>
                      <option value="contacted">Status: Contacted</option>
                      <option value="quoted">Status: Quoted</option>
                      <option value="converted">Status: Converted</option>
                      <option value="lost">Status: Lost</option>
                    </select>

                    {selectedLead.customerId ? (
                      <button
                        type="button"
                        onClick={() => navigate('/crm/bookings')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Customer Linked · Create Booking
                      </button>
                    ) : (
                      canManage && (
                        <button
                          type="button"
                          onClick={() => updateLead(selectedLead.id, { status: 'converted' })}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-pine text-pine text-xs font-medium hover:bg-pine hover:text-white transition-colors"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Convert to Customer
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Inline Notes & Follow-Up */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-ink/8">
                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-medium text-slate-ink mb-1">
                      Internal Sales Notes
                    </label>
                    <input
                      type="text"
                      disabled={!canManage}
                      value={selectedLead.notes}
                      onChange={(e) => updateLead(selectedLead.id, { notes: e.target.value })}
                      placeholder="Add call summary, budget, room preference..."
                      className="w-full px-3 py-1.5 text-xs bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-ink mb-1">
                      Next Follow-Up Date
                    </label>
                    <input
                      type="date"
                      disabled={!canManage}
                      value={selectedLead.followUpDate}
                      onChange={(e) =>
                        updateLead(selectedLead.id, { followUpDate: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
                    />
                  </div>
                </div>
              </div>

              {/* Meta Cloud API 24-Hour Window Indicator */}
              {!within24h && (
                <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>
                    Meta WhatsApp 24-hour customer care window has closed. Send an approved{' '}
                    <button
                      type="button"
                      onClick={() => setComposerTab('template')}
                      className="underline font-semibold"
                    >
                      Template Message
                    </button>{' '}
                    to reopen the conversation.
                  </span>
                </div>
              )}

              {/* WhatsApp Message Thread */}
              <div className="p-4 lg:p-5 bg-paper/40 space-y-3 min-h-[260px] max-h-[360px] overflow-y-auto">
                {selectedLead.messages.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-ink">
                    No WhatsApp messages logged yet. Send a template or share a tour package below.
                  </div>
                ) : (
                  selectedLead.messages.map((m) => {
                    const outbound = m.direction === 'outbound';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${outbound ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                            outbound
                              ? 'bg-ink text-white border-ink'
                              : 'bg-white text-ink border-ink/12'
                          }`}
                        >
                          {m.type === 'template' && (
                            <div className="text-[10px] uppercase tracking-wider text-marigold font-semibold mb-1">
                              Meta Template · {m.templateName}
                            </div>
                          )}
                          {m.type === 'package' && (
                            <div className="text-[10px] uppercase tracking-wider text-marigold font-semibold mb-1 flex items-center gap-1">
                              <Package className="w-3 h-3" />
                              Tour Package Shared
                            </div>
                          )}
                          <p className="whitespace-pre-line">{m.body}</p>
                          <div
                            className={`mt-1.5 flex items-center justify-end gap-1 text-[10px] font-mono tabular-nums ${
                              outbound ? 'text-white/60' : 'text-slate-ink'
                            }`}
                          >
                            <span>{formatDateTimeIN(m.timestamp)}</span>
                            {outbound && <CheckCheck className="w-3 h-3 text-marigold" />}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer Tabs & Input */}
              <div className="p-4 border-t border-ink/10 bg-white space-y-3">
                <div className="flex items-center gap-1 border-b border-ink/10 pb-2">
                  <button
                    type="button"
                    onClick={() => setComposerTab('reply')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                      composerTab === 'reply'
                        ? 'bg-ink text-white'
                        : 'text-slate-ink hover:text-ink hover:bg-paper'
                    }`}
                  >
                    Free-Form Reply
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerTab('template')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      composerTab === 'template'
                        ? 'bg-ink text-white'
                        : 'text-slate-ink hover:text-ink hover:bg-paper'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Template Message
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerTab('package')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                      composerTab === 'package'
                        ? 'bg-ink text-white'
                        : 'text-slate-ink hover:text-ink hover:bg-paper'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    Share Tour Package
                  </button>
                </div>

                {composerTab === 'reply' && (
                  <form onSubmit={handleSendReply} className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        disabled={!canManage}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={
                          within24h
                            ? 'Type a WhatsApp reply...'
                            : 'Outside 24h window — free-form may fail unless customer replies first...'
                        }
                        className="flex-1 px-3 py-2 text-xs border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
                      />
                      <button
                        type="submit"
                        disabled={!canManage || !replyText.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-ink">
                      <Clock className="w-3.5 h-3.5" />
                      Last inbound:{' '}
                      {selectedLead.lastInboundAt
                        ? formatDateTimeIN(selectedLead.lastInboundAt)
                        : 'No inbound WhatsApp message yet'}
                    </div>
                  </form>
                )}

                {composerTab === 'template' && (
                  <div className="space-y-2.5">
                    <select
                      value={selectedTemplate}
                      onChange={(e) => setSelectedTemplate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
                    >
                      {META_TEMPLATES.map((t) => (
                        <option key={t.name} value={t.name}>
                          {t.label} ({t.name})
                        </option>
                      ))}
                    </select>
                    <div className="p-3 rounded-lg bg-paper border border-ink/10 text-xs text-ink">
                      {(
                        META_TEMPLATES.find((t) => t.name === selectedTemplate) ?? META_TEMPLATES[0]
                      ).preview(selectedLead.name, selectedLead.destination)}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!canManage}
                        onClick={handleSendTemplate}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-pine hover:bg-pine/90 disabled:opacity-40 text-white text-xs font-semibold"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send Approved Template
                      </button>
                    </div>
                  </div>
                )}

                {composerTab === 'package' && (
                  <div className="space-y-2.5">
                    {companyPackages.length === 0 ? (
                      <p className="text-xs text-slate-ink">
                        Create a tour package first to share it on WhatsApp.
                      </p>
                    ) : (
                      <>
                        <select
                          value={selectedPackageId || String(companyPackages[0].id)}
                          onChange={(e) => setSelectedPackageId(e.target.value)}
                          className="w-full px-3 py-2 text-xs bg-white border border-ink/15 rounded-lg focus:outline-none focus:border-marigold"
                        >
                          {companyPackages.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.durationDays}D/{p.durationNights}N · {formatINR(p.publicPriceAdult)}/adult)
                            </option>
                          ))}
                        </select>
                        <div className="p-3 rounded-lg bg-paper border border-ink/10 text-xs text-ink whitespace-pre-line">
                          {packagePreviewText}
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={!canManage}
                            onClick={handleSharePackage}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep disabled:opacity-40 text-white text-xs font-semibold"
                          >
                            <Package className="w-3.5 h-3.5" />
                            Send Package to WhatsApp
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add Manual Lead Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-md overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">Add Manual Lead</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="p-5 space-y-3.5">
              {formError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-ink mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full px-3 py-2 text-xs font-mono border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Destination</label>
                  <input
                    type="text"
                    value={newDestination}
                    onChange={(e) => setNewDestination(e.target.value)}
                    placeholder="e.g. Ladakh, Kashmir"
                    className="w-full px-3 py-2 text-xs border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">Travel Dates / Pax</label>
                  <input
                    type="text"
                    value={newTravelDates}
                    onChange={(e) => setNewTravelDates(e.target.value)}
                    placeholder="e.g. Oct · 2 Adults"
                    className="w-full px-3 py-2 text-xs border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold"
                >
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
