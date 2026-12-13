import React, { useMemo, useState } from 'react';
import { Edit3, Globe, Loader2, Plus, Sparkles, Trash2, X } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { useAuth } from '../../context/AuthContext';
import { ArtworkVariant, ItineraryDay, ItineraryTemplate, TourPackage } from '../../types/crm';
import { TravelArtwork } from '../../components/TravelArtwork';
import { formatINR } from '../../utils/calculations';

const ARTWORK_OPTIONS: { value: ArtworkVariant; label: string }[] = [
  { value: 'ladakh', label: 'Ladakh High Passes' },
  { value: 'kashmir', label: 'Kashmir Valley & Lake' },
  { value: 'spiti', label: 'Spiti Canyon' },
  { value: 'himachal', label: 'Himachal Pine Ridge' },
  { value: 'kerala', label: 'Kerala Backwaters' },
  { value: 'rajasthan', label: 'Rajasthan Desert Sunset' },
];

export const PackagesPage: React.FC = () => {
  const { state, activeCompany, savePackage, saveTemplate, deleteTemplate } = useCrm();
  const { generatePackageWithAI } = useAuth();

  const packages = useMemo(
    () => state.packages.filter((p) => p.companyId === activeCompany.id),
    [state.packages, activeCompany.id]
  );
  const hotels = useMemo(
    () => state.hotels.filter((h) => h.companyId === activeCompany.id && h.isActive),
    [state.hotels, activeCompany.id]
  );
  const vehicles = useMemo(
    () => state.vehicles.filter((v) => v.companyId === activeCompany.id && v.isActive),
    [state.vehicles, activeCompany.id]
  );

  const [selectedPkgId, setSelectedPkgId] = useState<number | null>(null);
  const selectedPkg = packages.find((p) => p.id === selectedPkgId) ?? packages[0];

  // Package Modal
  const [pkgModalOpen, setPkgModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<TourPackage | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    destination: '',
    durationDays: 5,
    durationNights: 4,
    summary: '',
    artwork: 'ladakh' as ArtworkVariant,
    isPublic: true,
    publicPriceAdult: 20000,
    publicPriceChild: 12000,
    inclusions: '',
    exclusions: '',
    terms: '',
    paymentPolicy: '',
  });

  // AI / GPT Package Generator state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiMeta, setAiMeta] = useState<string | null>(null);
  const [aiGeneratedTemplate, setAiGeneratedTemplate] = useState<ItineraryTemplate | null>(null);

  // Template Modal
  const [tplModalOpen, setTplModalOpen] = useState(false);
  const [editingTpl, setEditingTpl] = useState<ItineraryTemplate | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplSummary, setTplSummary] = useState('');
  const [tplDays, setTplDays] = useState<ItineraryDay[]>([]);

  const openNewPackage = (prefillPrompt = '') => {
    setEditingPkg(null);
    setAiPrompt(prefillPrompt);
    setAiError('');
    setAiMeta(null);
    setAiGeneratedTemplate(null);
    setPkgForm({
      name: '',
      destination: '',
      durationDays: 4,
      durationNights: 3,
      summary: '',
      artwork: 'himachal',
      isPublic: true,
      publicPriceAdult: 18500,
      publicPriceChild: 10500,
      inclusions: activeCompany.itineraryDefaults.inclusions,
      exclusions: activeCompany.itineraryDefaults.exclusions,
      terms: activeCompany.itineraryDefaults.terms,
      paymentPolicy: activeCompany.itineraryDefaults.paymentPolicy,
    });
    setPkgModalOpen(true);
  };

  const openEditPackage = (p: TourPackage) => {
    setEditingPkg(p);
    setAiPrompt('');
    setAiError('');
    setAiMeta(null);
    setAiGeneratedTemplate(null);
    setPkgForm({
      name: p.name,
      destination: p.destination,
      durationDays: p.durationDays,
      durationNights: p.durationNights,
      summary: p.summary,
      artwork: p.artwork,
      isPublic: p.isPublic,
      publicPriceAdult: p.publicPriceAdult,
      publicPriceChild: p.publicPriceChild,
      inclusions: p.inclusions,
      exclusions: p.exclusions,
      terms: p.terms,
      paymentPolicy: p.paymentPolicy,
    });
    setPkgModalOpen(true);
  };

  const aiSubscriptionEnabled = activeCompany.aiPackageSubscription !== false;

  const handleAiGenerate = async () => {
    setAiError('');
    setAiMeta(null);
    if (!aiSubscriptionEnabled) {
      setAiError(
        'AI Package Creation subscription is currently disabled for your agency account. Contact your platform Super Admin to enable it.'
      );
      return;
    }
    if (aiPrompt.trim().length < 3) {
      setAiError('Describe the tour first (e.g. "Ladakh 6N7D honeymoon package with luxury camps").');
      return;
    }

    setAiLoading(true);
    const res = await generatePackageWithAI({
      prompt: aiPrompt.trim(),
      destination: pkgForm.destination || undefined,
      durationDays: pkgForm.durationDays || undefined,
      hotelNames: hotels.map((h) => `${h.name} (${h.location})`),
      vehicleNames: vehicles.map((v) => v.vehicleType),
    });
    setAiLoading(false);

    if (!res.ok || !res.draft) {
      setAiError(res.error || 'Could not generate package draft.');
      return;
    }

    const d = res.draft;
    setPkgForm((prev) => ({
      ...prev,
      name: d.name,
      destination: d.destination,
      durationDays: d.durationDays,
      durationNights: d.durationNights,
      summary: d.summary,
      artwork: d.artwork,
      publicPriceAdult: d.publicPriceAdult,
      publicPriceChild: d.publicPriceChild,
      inclusions: d.inclusions || prev.inclusions,
      exclusions: d.exclusions || prev.exclusions,
      terms: d.terms || prev.terms,
      paymentPolicy: d.paymentPolicy || prev.paymentPolicy,
    }));

    setAiGeneratedTemplate({
      id: Date.now(),
      name: d.templateName || 'AI Standard Itinerary',
      summary: d.templateSummary || 'Generated day-by-day tour itinerary.',
      days: d.days.map((day, idx) => ({
        dayNumber: idx + 1,
        title: day.title,
        description: day.description,
        hotelId: idx === d.days.length - 1 ? null : hotels[0]?.id ?? null,
        vehicleId: vehicles[0]?.id ?? null,
      })),
    });

    setAiMeta(
      `Drafted via ${res.provider ?? 'AI'} (${res.model ?? 'default'}) — ${d.days.length} days ready. Review and edit fields below before saving.`
    );
  };

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgForm.name.trim() || !pkgForm.destination.trim()) return;
    const daysCount = Math.max(1, Number(pkgForm.durationDays) || 3);

    let templatesToSave: ItineraryTemplate[];
    if (editingPkg) {
      templatesToSave = aiGeneratedTemplate
        ? [...editingPkg.templates, aiGeneratedTemplate]
        : editingPkg.templates;
    } else if (aiGeneratedTemplate) {
      templatesToSave = [aiGeneratedTemplate];
    } else {
      templatesToSave = [
        {
          id: Date.now(),
          name: 'Standard',
          summary: 'Default day-by-day itinerary plan.',
          days: Array.from({ length: daysCount }, (_, idx) => ({
            dayNumber: idx + 1,
            title:
              idx === 0
                ? `Arrive ${pkgForm.destination}`
                : idx === daysCount - 1
                ? 'Departure'
                : `Explore ${pkgForm.destination} — Day ${idx + 1}`,
            description: 'Sightseeing and transfers as per tour schedule.',
            hotelId: idx === daysCount - 1 ? null : hotels[0]?.id ?? null,
            vehicleId: vehicles[0]?.id ?? null,
          })),
        },
      ];
    }

    const saved = savePackage({
      ...(editingPkg ? { id: editingPkg.id } : {}),
      ...pkgForm,
      durationDays: daysCount,
      durationNights: Math.max(0, Number(pkgForm.durationNights) || daysCount - 1),
      publicPriceAdult: Number(pkgForm.publicPriceAdult) || 0,
      publicPriceChild: Number(pkgForm.publicPriceChild) || 0,
      templates: templatesToSave,
    });
    setSelectedPkgId(saved.id);
    setPkgModalOpen(false);
  };

  const openNewTemplate = () => {
    if (!selectedPkg) return;
    setEditingTpl(null);
    setTplName('Luxury Edition');
    setTplSummary('');
    setTplDays(
      Array.from({ length: selectedPkg.durationDays }, (_, idx) => ({
        dayNumber: idx + 1,
        title: `Day ${idx + 1} Plan`,
        description: '',
        hotelId: idx === selectedPkg.durationDays - 1 ? null : hotels[0]?.id ?? null,
        vehicleId: vehicles[0]?.id ?? null,
      }))
    );
    setTplModalOpen(true);
  };

  const openEditTemplate = (t: ItineraryTemplate) => {
    setEditingTpl(t);
    setTplName(t.name);
    setTplSummary(t.summary);
    setTplDays(t.days.map((d) => ({ ...d })));
    setTplModalOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg || !tplName.trim()) return;
    saveTemplate(selectedPkg.id, {
      ...(editingTpl ? { id: editingTpl.id } : {}),
      name: tplName.trim(),
      summary: tplSummary.trim(),
      days: tplDays.map((d, idx) => ({ ...d, dayNumber: idx + 1 })),
    });
    setTplModalOpen(false);
  };

  const togglePublicListing = (p: TourPackage) => {
    savePackage({ ...p, isPublic: !p.isPublic });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-slate-ink">
          Marketplace Visibility:{' '}
          <span
            className={
              activeCompany.marketplaceOptIn
                ? 'font-semibold text-pine'
                : 'font-semibold text-amber-700'
            }
          >
            {activeCompany.marketplaceOptIn
              ? `${activeCompany.name} is opted in (${activeCompany.marketplaceTier} tier, rank #${activeCompany.rankOrder})`
              : `${activeCompany.name} is currently opted out of the public Marketplace (toggle in Settings)`}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openNewPackage('Ladakh 6N7D honeymoon package with Pangong lake stay')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ink hover:bg-ink-soft text-white text-xs font-semibold shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-marigold" />
            Generate with AI / GPT
          </button>
          <button
            type="button"
            onClick={() => openNewPackage('')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold shrink-0"
          >
            <Plus className="w-4 h-4" />
            New Tour Package
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Package List */}
        <div className="xl:col-span-4 space-y-3">
          {packages.length === 0 ? (
            <div className="bg-white border border-ink/12 rounded-xl p-6 text-center text-xs text-slate-ink">
              No tour packages created yet.
            </div>
          ) : (
            packages.map((pkg) => {
              const active = selectedPkg?.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={`w-full text-left bg-white rounded-xl overflow-hidden border transition-colors ${
                    active ? 'border-marigold ring-1 ring-marigold' : 'border-ink/12 hover:border-ink/30'
                  }`}
                >
                  <div className="h-28 relative overflow-hidden">
                    <TravelArtwork variant={pkg.artwork} />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
                      <div>
                        <div className="text-[11px] text-white/80">{pkg.destination}</div>
                        <div className="font-display text-sm font-semibold leading-snug">
                          {pkg.name}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums shrink-0">
                        {pkg.durationDays}D/{pkg.durationNights}N
                      </span>
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums font-semibold text-ink">
                      {formatINR(pkg.publicPriceAdult)}
                      <span className="font-sans font-normal text-slate-ink"> / adult</span>
                    </span>
                    <span className="text-[11px] text-slate-ink">
                      {pkg.templates.length} template{pkg.templates.length === 1 ? '' : 's'} ·{' '}
                      <span className={pkg.isPublic ? 'text-pine font-medium' : 'text-slate-ink'}>
                        {pkg.isPublic ? 'Public' : 'Private'}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Selected Package & Templates */}
        <div className="xl:col-span-8 bg-white border border-ink/12 rounded-xl overflow-hidden">
          {!selectedPkg ? (
            <div className="p-8 text-center text-xs text-slate-ink">
              Select a package to manage itinerary templates, hotels, vehicles, and marketplace listing.
            </div>
          ) : (
            <div className="p-5 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-ink/10">
                <div>
                  <div className="text-xs text-slate-ink">
                    {selectedPkg.destination} · {selectedPkg.durationDays} Days / {selectedPkg.durationNights} Nights
                  </div>
                  <h2 className="font-display text-xl font-semibold text-ink mt-0.5">
                    {selectedPkg.name}
                  </h2>
                  <p className="text-xs text-slate-ink mt-1.5 max-w-2xl">{selectedPkg.summary}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => togglePublicListing(selectedPkg)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      selectedPkg.isPublic
                        ? 'border-pine/30 bg-pine/8 text-pine'
                        : 'border-ink/15 text-slate-ink hover:text-ink'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {selectedPkg.isPublic ? 'Listed on Marketplace' : 'Private (CRM Only)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditPackage(selectedPkg)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit Package
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-ink/10 text-xs">
                <div>
                  <div className="text-[11px] text-slate-ink">Marketplace Adult Rate</div>
                  <div className="font-mono font-semibold text-base text-ink tabular-nums mt-0.5">
                    {formatINR(selectedPkg.publicPriceAdult)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-ink">Marketplace Child Rate</div>
                  <div className="font-mono font-semibold text-base text-ink tabular-nums mt-0.5">
                    {formatINR(selectedPkg.publicPriceChild)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-ink">Itinerary Templates</div>
                  <div className="font-mono font-semibold text-base text-ink tabular-nums mt-0.5">
                    {selectedPkg.templates.length}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-ink">Marketplace Status</div>
                  <div
                    className={`font-semibold text-xs mt-1.5 ${
                      selectedPkg.isPublic && activeCompany.marketplaceOptIn
                        ? 'text-pine'
                        : 'text-amber-700'
                    }`}
                  >
                    {selectedPkg.isPublic && activeCompany.marketplaceOptIn
                      ? 'Visible in PWA Search'
                      : 'Hidden from PWA'}
                  </div>
                </div>
              </div>

              {/* Itinerary Templates */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display text-base font-semibold text-ink">
                      Itinerary Templates (Budget / Standard / Luxury)
                    </h3>
                    <p className="text-xs text-slate-ink">
                      Each template maps daily hotels and vehicles used to auto-calculate booking costs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ink text-white text-xs font-semibold hover:bg-ink-soft"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Template
                  </button>
                </div>

                {selectedPkg.templates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="border border-ink/12 rounded-xl overflow-hidden bg-paper/35"
                  >
                    <div className="px-4 py-3 bg-white border-b border-ink/10 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-ink">{tpl.name}</div>
                        {tpl.summary && <div className="text-xs text-slate-ink">{tpl.summary}</div>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditTemplate(tpl)}
                          className="px-2.5 py-1 rounded-lg border border-ink/15 text-xs font-medium text-ink hover:bg-paper"
                        >
                          Edit Days
                        </button>
                        {selectedPkg.templates.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteTemplate(selectedPkg.id, tpl.id)}
                            className="p-1.5 rounded-lg border border-ink/15 text-red-700 hover:bg-red-50"
                            title="Delete template"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-ink/8 text-xs">
                      {tpl.days.map((day) => {
                        const hotel = state.hotels.find((h) => h.id === day.hotelId);
                        const vehicle = state.vehicles.find((v) => v.id === day.vehicleId);
                        return (
                          <div
                            key={day.dayNumber}
                            className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-semibold text-marigold-deep mr-2">
                                Day {day.dayNumber}
                              </span>
                              <span className="font-semibold text-ink">{day.title}</span>
                              <p className="text-[11px] text-slate-ink mt-0.5 line-clamp-2">
                                {day.description}
                              </p>
                            </div>
                            <div className="text-[11px] text-slate-ink shrink-0 sm:text-right font-mono">
                              <div>
                                Stay:{' '}
                                {hotel
                                  ? `${hotel.name} (${formatINR(hotel.customerPricePerNight)})`
                                  : 'No overnight stay'}
                              </div>
                              <div>
                                Cab:{' '}
                                {vehicle
                                  ? `${vehicle.vehicleType} (${formatINR(vehicle.customerPricePerDay)})`
                                  : 'None'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Policies */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-ink/10 text-xs">
                <div>
                  <div className="font-semibold text-ink mb-1">Inclusions</div>
                  <p className="text-slate-ink whitespace-pre-line">{selectedPkg.inclusions}</p>
                </div>
                <div>
                  <div className="font-semibold text-ink mb-1">Exclusions</div>
                  <p className="text-slate-ink whitespace-pre-line">{selectedPkg.exclusions}</p>
                </div>
                <div>
                  <div className="font-semibold text-ink mb-1">Terms & Conditions</div>
                  <p className="text-slate-ink whitespace-pre-line">{selectedPkg.terms}</p>
                </div>
                <div>
                  <div className="font-semibold text-ink mb-1">Payment Policy</div>
                  <p className="text-slate-ink whitespace-pre-line">{selectedPkg.paymentPolicy}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Package Create/Edit Modal with AI / GPT Generator */}
      {pkgModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-2xl my-8 overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingPkg ? 'Edit Tour Package' : 'Create Tour Package'}
              </h3>
              <button
                type="button"
                onClick={() => setPkgModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={handleSavePackage}
              className="p-5 space-y-4 text-xs max-h-[82vh] overflow-y-auto"
            >
              {/* Stage 3.5 AI / GPT Assisted Package Description & Itinerary Box */}
              <div className="p-4 rounded-xl bg-paper border border-ink/15 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-ink flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-marigold-deep" />
                    Generate Description, Inclusions &amp; Day Plan with AI / GPT
                  </div>
                  <span
                    className={`text-[10px] font-mono font-semibold ${
                      aiSubscriptionEnabled ? 'text-pine' : 'text-red-700'
                    }`}
                  >
                    {aiSubscriptionEnabled ? 'AI Subscription Active' : 'AI Subscription Disabled'}
                  </span>
                </div>
                {!aiSubscriptionEnabled ? (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    AI package generation is not active on your agency subscription. You can still create and edit packages manually below, or ask your Super Admin to enable AI Package Subscription for your account.
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder='e.g. "Ladakh 6N7D honeymoon package" or "Kerala 4D backwaters family tour"'
                        className="flex-1 px-3 py-2 bg-white border border-ink/20 rounded-lg focus:outline-none focus:border-marigold"
                      />
                      <button
                        type="button"
                        disabled={aiLoading}
                        onClick={handleAiGenerate}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-ink hover:bg-ink-soft disabled:opacity-50 text-white font-semibold whitespace-nowrap shrink-0"
                      >
                        {aiLoading ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Generating...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-marigold" />
                            Generate Draft
                          </>
                        )}
                      </button>
                    </div>
                    {aiError && (
                      <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700">
                        {aiError}
                      </div>
                    )}
                    {aiMeta && (
                      <div className="p-2.5 rounded-lg bg-pine/10 border border-pine/20 text-pine">
                        {aiMeta}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Package Name *</label>
                  <input
                    required
                    type="text"
                    value={pkgForm.name}
                    onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Destination *</label>
                  <input
                    required
                    type="text"
                    value={pkgForm.destination}
                    onChange={(e) => setPkgForm({ ...pkgForm, destination: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Days</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={pkgForm.durationDays}
                    onChange={(e) =>
                      setPkgForm({
                        ...pkgForm,
                        durationDays: Number(e.target.value),
                        durationNights: Math.max(0, Number(e.target.value) - 1),
                      })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Nights</label>
                  <input
                    type="number"
                    min={0}
                    max={29}
                    value={pkgForm.durationNights}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, durationNights: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Public Price / Adult (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={pkgForm.publicPriceAdult}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, publicPriceAdult: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Public Price / Child (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={pkgForm.publicPriceChild}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, publicPriceChild: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 font-mono border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Cover Artwork Theme</label>
                  <select
                    value={pkgForm.artwork}
                    onChange={(e) =>
                      setPkgForm({ ...pkgForm, artwork: e.target.value as ArtworkVariant })
                    }
                    className="w-full px-3 py-2 bg-white border border-ink/20 rounded-lg"
                  >
                    {ARTWORK_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkgForm.isPublic}
                      onChange={(e) => setPkgForm({ ...pkgForm, isPublic: e.target.checked })}
                      className="rounded border-ink/30 text-marigold focus:ring-marigold"
                    />
                    <span className="font-medium text-ink">Publish to Tour Marketplace PWA</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-medium text-ink mb-1">Summary</label>
                <textarea
                  rows={2}
                  value={pkgForm.summary}
                  onChange={(e) => setPkgForm({ ...pkgForm, summary: e.target.value })}
                  className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                />
              </div>

              {aiGeneratedTemplate && (
                <div className="p-3.5 rounded-xl bg-paper/70 border border-ink/12 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ink">
                      AI-Drafted Itinerary Template: {aiGeneratedTemplate.name} ({aiGeneratedTemplate.days.length} Days)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAiGeneratedTemplate(null)}
                      className="text-[11px] text-red-700 hover:underline"
                    >
                      Discard AI Days
                    </button>
                  </div>
                  <div className="divide-y divide-ink/8 max-h-40 overflow-y-auto">
                    {aiGeneratedTemplate.days.map((d) => (
                      <div key={d.dayNumber} className="py-1.5 text-[11px]">
                        <span className="font-mono font-semibold text-marigold-deep mr-1.5">
                          Day {d.dayNumber}
                        </span>
                        <span className="font-semibold text-ink">{d.title}:</span>{' '}
                        <span className="text-slate-ink">{d.description}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Inclusions</label>
                  <textarea
                    rows={3}
                    value={pkgForm.inclusions}
                    onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Exclusions</label>
                  <textarea
                    rows={3}
                    value={pkgForm.exclusions}
                    onChange={(e) => setPkgForm({ ...pkgForm, exclusions: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Terms & Conditions</label>
                  <textarea
                    rows={3}
                    value={pkgForm.terms}
                    onChange={(e) => setPkgForm({ ...pkgForm, terms: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Payment Policy</label>
                  <textarea
                    rows={3}
                    value={pkgForm.paymentPolicy}
                    onChange={(e) => setPkgForm({ ...pkgForm, paymentPolicy: e.target.value })}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPkgModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Itinerary Template Day-by-Day Editor Modal */}
      {tplModalOpen && selectedPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-ink/15 w-full max-w-3xl my-8 overflow-hidden shadow-xl">
            <div className="px-5 py-4 border-b border-ink/10 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-ink">
                {editingTpl
                  ? `Edit Template: ${editingTpl.name}`
                  : `New Template for ${selectedPkg.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setTplModalOpen(false)}
                className="p-1 rounded-lg text-slate-ink hover:bg-paper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={handleSaveTemplate}
              className="p-5 space-y-4 text-xs max-h-[80vh] overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-ink mb-1">Template Name *</label>
                  <input
                    required
                    type="text"
                    value={tplName}
                    onChange={(e) => setTplName(e.target.value)}
                    placeholder="e.g. Budget, Standard, Luxury"
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-ink mb-1">Short Description</label>
                  <input
                    type="text"
                    value={tplSummary}
                    onChange={(e) => setTplSummary(e.target.value)}
                    className="w-full px-3 py-2 border border-ink/20 rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-3">
                {tplDays.map((day, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg bg-paper/60 border border-ink/10 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-marigold-deep">
                        Day {idx + 1}
                      </span>
                      {tplDays.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setTplDays(tplDays.filter((_, i) => i !== idx))}
                          className="text-red-700 hover:underline text-[11px]"
                        >
                          Remove Day
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-slate-ink mb-1">Day Title</label>
                        <input
                          type="text"
                          value={day.title}
                          onChange={(e) =>
                            setTplDays(
                              tplDays.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d))
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-ink/15 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-ink mb-1">Overnight Hotel</label>
                        <select
                          value={day.hotelId ?? ''}
                          onChange={(e) =>
                            setTplDays(
                              tplDays.map((d, i) =>
                                i === idx
                                  ? { ...d, hotelId: e.target.value ? Number(e.target.value) : null }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-ink/15 rounded-lg"
                        >
                          <option value="">No overnight stay</option>
                          {hotels.map((h) => (
                            <option key={h.id} value={h.id}>
                              {h.name} ({formatINR(h.customerPricePerNight)}/N)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-ink mb-1">Assigned Vehicle</label>
                        <select
                          value={day.vehicleId ?? ''}
                          onChange={(e) =>
                            setTplDays(
                              tplDays.map((d, i) =>
                                i === idx
                                  ? { ...d, vehicleId: e.target.value ? Number(e.target.value) : null }
                                  : d
                              )
                            )
                          }
                          className="w-full px-2.5 py-1.5 bg-white border border-ink/15 rounded-lg"
                        >
                          <option value="">No vehicle</option>
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.vehicleType} ({formatINR(v.customerPricePerDay)}/day)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-ink mb-1">
                        Activities & Route Plan
                      </label>
                      <textarea
                        rows={2}
                        value={day.description}
                        onChange={(e) =>
                          setTplDays(
                            tplDays.map((d, i) =>
                              i === idx ? { ...d, description: e.target.value } : d
                            )
                          )
                        }
                        className="w-full px-2.5 py-1.5 bg-white border border-ink/15 rounded-lg"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setTplDays([
                      ...tplDays,
                      {
                        dayNumber: tplDays.length + 1,
                        title: `Day ${tplDays.length + 1}`,
                        description: '',
                        hotelId: null,
                        vehicleId: vehicles[0]?.id ?? null,
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-marigold-deep hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Another Day
                </button>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-ink/10">
                <button
                  type="button"
                  onClick={() => setTplModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-ink/15 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-marigold hover:bg-marigold-deep text-white font-semibold"
                >
                  Save Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
