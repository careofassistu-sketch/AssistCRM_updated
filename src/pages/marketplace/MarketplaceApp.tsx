import React, { useMemo, useState } from 'react';
import {
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Compass,
  LogOut,
  MapPin,
  MessageCircle,
  Search as SearchIcon,
  Send,
  User,
  Users,
} from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { MarketplaceUser } from '../../types/crm';
import { TravelArtwork } from '../../components/TravelArtwork';
import {
  addDays,
  defaultStartDatePlusDays,
  formatDateIN,
  formatINR,
  getTierPriority,
} from '../../utils/calculations';

const USER_STORAGE_KEY = 'assist_marketplace_traveler_v1';

interface PendingOtp {
  email: string;
  name: string;
  phone: string;
  code: string;
}

export const MarketplaceApp: React.FC = () => {
  const { state, createBookingRequest } = useCrm();
  const navigate = useNavigate();

  const [user, setUser] = useState<MarketplaceUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as MarketplaceUser) : null;
    } catch {
      return null;
    }
  });
  const [pendingOtp, setPendingOtp] = useState<PendingOtp | null>(null);

  const persistUser = (u: MarketplaceUser | null) => {
    setUser(u);
    try {
      if (u) localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(u));
      else localStorage.removeItem(USER_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  // Stage 18 Privacy & Ranking Filter:
  // Only show packages where company.status === 'active' AND company.marketplaceOptIn === true AND pkg.isPublic === true
  // Sorted by company.marketplaceTier (premium > featured > standard) then company.rankOrder asc
  const publicListings = useMemo(() => {
    return state.packages
      .map((pkg) => {
        const company = state.companies.find((c) => c.id === pkg.companyId);
        return { pkg, company };
      })
      .filter(
        (item): item is { pkg: typeof item.pkg; company: NonNullable<typeof item.company> } =>
          Boolean(
            item.company &&
              item.company.status === 'active' &&
              item.company.marketplaceOptIn &&
              item.pkg.isPublic
          )
      )
      .sort((a, b) => {
        const tierDiff =
          getTierPriority(b.company.marketplaceTier) -
          getTierPriority(a.company.marketplaceTier);
        if (tierDiff !== 0) return tierDiff;
        return a.company.rankOrder - b.company.rankOrder;
      });
  }, [state.packages, state.companies]);

  const myRequests = useMemo(() => {
    if (!user) return state.bookingRequests;
    return state.bookingRequests.filter(
      (r) => r.travelerEmail.toLowerCase() === user.email.toLowerCase()
    );
  }, [state.bookingRequests, user]);

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col pb-20 md:pb-0">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 h-14 md:h-16 bg-ink text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto h-full px-4 md:px-6 flex items-center justify-between gap-3">
          <Link to="/marketplace" className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/icon-192_0226c5f0.png"
              alt="Tour Marketplace"
              className="w-8 h-8 rounded-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="font-display text-sm md:text-base font-semibold truncate">
                Tour Marketplace
              </div>
              <div className="text-[10px] text-white/60 hidden sm:block">
                Verified Local Tour Operators
              </div>
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            <NavLink
              to="/marketplace/search"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  isActive ? 'bg-marigold text-white' : 'text-white/80 hover:text-white hover:bg-white/10'
                }`
              }
            >
              Explore Trips
            </NavLink>
            <NavLink
              to="/marketplace/my-requests"
              className={({ isActive }) =>
                `px-3.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  isActive ? 'bg-marigold text-white' : 'text-white/80 hover:text-white hover:bg-white/10'
                }`
              }
            >
              My Requests ({myRequests.length})
            </NavLink>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-xs text-white/80">{user.name}</span>
                <button
                  type="button"
                  onClick={() => {
                    persistUser(null);
                    navigate('/marketplace');
                  }}
                  className="min-h-[36px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs inline-flex items-center gap-1"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </div>
            ) : (
              <Link
                to="/marketplace/login"
                className="min-h-[36px] px-3 rounded-lg bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold inline-flex items-center"
              >
                Traveler Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Route Views */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-6 md:py-8">
        <Routes>
          <Route
            index
            element={
              <WelcomeView
                user={user}
                listingsCount={publicListings.length}
                featuredListings={publicListings.slice(0, 3)}
              />
            }
          />
          <Route
            path="signup"
            element={
              <SignupView
                onOtpCreated={(otp) => {
                  setPendingOtp(otp);
                  navigate('/marketplace/verify-otp');
                }}
              />
            }
          />
          <Route
            path="login"
            element={
              <LoginView
                onLoggedIn={(u) => {
                  persistUser(u);
                  navigate('/marketplace/search');
                }}
              />
            }
          />
          <Route
            path="verify-otp"
            element={
              <VerifyOtpView
                pendingOtp={pendingOtp}
                onVerified={(u) => {
                  persistUser(u);
                  setPendingOtp(null);
                  navigate('/marketplace/search');
                }}
              />
            }
          />
          <Route path="search" element={<SearchView />} />
          <Route
            path="results"
            element={<ResultsView listings={publicListings} />}
          />
          <Route
            path="package/:id"
            element={
              <PackageDetailView
                listings={publicListings}
                user={user}
                onSubmitRequest={(req) => {
                  createBookingRequest(req);
                  navigate('/marketplace/my-requests');
                }}
              />
            }
          />
          <Route
            path="my-requests"
            element={<MyRequestsView requests={myRequests} user={user} />}
          />
        </Routes>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-ink/12 grid grid-cols-4 h-16">
        <NavLink
          to="/marketplace"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isActive ? 'text-marigold-deep' : 'text-slate-ink'
            }`
          }
        >
          <Compass className="w-5 h-5" />
          <span>Home</span>
        </NavLink>
        <NavLink
          to="/marketplace/search"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isActive ? 'text-marigold-deep' : 'text-slate-ink'
            }`
          }
        >
          <SearchIcon className="w-5 h-5" />
          <span>Search</span>
        </NavLink>
        <NavLink
          to="/marketplace/my-requests"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isActive ? 'text-marigold-deep' : 'text-slate-ink'
            }`
          }
        >
          <ClipboardList className="w-5 h-5" />
          <span>Requests</span>
        </NavLink>
        <NavLink
          to={user ? '/marketplace/my-requests' : '/marketplace/login'}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
              isActive ? 'text-marigold-deep' : 'text-slate-ink'
            }`
          }
        >
          <User className="w-5 h-5" />
          <span>{user ? 'Profile' : 'Sign In'}</span>
        </NavLink>
      </nav>
    </div>
  );
};

/* ---------------- Sub-Views ---------------- */

interface ListingItem {
  pkg: ReturnType<typeof useCrm>['state']['packages'][number];
  company: ReturnType<typeof useCrm>['state']['companies'][number];
}

const WelcomeView: React.FC<{
  user: MarketplaceUser | null;
  listingsCount: number;
  featuredListings: ListingItem[];
}> = ({ user, listingsCount, featuredListings }) => {
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState('');

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      q: quickQuery,
      start: defaultStartDatePlusDays(14),
      adults: '2',
      children: '0',
    });
    navigate(`/marketplace/results?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      {/* Editorial Hero */}
      <section className="relative rounded-2xl overflow-hidden bg-ink text-white border border-ink/15">
        <div className="absolute inset-0 opacity-45">
          <TravelArtwork variant="ladakh" />
        </div>
        <div className="relative p-6 sm:p-10 lg:p-12 max-w-2xl space-y-5">
          <div className="text-xs font-medium text-marigold uppercase tracking-wider">
            Direct from Regional Travel Agencies · {listingsCount} Active Packages
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">
            Handcrafted mountain journeys, booked straight with local operators.
          </h1>
          <p className="text-sm text-white/85 leading-relaxed">
            Compare multi-tier itineraries across Ladakh, Kashmir, and Spiti Valley with transparent per-traveler rates and real calendar day plans.
          </p>

          <form onSubmit={handleQuickSearch} className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Where do you want to go? (Ladakh, Kashmir, Spiti...)"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-white text-ink text-sm placeholder:text-slate-ink/70 focus:outline-none focus:ring-2 focus:ring-marigold"
            />
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-sm font-semibold whitespace-nowrap transition-colors"
            >
              Find Tours
            </button>
          </form>

          {!user && (
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/80">
              <Link to="/marketplace/signup" className="underline font-semibold text-white">
                Create Traveler Account
              </Link>
              <span>·</span>
              <Link to="/marketplace/search" className="underline hover:text-white">
                Advanced Date & Pax Search
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Featured Ranked Packages */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
              Top Ranked Public Itineraries
            </h2>
            <p className="text-xs text-slate-ink mt-0.5">
              Only agencies opted into the Marketplace appear here, sorted by tier and rank order.
            </p>
          </div>
          <Link
            to="/marketplace/results"
            className="text-xs font-semibold text-marigold-deep hover:underline shrink-0"
          >
            View All ({listingsCount})
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredListings.map(({ pkg, company }) => (
            <PackageCard key={pkg.id} pkg={pkg} company={company} />
          ))}
        </div>
      </section>
    </div>
  );
};

const PackageCard: React.FC<{
  pkg: ListingItem['pkg'];
  company: ListingItem['company'];
  searchQuery?: string;
}> = ({ pkg, company, searchQuery = '' }) => {
  return (
    <Link
      to={`/marketplace/package/${pkg.id}${searchQuery}`}
      className="group bg-white border border-ink/12 rounded-2xl overflow-hidden flex flex-col hover:border-marigold transition-colors"
    >
      <div className="h-44 relative overflow-hidden">
        <TravelArtwork variant={pkg.artwork} className="group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/15 to-transparent" />
        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between text-white">
          <div className="text-xs font-medium flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-marigold" />
            {pkg.destination}
          </div>
          <div className="font-mono text-xs font-semibold tabular-nums">
            {pkg.durationDays}D / {pkg.durationNights}N
          </div>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
        <div>
          <div className="text-[11px] text-slate-ink">
            {company.name} · <span className="capitalize text-pine font-medium">{company.marketplaceTier}</span>
          </div>
          <h3 className="font-display text-base font-semibold text-ink mt-1 leading-snug group-hover:text-marigold-deep transition-colors">
            {pkg.name}
          </h3>
          <p className="text-xs text-slate-ink line-clamp-2 mt-1.5 leading-relaxed">
            {pkg.summary}
          </p>
        </div>

        <div className="pt-3 border-t border-ink/8 flex items-end justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-ink">Starting from</div>
            <div className="font-mono text-base font-bold text-ink tabular-nums">
              {formatINR(pkg.publicPriceAdult)}
              <span className="font-sans text-[11px] font-normal text-slate-ink"> / adult</span>
            </div>
          </div>
          <span className="text-xs font-semibold text-marigold-deep">View Itinerary →</span>
        </div>
      </div>
    </Link>
  );
};

const SearchView: React.FC = () => {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [startDate, setStartDate] = useState(defaultStartDatePlusDays(14));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      q: keyword,
      start: startDate,
      adults: String(adults),
      children: String(children),
    });
    navigate(`/marketplace/results?${params.toString()}`);
  };

  return (
    <div className="max-w-xl mx-auto bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Search Tour Packages</h1>
        <p className="text-xs text-slate-ink mt-1">
          Pick your destination, departure date, and group size to see real-date itineraries.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Destination or Keyword
          </label>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Ladakh, Kashmir, Spiti, Pangong..."
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-ink/20 text-sm focus:outline-none focus:border-marigold"
          />
          <div className="flex flex-wrap gap-2 mt-2 text-xs">
            {['Ladakh', 'Kashmir', 'Spiti'].map((place) => (
              <button
                key={place}
                type="button"
                onClick={() => setKeyword(place)}
                className="px-2.5 py-1 rounded-lg bg-paper border border-ink/10 text-ink hover:border-marigold"
              >
                {place}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-ink mb-1.5">
            Preferred Start Date
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full min-h-[44px] px-3.5 rounded-xl border border-ink/20 font-mono text-sm focus:outline-none focus:border-marigold"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Adults</label>
            <input
              type="number"
              min={1}
              max={30}
              value={adults}
              onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-ink/20 font-mono text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Children</label>
            <input
              type="number"
              min={0}
              max={15}
              value={children}
              onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border border-ink/20 font-mono text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-marigold hover:bg-marigold-deep text-white font-semibold text-sm transition-colors"
        >
          Search Available Packages
        </button>
      </form>
    </div>
  );
};

const ResultsView: React.FC<{ listings: ListingItem[] }> = ({ listings }) => {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const start = params.get('start') ?? defaultStartDatePlusDays(14);
  const adults = Number(params.get('adults') ?? '2') || 2;
  const children = Number(params.get('children') ?? '0') || 0;

  const filtered = useMemo(() => {
    if (!q) return listings;
    return listings.filter(
      ({ pkg, company }) =>
        pkg.name.toLowerCase().includes(q) ||
        pkg.destination.toLowerCase().includes(q) ||
        pkg.summary.toLowerCase().includes(q) ||
        company.name.toLowerCase().includes(q)
    );
  }, [listings, q]);

  const queryStr = `?start=${encodeURIComponent(start)}&adults=${adults}&children=${children}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-ink/10">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">
            {q ? `Results for “${params.get('q')}”` : 'All Marketplace Packages'}
          </h1>
          <div className="text-xs text-slate-ink font-mono mt-1">
            {filtered.length} package{filtered.length === 1 ? '' : 's'} · Start {formatDateIN(start)}{' '}
            · {adults} Adult{adults > 1 ? 's' : ''}
            {children > 0 ? `, ${children} Child` : ''}
          </div>
        </div>
        <Link
          to="/marketplace/search"
          className="min-h-[40px] px-4 rounded-xl border border-ink/15 bg-white text-xs font-semibold text-ink inline-flex items-center hover:bg-paper-warm/60"
        >
          Modify Search
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-ink/12 rounded-2xl p-10 text-center space-y-2">
          <div className="font-display text-lg font-semibold text-ink">
            No public packages matched your search
          </div>
          <p className="text-xs text-slate-ink max-w-md mx-auto">
            Remember: agencies only appear when both Company Marketplace Opt-In and Package Public Listing are enabled in the CRM.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(({ pkg, company }) => (
            <PackageCard key={pkg.id} pkg={pkg} company={company} searchQuery={queryStr} />
          ))}
        </div>
      )}
    </div>
  );
};

const PackageDetailView: React.FC<{
  listings: ListingItem[];
  user: MarketplaceUser | null;
  onSubmitRequest: (req: {
    companyId: number;
    packageId: number;
    templateId: number;
    packageName: string;
    templateName: string;
    destination: string;
    travelerEmail: string;
    travelerName: string;
    travelerPhone: string;
    startDate: string;
    adults: number;
    children: number;
    estimatedTotal: number;
    notes: string;
  }) => void;
}> = ({ listings, user, onSubmitRequest }) => {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const match = listings.find((l) => String(l.pkg.id) === id);

  const [templateId, setTemplateId] = useState<number>(match?.pkg.templates[0]?.id ?? 0);
  const [startDate, setStartDate] = useState<string>(
    params.get('start') || defaultStartDatePlusDays(14)
  );
  const [adults, setAdults] = useState<number>(Number(params.get('adults') || '2') || 2);
  const [children, setChildren] = useState<number>(Number(params.get('children') || '0') || 0);

  const [travelerName, setTravelerName] = useState(user?.name ?? '');
  const [travelerEmail, setTravelerEmail] = useState(user?.email ?? '');
  const [travelerPhone, setTravelerPhone] = useState(user?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [formOpen, setFormOpen] = useState(false);

  if (!match) {
    return (
      <div className="bg-white border border-ink/12 rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-ink">Package not found or no longer public.</p>
        <button
          type="button"
          onClick={() => navigate('/marketplace/results')}
          className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold"
        >
          Back to Results
        </button>
      </div>
    );
  }

  const { pkg, company } = match;
  const activeTemplate = pkg.templates.find((t) => t.id === templateId) ?? pkg.templates[0];
  const estimatedTotal = adults * pkg.publicPriceAdult + children * pkg.publicPriceChild;
  const endDate = addDays(startDate, Math.max(1, pkg.durationDays) - 1);

  const waMessage = encodeURIComponent(
    `Hi ${company.name}, I'm interested in "${pkg.name}" (${activeTemplate?.name ?? 'Standard'}) starting ${formatDateIN(startDate)} for ${adults} adult(s)${children > 0 ? ` and ${children} child(ren)` : ''}.`
  );
  const waHref = `https://wa.me/${company.whatsappPhone}?text=${waMessage}`;

  const handleBookRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!travelerName.trim() || !travelerPhone.trim()) return;
    onSubmitRequest({
      companyId: company.id,
      packageId: pkg.id,
      templateId: activeTemplate?.id ?? 0,
      packageName: pkg.name,
      templateName: activeTemplate?.name ?? 'Standard',
      destination: pkg.destination,
      travelerName: travelerName.trim(),
      travelerEmail: travelerEmail.trim() || 'guest@marketplace.local',
      travelerPhone: travelerPhone.trim(),
      startDate,
      adults,
      children,
      estimatedTotal,
      notes: notes.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-ink hover:text-ink"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Search Results
      </button>

      {/* Banner */}
      <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-ink/12">
        <TravelArtwork variant={pkg.artwork} />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />
        <div className="absolute bottom-5 left-5 right-5 text-white">
          <div className="text-xs text-marigold font-medium">
            Operated by {company.name} · {pkg.destination} · {pkg.durationDays} Days / {pkg.durationNights} Nights
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">{pkg.name}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Templates & Real-Date Day-by-Day Itinerary */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white border border-ink/12 rounded-2xl p-5 space-y-4">
            <p className="text-sm text-slate-ink leading-relaxed">{pkg.summary}</p>

            {/* Template Switcher */}
            {pkg.templates.length > 1 && (
              <div className="space-y-2 pt-2 border-t border-ink/10">
                <div className="text-xs font-semibold text-ink">Select Itinerary Edition</div>
                <div className="flex flex-wrap gap-2">
                  {pkg.templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold border transition-colors ${
                        activeTemplate?.id === tpl.id
                          ? 'bg-ink text-white border-ink'
                          : 'bg-paper border-ink/15 text-ink hover:border-marigold'
                      }`}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Day-by-Day Itinerary with Real Dates */}
            {activeTemplate && (
              <div className="space-y-3 pt-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Day-by-Day Schedule ({formatDateIN(startDate)} → {formatDateIN(endDate)})
                </h2>
                <div className="divide-y divide-ink/10 border border-ink/10 rounded-xl overflow-hidden">
                  {activeTemplate.days.map((day) => {
                    const realDate = addDays(startDate, day.dayNumber - 1);
                    return (
                      <div key={day.dayNumber} className="p-4 bg-white">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-sm font-semibold text-ink">
                            <span className="font-mono text-marigold-deep mr-2">
                              Day {day.dayNumber}
                            </span>
                            {day.title}
                          </div>
                          <span className="font-mono text-xs text-slate-ink">
                            {formatDateIN(realDate)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-ink mt-1.5 leading-relaxed">
                          {day.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Inclusions & Exclusions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-ink/12 rounded-2xl p-5">
              <h3 className="font-display text-base font-semibold text-pine mb-2">What’s Included</h3>
              <p className="text-xs text-slate-ink whitespace-pre-line leading-relaxed">
                {pkg.inclusions}
              </p>
            </div>
            <div className="bg-white border border-ink/12 rounded-2xl p-5">
              <h3 className="font-display text-base font-semibold text-ink mb-2">Exclusions</h3>
              <p className="text-xs text-slate-ink whitespace-pre-line leading-relaxed">
                {pkg.exclusions}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Editable Quote & Book Request Panel */}
        <div className="lg:col-span-4 bg-white border border-ink/12 rounded-2xl p-5 space-y-4 lg:sticky lg:top-20">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-ink">
              Estimated Package Total
            </div>
            <div className="font-mono text-2xl font-bold text-ink tabular-nums mt-0.5">
              {formatINR(estimatedTotal)}
            </div>
            <div className="text-[11px] text-slate-ink font-mono mt-0.5">
              {formatINR(pkg.publicPriceAdult)}/adult · {formatINR(pkg.publicPriceChild)}/child
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-ink/10 text-xs">
            <div>
              <label className="block font-medium text-ink mb-1">Travel Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-h-[42px] px-3 font-mono border border-ink/20 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-ink mb-1">Adults</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={adults}
                  onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                  className="w-full min-h-[42px] px-3 font-mono border border-ink/20 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Children</label>
                <input
                  type="number"
                  min={0}
                  max={15}
                  value={children}
                  onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                  className="w-full min-h-[42px] px-3 font-mono border border-ink/20 rounded-xl"
                />
              </div>
            </div>
          </div>

          {!formOpen ? (
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="w-full min-h-[46px] rounded-xl bg-marigold hover:bg-marigold-deep text-white text-sm font-semibold transition-colors"
              >
                Request Booking Quote
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] rounded-xl border border-pine/30 text-pine hover:bg-pine hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat on WhatsApp with {company.name}
              </a>
            </div>
          ) : (
            <form onSubmit={handleBookRequest} className="space-y-3 pt-3 border-t border-ink/10 text-xs">
              <div className="font-semibold text-ink">Send Booking Request to {company.name}</div>
              <div>
                <label className="block font-medium text-ink mb-1">Your Name *</label>
                <input
                  required
                  type="text"
                  value={travelerName}
                  onChange={(e) => setTravelerName(e.target.value)}
                  className="w-full min-h-[40px] px-3 border border-ink/20 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">WhatsApp / Phone *</label>
                <input
                  required
                  type="tel"
                  value={travelerPhone}
                  onChange={(e) => setTravelerPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="w-full min-h-[40px] px-3 font-mono border border-ink/20 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Email</label>
                <input
                  type="email"
                  value={travelerEmail}
                  onChange={(e) => setTravelerEmail(e.target.value)}
                  className="w-full min-h-[40px] px-3 border border-ink/20 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-medium text-ink mb-1">Special Requests</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Room preference, pickup flight time, EMI enquiry..."
                  className="w-full px-3 py-2 border border-ink/20 rounded-xl"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-pine hover:bg-pine/90 text-white font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Confirm & Send Request
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const MyRequestsView: React.FC<{
  requests: ReturnType<typeof useCrm>['state']['bookingRequests'];
  user: MarketplaceUser | null;
}> = ({ requests, user }) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">My Booking Requests</h1>
          <p className="text-xs text-slate-ink mt-0.5">
            {user
              ? `Signed in as ${user.name} (${user.email})`
              : 'Showing all recent requests submitted on this device. Status updates live from Agent CRM.'}
          </p>
        </div>
        <Link
          to="/marketplace/search"
          className="min-h-[40px] px-4 rounded-xl bg-marigold hover:bg-marigold-deep text-white text-xs font-semibold inline-flex items-center"
        >
          Browse More Packages
        </Link>
      </div>

      {requests.length === 0 ? (
        <div className="bg-white border border-ink/12 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">No booking requests submitted yet.</p>
          <p className="text-xs text-slate-ink">
            Explore packages and click “Request Booking Quote” to connect directly with an agency.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {requests.map((r) => (
            <div key={r.id} className="bg-white border border-ink/12 rounded-2xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-ink">{r.destination} · {r.templateName}</div>
                  <h3 className="font-display text-base font-semibold text-ink mt-0.5">
                    {r.packageName}
                  </h3>
                </div>
                <span className="text-xs font-semibold uppercase tracking-wide text-pine">
                  {r.status}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-ink font-mono">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateIN(r.startDate)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {r.adults}A{r.children > 0 ? `, ${r.children}C` : ''}
                </span>
                <span className="font-semibold text-ink">{formatINR(r.estimatedTotal)}</span>
              </div>
              {r.notes && <p className="text-xs text-slate-ink">“{r.notes}”</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const SignupView: React.FC<{ onOtpCreated: (otp: PendingOtp) => void }> = ({ onOtpCreated }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const code = String(Math.floor(100000 + Math.random() * 900000));
    onOtpCreated({ name: name.trim(), email: email.trim(), phone: phone.trim(), code });
  };

  return (
    <div className="max-w-md mx-auto bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Create Traveler Account</h1>
        <p className="text-xs text-slate-ink mt-1">
          Verify your email with a 6-digit OTP to track quotes and booking requests.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-ink mb-1">Full Name *</label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-ink/20 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-ink mb-1">Email Address *</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-ink/20 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-ink mb-1">WhatsApp / Phone *</label>
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98..."
            className="w-full min-h-[44px] px-3.5 font-mono border border-ink/20 rounded-xl"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-marigold hover:bg-marigold-deep text-white font-semibold text-sm"
        >
          Send 6-Digit Verification Code
        </button>
      </form>
      <p className="text-xs text-center text-slate-ink">
        Already have an account?{' '}
        <Link to="/marketplace/login" className="font-semibold text-ink underline">
          Log In
        </Link>
      </p>
    </div>
  );
};

const VerifyOtpView: React.FC<{
  pendingOtp: PendingOtp | null;
  onVerified: (u: MarketplaceUser) => void;
}> = ({ pendingOtp, onVerified }) => {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');

  if (!pendingOtp) {
    return (
      <div className="max-w-md mx-auto bg-white border border-ink/12 rounded-2xl p-8 text-center space-y-3">
        <p className="text-sm font-semibold text-ink">No pending verification found.</p>
        <Link to="/marketplace/signup" className="text-xs font-semibold text-marigold-deep underline">
          Go to Create Account
        </Link>
      </div>
    );
  }

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (digits.trim() !== pendingOtp.code) {
      setError('Verification code does not match. Please check the 6-digit code above.');
      return;
    }
    onVerified({
      id: Date.now(),
      name: pendingOtp.name,
      email: pendingOtp.email,
      phone: pendingOtp.phone,
      verified: true,
    });
  };

  return (
    <div className="max-w-md mx-auto bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Verify Your Email</h1>
        <p className="text-xs text-slate-ink mt-1">
          Enter the 6-digit code sent to <span className="font-semibold text-ink">{pendingOtp.email}</span>.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-paper border border-ink/12 text-xs flex items-center justify-between">
        <span className="text-slate-ink">Preview OTP Code (No SMTP)</span>
        <span className="font-mono text-base font-bold text-pine tracking-widest">
          {pendingOtp.code}
        </span>
      </div>

      {error && (
        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-4">
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={digits}
          onChange={(e) => setDigits(e.target.value.replace(/[^\d]/g, ''))}
          placeholder="000000"
          className="w-full min-h-[48px] text-center font-mono text-xl tracking-[0.4em] border border-ink/20 rounded-xl focus:outline-none focus:border-marigold"
        />
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-pine hover:bg-pine/90 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
        >
          <CheckCircle2 className="w-4 h-4" />
          Verify & Continue
        </button>
      </form>
    </div>
  );
};

const LoginView: React.FC<{ onLoggedIn: (u: MarketplaceUser) => void }> = ({ onLoggedIn }) => {
  const [email, setEmail] = useState('nikhil.verma@example.com');
  const [name, setName] = useState('Nikhil Verma');
  const [phone, setPhone] = useState('+91 98712 40918');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onLoggedIn({
      id: 101,
      name: name.trim() || email.split('@')[0],
      email: email.trim(),
      phone: phone.trim(),
      verified: true,
    });
  };

  return (
    <div className="max-w-md mx-auto bg-white border border-ink/12 rounded-2xl p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink">Traveler Sign In</h1>
        <p className="text-xs text-slate-ink mt-1">
          Sign in to access your saved booking requests and pre-fill quote details.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <div>
          <label className="block font-semibold text-ink mb-1">Email *</label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-ink/20 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-ink mb-1">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-ink/20 rounded-xl"
          />
        </div>
        <div>
          <label className="block font-semibold text-ink mb-1">Phone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full min-h-[44px] px-3.5 font-mono border border-ink/20 rounded-xl"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[46px] rounded-xl bg-ink hover:bg-ink-soft text-white font-semibold text-sm"
        >
          Sign In
        </button>
      </form>
      <p className="text-xs text-center text-slate-ink">
        New traveler?{' '}
        <Link to="/marketplace/signup" className="font-semibold text-marigold-deep underline">
          Create an Account with OTP
        </Link>
      </p>
    </div>
  );
};
