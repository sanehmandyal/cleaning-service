import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  ClipboardList,
  CalendarCheck,
  SprayCan,
  BadgeCheck,
  MapPin,
  Phone,
  MessageCircle,
  Mail,
  ShieldCheck,
  Sparkles,
  Clock,
  HeartHandshake,
  CheckCircle2,
  Check,
  Building2,
  Home as HomeIcon,
  Layers,
  Award,
  Users,
  CheckSquare,
  HelpCircle,
  Calendar,
  DollarSign,
  Calculator,
  Sliders,
  Wrench,
  Lock,
  Shield,
  Zap,
  FileText,
  Database,
  Search,
  Link2
} from 'lucide-react';
import { useApi, usePageMeta } from '../hooks.js';
import { useSettings } from '../components/Layout.jsx';
import { Loading, Missing, Breadcrumbs, Faqs, Checklist, Paragraphs, Img, SmartImage, EnquiryForm, StarRating } from '../components/Shared.jsx';
import { servicesData, areasData, blogData, defaultHomeContent, defaultAboutContent, defaultPagesContent } from '../data.js';

const getSiteOrigin = () => (typeof window !== 'undefined' ? window.location.origin : 'https://www.riteshcleaningservice.in');

const buildBreadcrumbSchema = (origin, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([path, name], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name,
    item: path ? `${origin}${path}` : `${origin}${typeof window !== 'undefined' ? window.location.pathname : ''}`,
  })),
});

const buildWebPageSchema = (origin, name, description, path, type = 'WebPage') => ({
  '@context': 'https://schema.org',
  '@type': type,
  name,
  description: description || '',
  url: `${origin}${path}`,
  isPartOf: { '@id': `${origin}/#website` },
  about: { '@id': `${origin}/#localbusiness` },
});

export const Hero = ({ h1, sub, badge, bgImage, bgAlt, objectPosition = 'center 25%', children }) => (
  <section className="relative overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-teal-800 text-white py-14 sm:py-20">
    {bgImage ? (
      <>
        <SmartImage
          src={bgImage}
          alt={bgAlt || h1 || 'Ritesh Cleaning Service team in Chandigarh Tricity'}
          eager
          w={1920}
          h={1200}
          objectPosition={objectPosition}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-900/80 to-teal-900/55" />
      </>
    ) : (
      <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#5eead4_1px,transparent_1px)] [background-size:18px_18px]" />
    )}
    <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
      {badge && (
        <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs sm:text-sm font-medium text-teal-100 backdrop-blur-xl mb-4 border border-white/25 shadow-sm">
          <Sparkles size={14} className="text-emerald-300" />
          <span>{badge}</span>
        </div>
      )}
      <h1 className="max-w-3xl text-3xl font-extrabold text-white sm:text-4xl md:text-5xl tracking-tight leading-tight drop-shadow-sm">{h1}</h1>
      {sub && <p className="mt-4 max-w-2xl text-base text-cyan-50 sm:text-lg leading-relaxed">{sub}</p>}
      {children}
    </div>
  </section>
);

export const Ctas = ({ primaryText = 'Book a Cleaning', primaryLink = '/book-cleaning', secondaryText = 'Get a Free Quote', secondaryLink = '/get-a-quote' }) => (
  <div className="mt-8 flex flex-col gap-3 sm:flex-row">
    <Link to={primaryLink} className="btn btn-primary">
      {primaryText} <ArrowRight size={16} />
    </Link>
    <Link to="/locations" className="btn btn-outline">
      Explore Tricity Locations
    </Link>
    <Link to={secondaryLink} className="btn bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-xl">
      {secondaryText}
    </Link>
  </div>
);

export function LocationMapCard() {
  const s = useSettings();
  const embedUrl =
    s.mapEmbedUrl ||
    'https://maps.google.com/maps?q=Pushpa%20Complex%20Sector%2049B%20Chandigarh%20160047&t=&z=15&ie=UTF8&iwloc=&output=embed';
  const directionsUrl =
    'https://www.google.com/maps/search/?api=1&query=Pushpa+Complex+Sector+49B+House+1161+Chandigarh';

  return (
    <div className="glass-surface overflow-hidden border border-teal-200/80">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-teal-100 bg-gradient-to-r from-brand-50/90 to-ocean-50/90 px-5 py-4">
        <div className="flex items-start gap-2.5">
          <MapPin className="text-brand shrink-0 mt-0.5" size={20} />
          <div>
            <p className="text-sm font-bold text-navy-900">{s.businessName || 'Ritesh Cleaning Service'}</p>
            <p className="text-xs text-slate-600">{s.addressLine || 'Pushpa Complex, Sector 49B, House No. 1161, Chandigarh'}</p>
          </div>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary !py-2 !px-3.5 text-xs"
        >
          Open Live Map & Directions
        </a>
      </div>
      <div className="aspect-[16/9] sm:aspect-[21/9] w-full bg-teal-50">
        <iframe
          title="Ritesh Cleaning Service Location — Pushpa Complex, Sector 49B, House No. 1161, Chandigarh"
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
          allowFullScreen
        />
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// SECTION 1: INTERACTIVE PRICE CALCULATOR
// -------------------------------------------------------------
export function InteractivePriceCalculator() {
  const [beds, setBeds] = useState('2');
  const [cleanType, setCleanType] = useState('standard');
  const [freq, setFreq] = useState('biweekly');
  const [addons, setAddons] = useState(['oven']);

  const propertyOptions = {
    '1': { label: '1 Bed / Studio', duration: '2 - 3 Hours', team: '1-2 Technicians' },
    '2': { label: '2 Bedrooms', duration: '3 - 4 Hours', team: '2 Technicians' },
    '3': { label: '3 Bedrooms', duration: '3.5 - 5 Hours', team: '2-3 Technicians' },
    '4': { label: '4+ Bedrooms', duration: '4.5 - 6.5 Hours', team: '3 Technicians' },
    'office': { label: 'Commercial Office', duration: 'Custom / After-Hours', team: 'Commercial Crew' }
  };

  const typeDetails = {
    standard: {
      label: 'Standard Maintenance',
      desc: 'Systematic upkeep of daily living areas, kitchen sanitization, bathrooms & HEPA floor vacuuming.'
    },
    deep: {
      label: 'Intensive Deep Clean',
      desc: 'Detailed scrub targeting baseboards, door frames, stove degreasing & heavy bathroom tile descaling.'
    },
    moveout: {
      label: 'Move-In / Move-Out',
      desc: 'Thorough empty-property reset covering inside cabinets, kitchen appliances, window tracks, and bathroom fittings.'
    }
  };

  const freqDetails = {
    onetime: { label: 'One-Time Visit', note: 'Flexible single session with no ongoing commitment' },
    monthly: { label: 'Monthly Care', note: 'Consistent monthly deep maintenance refresh' },
    biweekly: { label: 'Bi-Weekly Care', note: 'Most popular for busy households; dedicated primary cleaner' },
    weekly: { label: 'Weekly Care', note: 'Maximum pristine upkeep with priority recurring scheduling' }
  };

  const addonOptions = [
    { id: 'oven', label: 'Inside Oven Detailing', desc: 'Baked grease & rack degreasing' },
    { id: 'fridge', label: 'Inside Refrigerator', desc: 'Sanitizing shelves, crispers & interior walls' },
    { id: 'windows', label: 'Interior Window Panes', desc: 'Streak-free glass & sill detailing' },
    { id: 'carpet', label: 'Carpet Steam Extraction', desc: 'Hot water fiber extraction & allergen removal' }
  ];

  const toggleAddon = (id) => {
    setAddons((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <section className="section !py-16">
      <div className="rounded-3xl border-2 border-brand/20 bg-gradient-to-b from-brand-50/60 to-white p-6 sm:p-10 shadow-xl">
        <div className="max-w-2xl mx-auto text-center mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-3.5 py-1 text-xs font-bold text-brand uppercase tracking-wider mb-2">
            <Calculator size={14} /> Interactive Scope & Quote Builder
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">Configure Your Cleaning Scope</h2>
          <p className="mt-2 text-slate-600 text-sm">Select your property size, clean depth, and custom requirements to receive an accurate, transparent written quotation with zero obligation.</p>
        </div>

        <div className="grid gap-10 lg:grid-cols-12 items-start">
          {/* Controls Left */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Property Size */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                1. Select Property Size
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {Object.entries(propertyOptions).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setBeds(k)}
                    className={`rounded-xl border p-3 text-left transition font-medium text-xs sm:text-sm ${
                      beds === k
                        ? 'border-brand bg-brand text-white shadow-md font-bold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand/40'
                    }`}
                  >
                    <p className="font-bold">{v.label}</p>
                    <p className={`text-[11px] mt-1 ${beds === k ? 'text-blue-100' : 'text-slate-500'}`}>{v.team}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Cleaning Depth */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                2. Cleaning Depth
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {Object.entries(typeDetails).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCleanType(k)}
                    className={`rounded-xl border p-3 text-left transition ${
                      cleanType === k
                        ? 'border-brand bg-brand-50 border-2 text-navy-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-brand/30'
                    }`}
                  >
                    <p className="font-bold text-xs sm:text-sm text-navy-900">{v.label}</p>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{v.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Frequency */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                3. Service Frequency
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(freqDetails).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFreq(k)}
                    className={`rounded-xl border p-2.5 text-center transition ${
                      freq === k
                        ? 'border-brand bg-brand text-white font-bold shadow-md'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-brand/30'
                    }`}
                  >
                    <p className="text-xs font-bold">{v.label}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Optional Add-ons */}
            <div>
              <label className="block text-xs font-bold text-navy-900 uppercase tracking-wider mb-2">
                4. Optional Add-On Services
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {addonOptions.map((o) => {
                  const active = addons.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => toggleAddon(o.id)}
                      className={`flex items-start justify-between rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-brand bg-brand-50 text-navy-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-brand/30'
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold text-navy-900">{o.label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{o.desc}</p>
                      </div>
                      <span className={`text-xs font-bold ${active ? 'text-brand' : 'text-slate-400'}`}>
                        {active ? '✓ Added' : '+ Add'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Estimate Summary Right */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-brand/20 bg-white p-6 shadow-lg">
              <h3 className="text-lg font-bold text-navy-900">Custom Scope Summary</h3>
              <p className="text-xs text-slate-500 mt-0.5">All supplies, HEPA equipment & insurance included</p>

              <div className="mt-5 space-y-3 divide-y divide-slate-100 text-xs">
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-500">Property Layout:</span>
                  <span className="font-bold text-navy-900">{propertyOptions[beds].label}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-500">Cleaning Level:</span>
                  <span className="font-bold text-navy-900">{typeDetails[cleanType].label}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-500">Service Cadence:</span>
                  <span className="font-bold text-navy-900">{freqDetails[freq].label}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-500">Estimated Duration:</span>
                  <span className="font-bold text-brand">{propertyOptions[beds].duration}</span>
                </div>
                <div className="pt-2 flex justify-between">
                  <span className="text-slate-500">Assigned Team:</span>
                  <span className="font-bold text-navy-900">{propertyOptions[beds].team}</span>
                </div>
                {addons.length > 0 && (
                  <div className="pt-2">
                    <span className="text-slate-500 block mb-1">Selected Add-Ons:</span>
                    <div className="flex flex-wrap gap-1">
                      {addons.map((a) => (
                        <span key={a} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                          {addonOptions.find((o) => o.id === a)?.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  Every property is uniquely evaluated so you receive an upfront, transparent quote with zero hidden travel charges or arrival surprises.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  to={`/get-a-quote?service=${beds === 'office' ? 'commercial-office-cleaning' : cleanType === 'deep' || cleanType === 'moveout' ? 'deep-cleaning' : 'residential-cleaning'}&beds=${beds}&freq=${freq}`}
                  className="btn btn-primary w-full text-center text-xs sm:text-sm shadow-md"
                >
                  Request Free Written Quotation →
                </Link>
                <Link
                  to="/book-cleaning"
                  className="btn btn-ghost w-full text-center text-xs text-slate-600"
                >
                  Book Direct Consultation Window
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 2: REAL TRANSFORMATIONS (BEFORE & AFTER SHOWCASE)
// -------------------------------------------------------------
export function BeforeAfterShowcase() {
  const st = useSettings();
  const hc = st.homeContent || defaultHomeContent;
  const items = Array.isArray(hc.transformations) && hc.transformations.length > 0
    ? hc.transformations
    : defaultHomeContent.transformations;
  const [activeId, setActiveId] = useState(items[0]?.id || 'kitchen');
  const curr = items.find((x) => x.id === activeId) || items[0];

  return (
    <section className="bg-slate-50 py-16 sm:py-20 border-y border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-brand font-semibold text-xs uppercase tracking-wider">
            {hc.transformationsBadge || 'Service Scope'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">
            {hc.transformationsHeading || 'Cleaning Process & Scope Examples'}
          </h2>
          <p className="mt-2 text-slate-600 text-sm">
            {hc.transformationsSubheading || 'See how our specialized tools and surface-safe techniques handle kitchens, shower glass, living spaces, and empty homes.'}
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex flex-wrap gap-2 justify-center mb-8">
          {items.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveId(v.id)}
              className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition ${
                curr?.id === v.id
                  ? 'bg-navy-900 text-white shadow-lg'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {v.title}
            </button>
          ))}
        </div>

        {/* Card Showcase */}
        {curr && (
          <div className="rounded-3xl bg-white border border-slate-200 shadow-xl overflow-hidden grid lg:grid-cols-12 items-center">
            <div className="lg:col-span-7">
              <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full overflow-hidden bg-slate-100">
                <SmartImage
                  src={curr.image}
                  alt={curr.imageAlt || curr.title}
                  w={1400}
                  h={875}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-navy-900/85 text-teal-100 text-[11px] sm:text-xs font-bold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg backdrop-blur-md border border-white/15">
                  AFTER · Ritesh Cleaning Standard
                </div>
                <div className="hidden sm:flex absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-md rounded-xl p-3 border border-slate-200 shadow-md flex-row items-center justify-between gap-4 text-xs">
                  <span className="font-semibold text-rose-600">Before: {curr.beforeTag}</span>
                  <span className="font-semibold text-emerald-600">After: {curr.afterTag}</span>
                </div>
              </div>
              <div className="sm:hidden bg-slate-50 border-t border-b border-slate-200 px-4 py-3 flex flex-col gap-1 text-xs">
                <span className="font-semibold text-rose-600">Before: {curr.beforeTag}</span>
                <span className="font-semibold text-emerald-600">After: {curr.afterTag}</span>
              </div>
            </div>

          <div className="lg:col-span-5 p-6 sm:p-10 space-y-6">
            <div>
              <span className="text-xs font-bold text-brand uppercase tracking-wider">{curr.room}</span>
              <h3 className="text-2xl font-black text-navy-900 mt-1">{curr.title}</h3>
              <p className="mt-3 text-slate-600 text-sm leading-relaxed">{curr.desc}</p>
            </div>

            <div className="space-y-3 pt-4 border-t border-slate-100 text-xs">
              <div className="flex items-start gap-2">
                <Clock size={16} className="text-brand shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-navy-900">Duration: </span>
                  <span className="text-slate-600">{curr.time} dedicated detailing</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Wrench size={16} className="text-brand shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-navy-900">Technique: </span>
                  <span className="text-slate-600">{curr.method}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-navy-900">Result: </span>
                  <span className="text-slate-600">{curr.result}</span>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link to="/book-cleaning" className="btn btn-primary text-xs w-full text-center">
                Book a Similar Transformation →
              </Link>
            </div>
          </div>
        </div>
        )}
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 3: INSIDE OUR CLEANING TOOLKIT (GREEN SCIENCE & GEAR)
// -------------------------------------------------------------
export function CleaningToolkit() {
  const st = useSettings();
  const hc = st.homeContent || defaultHomeContent;
  const icons = [Sparkles, Layers, ShieldCheck, SprayCan];
  const rawTools = Array.isArray(hc.toolkitItems) && hc.toolkitItems.length > 0
    ? hc.toolkitItems
    : defaultHomeContent.toolkitItems;
  const tools = rawTools.map((t, i) => ({ ...t, icon: icons[i % icons.length] }));

  return (
    <section className="bg-navy-900 text-white py-16 sm:py-20 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-brand-100 font-semibold text-xs uppercase tracking-wider bg-white/10 px-3.5 py-1.5 rounded-full border border-white/15">
            {hc.toolkitBadge || 'Engineering a Deeper Clean'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-4">{hc.toolkitHeading || 'Inside Our Professional Cleaning Toolkit'}</h2>
          <p className="mt-3 text-blue-100 text-sm">{hc.toolkitSubheading || 'We don’t rely on generic grocery store sprays. Here is the hospital-grade equipment and green chemistry our specialists bring to your property.'}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.title} className="rounded-2xl bg-white/5 border border-white/10 p-6 flex flex-col justify-between hover:bg-white/10 transition-colors">
                <div>
                  <div className="w-12 h-12 rounded-xl bg-brand/20 text-brand-100 flex items-center justify-center mb-4">
                    <Icon size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-white">{t.title}</h3>
                  <p className="text-xs font-semibold text-amber-300 mt-1 mb-3">{t.specs}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{t.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 4: 50-POINT ROOM-BY-ROOM CHECKLIST EXPLORER
// -------------------------------------------------------------
export function RoomChecklistExplorer() {
  const st = useSettings();
  const hc = st.homeContent || defaultHomeContent;
  const srcRooms = hc.checklistRooms && Object.keys(hc.checklistRooms).length > 0
    ? hc.checklistRooms
    : defaultHomeContent.checklistRooms;
  const iconsByKey = { kitchen: '🍳', bath: '🚿', living: '🛋️', bed: '🛏️' };
  const rooms = Object.fromEntries(
    Object.entries(srcRooms).map(([k, v]) => [k, { icon: v.icon || iconsByKey[k] || '✨', name: v.name || k, items: Array.isArray(v.items) ? v.items : [] }])
  );
  const [room, setRoom] = useState(Object.keys(rooms)[0] || 'kitchen');
  const current = rooms[room] || Object.values(rooms)[0];

  return (
    <section className="section !py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="text-brand font-semibold text-xs uppercase tracking-wider">{hc.checklistBadge || '50-Point Inspection Standard'}</span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">{hc.checklistHeading || 'Explore What We Clean in Every Room'}</h2>
        <p className="mt-2 text-slate-600 text-sm">{hc.checklistSubheading || 'Every visit is guided by an exhaustive room checklist so no corner or baseboard is ever overlooked.'}</p>
      </div>

      {/* Room Tabs */}
      <div className="flex flex-wrap gap-2 justify-center mb-8">
        {Object.entries(rooms).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => setRoom(k)}
            className={`rounded-2xl px-5 py-3 text-xs sm:text-sm font-bold transition flex items-center gap-2 ${
              room === k
                ? 'bg-brand text-white shadow-lg shadow-brand/20'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <span>{v.icon}</span>
            <span>{v.name} Checklist</span>
          </button>
        ))}
      </div>

      {/* Checklist Content Card */}
      <div className="card !p-8 border-2 border-brand/20 bg-white shadow-lg max-w-4xl mx-auto">
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{current.icon}</span>
            <div>
              <h3 className="text-xl font-bold text-navy-900">{current.name} Standards</h3>
              <p className="text-xs text-slate-500">{current.items.length} verified inspection points</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-600 px-3 py-1 text-xs font-bold">
            <CheckCircle2 size={14} /> Passed Every Visit
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {current.items.map((item) => (
            <div key={item} className="flex items-start gap-2.5 rounded-xl bg-slate-50/70 p-3 text-xs sm:text-sm text-slate-700">
              <Check size={16} className="text-brand shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 5: CLEANER VETTING & SECURITY STANDARDS
// -------------------------------------------------------------
export function CleanerVettingProcess() {
  const st = useSettings();
  const hc = st.homeContent || defaultHomeContent;
  const steps = Array.isArray(hc.vettingSteps) && hc.vettingSteps.length > 0
    ? hc.vettingSteps
    : defaultHomeContent.vettingSteps;

  return (
    <section className="bg-brand-50 py-16 sm:py-20 border-t border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-brand font-semibold text-xs uppercase tracking-wider">{hc.vettingBadge || 'Uncompromising Trust'}</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">{hc.vettingHeading || 'Only the Top 2% of Applicants Clean Your Home'}</h2>
          <p className="mt-2 text-slate-600 text-sm">{hc.vettingSubheading || 'We know inviting someone into your personal living space requires complete confidence. Here is our 4-stage vetting framework.'}</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <div key={s.step} className="card !p-6 bg-white relative flex flex-col justify-between">
              <span className="text-4xl font-black text-brand/15 absolute top-4 right-4">{s.step}</span>
              <div>
                <div className="w-10 h-10 rounded-xl bg-brand text-white flex items-center justify-center font-bold text-sm mb-4">
                  {s.step}
                </div>
                <h3 className="text-base font-bold text-navy-900">{s.title}</h3>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 6: COMMERCIAL & OFFICE SPECIALIZATION
// -------------------------------------------------------------
export function CommercialOfficeFocus() {
  const st = useSettings();
  const cs = st.homeContent?.commercialSection || defaultHomeContent.commercialSection;
  const features = Array.isArray(cs.features) && cs.features.length > 0
    ? cs.features
    : defaultHomeContent.commercialSection.features;

  return (
    <section className="bg-navy-900 text-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <span className="text-brand-100 font-semibold text-xs uppercase tracking-wider bg-white/10 px-3 py-1.5 rounded-full border border-white/15">
              {cs.badge || 'Corporate & Facility Care'}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-4 leading-tight">
              {cs.heading || 'Discreet, Dependable Commercial Office Janitorial Contracts'}
            </h2>
            <p className="mt-4 text-blue-100 text-base leading-relaxed">
              {cs.desc}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {features.map((f) => (
                <div key={f.title} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                  <p className="font-bold text-white text-sm flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-brand-100" /> {f.title}
                  </p>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to={cs.ctaPrimaryLink || '/get-a-quote?service=commercial-office-cleaning'} className="btn btn-primary">
                {cs.ctaPrimaryText || 'Schedule Facility Walkthrough'}
              </Link>
              <Link to={cs.ctaSecondaryLink || '/services/commercial-office-cleaning'} className="btn btn-outline">
                {cs.ctaSecondaryText || 'Office Service Details'}
              </Link>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-2 border-white/10 bg-navy-800">
              <SmartImage
                src={cs.image || '/images/commercial-facility.jpg'}
                alt={cs.imageAlt || 'Spotless modern corporate office corridor with glass partitions and polished flooring'}
                w={1068}
                h={801}
                className="w-full h-full object-cover"
              />
            </div>
            {cs.statNumber && (
              <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:-right-6 rounded-2xl bg-brand p-5 text-white shadow-xl sm:max-w-xs">
                <p className="text-2xl font-black">{cs.statNumber}</p>
                <p className="text-xs text-blue-100 mt-1">{cs.statLabel}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// SECTION 7: 24-HOUR GUARANTEE & INTERACTIVE TOP FAQS
// -------------------------------------------------------------
export function SatisfactionGuaranteeSection() {
  const st = useSettings();
  const topFaqs = (st.pagesContent?.faqsPage?.generalFaqs || defaultPagesContent.faqsPage.generalFaqs).slice(0, 6);

  return (
    <section className="section !py-16">
      <div className="grid gap-12 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl bg-gradient-to-br from-brand-50/90 to-ocean-50/90 backdrop-blur-xl border border-teal-200/80 p-8 shadow-[0_12px_36px_rgba(13,148,136,0.1)]">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-ocean to-brand text-white flex items-center justify-center mb-4 shadow-md">
              <ShieldCheck size={28} />
            </div>
            <h3 className="text-2xl font-extrabold text-navy-900">On-Site Quality Walkthrough</h3>
            <p className="mt-3 text-slate-700 text-sm leading-relaxed">
              We stand behind our glass, silicone sealing, water tank, and deep cleaning craftsmanship. Before leaving your property, we inspect every zone with you on-site.
            </p>
            <div className="mt-6 pt-4 border-t border-teal-200/60 flex items-center gap-3">
              <div className="text-xs font-bold text-navy-900">
                <p>✓ Sector 49B Chandigarh Local Team</p>
                <p className="text-slate-600 font-normal">Direct Helpline: {st.phone || '8264495171'}</p>
              </div>
            </div>
          </div>

          <div className="card !p-6">
            <h4 className="font-bold text-navy-900 text-sm mb-2">Have a Question for Chandigarh Tricity?</h4>
            <p className="text-xs text-slate-600 mb-4">Call or message {st.phone || '8264495171'} 7 days a week for fast estimates.</p>
            <div className="flex gap-2">
              <Link to="/contact" className="btn btn-primary !py-2 text-xs flex-1">
                Contact Us
              </Link>
              <Link to="/faqs" className="btn btn-ghost !py-2 text-xs flex-1">
                View All FAQs
              </Link>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <span className="text-brand font-semibold text-xs uppercase tracking-wider">Quick Answers</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1 mb-6">Frequently Asked Questions</h2>
          <Faqs items={topFaqs} />
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// HOW IT WORKS: 3 EASY STEPS
// -------------------------------------------------------------
export function HowItWorksSection() {
  const st = useSettings();
  const hiw = st.homeContent?.howItWorks || defaultHomeContent.howItWorks;
  const icons = [CalendarCheck, ShieldCheck, Sparkles];
  const rawSteps = Array.isArray(hiw.steps) && hiw.steps.length > 0 ? hiw.steps : defaultHomeContent.howItWorks.steps;
  const steps = rawSteps.map((item, i) => ({ ...item, icon: icons[i % icons.length] }));

  return (
    <section className="section !py-16">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="text-brand font-semibold text-xs uppercase tracking-wider bg-brand-50 border border-brand/20 px-3.5 py-1.5 rounded-full">
          {hiw.badge || 'Effortless Experience'}
        </span>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-4">{hiw.heading || 'How Ritesh Cleaning Service Works'}</h2>
        <p className="mt-2 text-slate-600 text-sm">{hiw.subheading || 'Three straightforward steps to an immaculate, healthier home or office.'}</p>
      </div>
      <div className="grid gap-8 md:grid-cols-3 relative">
        {steps.map((st, i) => {
          const Icon = st.icon;
          return (
            <div key={st.num} className="card relative !p-8 border-2 border-slate-100 hover:border-brand/40 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center font-bold">
                    <Icon size={24} />
                  </div>
                  <span className="text-3xl font-black text-slate-200">{st.num}</span>
                </div>
                <h3 className="text-xl font-bold text-navy-900 mb-2">{st.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{st.desc}</p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs font-semibold text-brand">
                <span>Step {i + 1} of 3</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// HOMEPAGE SERVICE PACKAGES & SCOPES (NO FAKE PRICES)
// -------------------------------------------------------------
export function HomePricingPackages() {
  const plans = [
    {
      name: 'Standard Home Clean',
      slug: 'residential-cleaning',
      badge: 'Popular for Homes',
      quoteNote: 'Custom quote based on bedrooms & bathrooms',
      desc: 'Regular scheduled care for apartments, condos, and single-family houses.',
      features: [
        'Dusting all reachable surfaces, tables & shelves',
        'Hospital-grade HEPA vacuuming of floors & rugs',
        'Damp-mopping hardwood, tile & laminate floors',
        'Complete bathroom sanitization & mirror shine',
        'Kitchen countertops, sink & stove exterior scrub',
        'Emptying trash receptacles & replacing liners'
      ]
    },
    {
      name: 'Intensive Deep Clean',
      slug: 'deep-cleaning',
      badge: 'Recommended 1st Clean',
      quoteNote: 'Custom quote based on square footage & condition',
      desc: 'Meticulous top-to-bottom scrub targeting hardened grime and neglected corners.',
      features: [
        'Everything in Standard Home Clean',
        'Hand-wiping baseboards, door moldings & switch plates',
        'Heavy stove & range hood grease removal',
        'Deep bathroom tile grout descaling & shower scrub',
        'Ceiling fan blades, light fixtures & air vent detail',
        'Under and behind accessible light furniture'
      ]
    },
    {
      name: 'Move-In / Move-Out Clean',
      slug: 'deep-cleaning',
      badge: 'Move-In / Handover Ready',
      quoteNote: 'Tailored quote covering all appliances & cabinets',
      desc: 'Designed specifically to satisfy strict landlord and leasing office standards.',
      features: [
        'Deep cleaning inside all empty kitchen cabinets & drawers',
        'Inside oven & refrigerator degreasing & sanitize',
        'Detailed wall scuff wipe-down & switch plates',
        'Inside all bedroom closets, shelves & hangers',
        'Window sills, window tracks & sliding door tracks',
        'On-site walkthrough before final sign-off'
      ]
    }
  ];

  return (
    <section className="bg-slate-50 py-16 sm:py-20 border-y border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-brand font-semibold text-xs uppercase tracking-wider bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-sm">
            Simple & Transparent
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-4">
            Cleaning Packages & Service Scope
          </h2>
          <p className="mt-2 text-slate-600 text-sm">
            All services include equipped local cleaners, HEPA vacuuming, surface-safe supplies, and an on-site quality walkthrough before wrap-up.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3 items-stretch">
          {plans.map((p) => (
            <div
              key={p.name}
              className="card relative flex flex-col justify-between !p-8 bg-white border-2 hover:border-brand transition-all duration-300 shadow-sm hover:shadow-xl"
            >
              {p.badge && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3.5 py-1 text-xs font-bold text-white uppercase tracking-wider shadow-md">
                  {p.badge}
                </span>
              )}
              <div>
                <h3 className="text-2xl font-extrabold text-navy-900">{p.name}</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">{p.desc}</p>
                <div className="mt-5 rounded-xl bg-brand-50/60 border border-brand/20 p-3">
                  <p className="text-xs font-bold text-brand">{p.quoteNote}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Transparent written quotation · No obligation</p>
                </div>
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <p className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">Included in this clean:</p>
                  <ul className="space-y-2.5 text-xs text-slate-700">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check size={14} className="text-brand shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-8 pt-4 border-t border-slate-100 flex flex-col gap-2">
                <Link to={`/get-a-quote?service=${p.slug}`} className="btn btn-primary w-full text-center text-xs sm:text-sm">
                  Request Quote for {p.name.split(' ')[0]}
                </Link>
                <Link to={`/services/${p.slug}`} className="btn btn-ghost !py-2 text-xs text-center text-slate-600">
                  View Full Service Inclusions →
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
              <CalendarCheck size={24} />
            </div>
            <div>
              <h4 className="font-bold text-navy-900 text-sm sm:text-base">Need regular weekly or bi-weekly maintenance?</h4>
              <p className="text-xs sm:text-sm text-slate-500">Recurring clients receive preferred booking windows, dedicated staff, and loyalty quotation rates.</p>
            </div>
          </div>
          <Link to="/get-a-quote" className="btn btn-primary whitespace-nowrap text-xs sm:text-sm">
            Get Recurring Quote →
          </Link>
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// OPERATIONS & ADMIN CONTROL CENTER
// -------------------------------------------------------------
export function AdminPanelSection() {
  const [activeTab, setActiveTab] = useState('crm');

  const modules = [
    {
      id: 'crm',
      title: 'Leads & Enquiries CRM',
      badge: 'Real-Time Sync',
      icon: Users,
      desc: 'Centralized customer inquiry & booking dispatch engine. Instant lead capture, status tracking (new, contacted, quoted, won), and verified customer logs.',
      metrics: [
        { label: 'Booking Requests', val: 'Direct Pipeline' },
        { label: 'Status Controls', val: 'New / Quoted / Won' },
        { label: 'Response Target', val: '< 15 mins' }
      ],
      link: '/admin/enquiries',
      linkText: 'Open Enquiries CRM'
    },
    {
      id: 'cms',
      title: 'Content & Services CMS',
      badge: 'Live MongoDB',
      icon: Layers,
      desc: 'Instant editorial control over residential & commercial service pages, service areas, project photo galleries, and customer FAQs without touching code.',
      metrics: [
        { label: 'Catalog Items', val: 'Services & Areas' },
        { label: 'Asset Management', val: 'Local CDN Images' },
        { label: 'Publishing', val: 'Zero Code Required' }
      ],
      link: '/admin/services',
      linkText: 'Manage Service Catalog'
    },
    {
      id: 'seo',
      title: 'Technical SEO & Audit Suite',
      badge: '0 Errors Verified',
      icon: Search,
      desc: 'Automated 100% on-page compliance engine. Real-time meta title/description checks, canonical URL enforcement, XML sitemaps, and 301 redirects.',
      metrics: [
        { label: 'Audit Status', val: '100% Passing' },
        { label: 'Sitemap XML', val: 'Auto-Generated' },
        { label: '301 Engine', val: 'Live Redirects' }
      ],
      link: '/admin/seo',
      linkText: 'View SEO Health Monitor'
    },
    {
      id: 'outreach',
      title: 'Local Citations & Outreach CRM',
      badge: 'Active Tracking',
      icon: Link2,
      desc: 'Google Business Profile citation tracker, NAP consistency monitor, directory listings, and high-domain authority backlink outreach pipeline.',
      metrics: [
        { label: 'NAP Consistency', val: 'Verified 100%' },
        { label: 'Directory Citations', val: 'Top Local Tiers' },
        { label: 'Verification', val: 'Live URL Crawler' }
      ],
      link: '/admin/citations',
      linkText: 'Explore Citations & Backlinks'
    }
  ];

  const currentModule = modules.find((m) => m.id === activeTab) || modules[0];
  const IconComp = currentModule.icon;

  return (
    <section id="admin-panel" className="bg-gradient-to-b from-slate-900 via-navy-900 to-slate-900 py-16 sm:py-20 text-white relative overflow-hidden border-t border-slate-800">
      {/* Subtle background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-brand-500/10 blur-3xl pointer-events-none rounded-full" />
      
      <div className="mx-auto max-w-6xl px-4 sm:px-6 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center gap-2 text-brand-300 font-semibold text-xs uppercase tracking-wider bg-brand-500/15 border border-brand-400/30 px-3.5 py-1.5 rounded-full mb-4">
            <Lock size={12} className="text-brand-300" />
            Operations Command Center
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            Integrated Admin & Operations Panel
          </h2>
          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            The full-stack management hub powering Ritesh Cleaning Service. Control client bookings, edit services in real-time, monitor technical SEO performance, and orchestrate backlink campaigns from one secure dashboard.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {modules.map((m) => {
            const TabIcon = m.icon;
            const isSelected = activeTab === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveTab(m.id)}
                className={`p-4 rounded-xl text-left border transition-all duration-200 flex flex-col justify-between ${
                  isSelected
                    ? 'bg-brand-600/20 border-brand-400 text-white shadow-lg shadow-brand-500/10 -translate-y-0.5'
                    : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:border-white/20'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className={`p-2 rounded-lg ${isSelected ? 'bg-brand-500 text-white' : 'bg-white/10 text-slate-300'}`}>
                    <TabIcon size={18} />
                  </div>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    isSelected ? 'bg-brand-400/20 text-brand-300 border border-brand-400/30' : 'bg-white/10 text-slate-400'
                  }`}>
                    {m.badge}
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">{m.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-1">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Tab Preview Card */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 sm:p-8 backdrop-blur-md shadow-2xl">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
                <ShieldCheck size={14} /> Production Enterprise Control
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-3">
                <IconComp size={28} className="text-brand-400" />
                {currentModule.title}
              </h3>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                {currentModule.desc}
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                {currentModule.metrics.map((met, idx) => (
                  <div key={idx} className="bg-navy-950/70 border border-slate-700/60 p-3 rounded-xl text-center">
                    <p className="text-xs text-slate-400 font-medium">{met.label}</p>
                    <p className="text-sm sm:text-base font-bold text-white mt-1 text-brand-300">{met.val}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4">
                <Link
                  to={currentModule.link}
                  className="btn btn-primary !py-2.5 !px-5 text-sm flex items-center gap-2 shadow-lg shadow-brand-500/25"
                >
                  {currentModule.linkText} <ArrowRight size={15} />
                </Link>
                <Link
                  to="/admin"
                  className="px-4 py-2.5 rounded-lg border border-slate-600 bg-slate-700/50 hover:bg-slate-700 text-white font-semibold text-sm transition-colors flex items-center gap-2"
                >
                  <Sliders size={15} /> Launch Main Dashboard
                </Link>
                <Link
                  to="/admin/login"
                  className="text-xs text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 underline decoration-slate-600 underline-offset-4"
                >
                  <Lock size={12} /> Sign In with Credentials
                </Link>
              </div>
            </div>

            {/* Visual Control Mockup / Live State */}
            <div className="lg:col-span-5 bg-navy-950 rounded-xl border border-slate-700/80 p-5 shadow-inner">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 text-xs">
                <div className="flex items-center gap-2 text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="font-mono text-slate-300">ritesh-cms // live</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">Auth: JWT Session</span>
              </div>

              {/* Dynamic preview details based on active tab */}
              {activeTab === 'crm' && (
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <div>
                      <p className="text-white font-semibold">Deep Clean (3-BHK Residence)</p>
                      <p className="text-[11px] text-slate-400">Sector 49B, Chandigarh</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">NEW INQUIRY</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <div>
                      <p className="text-white font-semibold">Commercial Office Weekly</p>
                      <p className="text-[11px] text-slate-400">IT City, Mohali</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">QUOTED</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <div>
                      <p className="text-white font-semibold">Glass & Silicone Sealing</p>
                      <p className="text-[11px] text-slate-400">VIP Road, Zirakpur</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30">BOOKED</span>
                  </div>
                </div>
              )}

              {activeTab === 'cms' && (
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Services: Glass & Deep Cleaning</span>
                    <span className="text-emerald-400 text-[11px]">Published (Mongoose)</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Service Area: Chandigarh Tricity</span>
                    <span className="text-emerald-400 text-[11px]">Published (Mongoose)</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Blog: Water Tank Hygiene Guide</span>
                    <span className="text-emerald-400 text-[11px]">Published (Mongoose)</span>
                  </div>
                </div>
              )}

              {activeTab === 'seo' && (
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">On-Page Compliance</span>
                    <span className="text-emerald-400 font-bold">100% Score</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Sitemap Index</span>
                    <span className="text-emerald-400">/sitemap.xml (Active)</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Schema.org LocalBusiness</span>
                    <span className="text-emerald-400">JSON-LD Injected</span>
                  </div>
                </div>
              )}

              {activeTab === 'outreach' && (
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Google Business Profile</span>
                    <span className="text-emerald-400">NAP 100% Match</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Local Chamber Directory</span>
                    <span className="text-emerald-400">Verified Citation</span>
                  </div>
                  <div className="p-2.5 rounded bg-slate-800/60 border border-slate-700/50 flex justify-between items-center">
                    <span className="text-white">Property Mgmt Alliance</span>
                    <span className="text-brand-300">In Outreach Review</span>
                  </div>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5"><Database size={13} className="text-brand-400" /> MongoDB 8.2 Connected</span>
                <span className="flex items-center gap-1.5"><Shield size={13} className="text-emerald-400" /> Role: System Admin</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Links Footer Bar */}
        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-300">Direct Admin Navigation:</span>
            <span className="hidden sm:inline">Access backend control views directly</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/admin" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">Dashboard</Link>
            <Link to="/admin/enquiries" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">Enquiries CRM</Link>
            <Link to="/admin/seo" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">SEO Engine</Link>
            <Link to="/admin/services" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">Services CMS</Link>
            <Link to="/admin/areas" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">Areas CMS</Link>
            <Link to="/admin/settings" className="hover:text-brand-300 transition-colors bg-white/5 px-2.5 py-1 rounded border border-white/10">Site Settings</Link>
            <Link to="/admin/login" className="text-brand-300 hover:text-white font-semibold transition-colors flex items-center gap-1">
              <Lock size={11} /> Admin Login →
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// -------------------------------------------------------------
// RECENT BLOG & EXPERT GUIDES
// -------------------------------------------------------------
export function RecentBlogSection({ blogs }) {
  const articles = (blogs && blogs.length > 0 ? blogs : blogData).slice(0, 3);

  return (
    <section className="bg-slate-50 py-16 sm:py-20 border-t border-slate-200">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-brand font-semibold text-xs uppercase tracking-wider bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-sm">
              Cleaning Insights & Checklists
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-4">
              Latest Cleaning Guides & Tips
            </h2>
            <p className="mt-2 text-slate-600 text-sm">
              Expert advice from our master technicians on maintenance, stain removal, and hygiene.
            </p>
          </div>
          <Link to="/blog" className="btn btn-ghost whitespace-nowrap self-start sm:self-auto font-semibold text-sm">
            Browse All Guides →
          </Link>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {articles.map((p) => (
            <Link
              key={p.slug}
              to={`/blog/${p.slug}`}
              className="card group overflow-hidden !p-0 transition hover:shadow-xl hover:-translate-y-1 bg-white"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <SmartImage
                  src={p.heroImage || '/images/blog-deepclean.jpg'}
                  alt={p.heroImageAlt || p.title}
                  w={800}
                  h={500}
                  objectPosition="center 25%"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6">
                <p className="text-[11px] font-semibold text-brand uppercase tracking-wider">
                  {p.author || 'Ritesh Cleaning Service'} · {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Guide'}
                </p>
                <h3 className="text-lg font-bold text-navy-900 group-hover:text-brand transition-colors mt-2 line-clamp-2">
                  {p.title}
                </h3>
                <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {p.excerpt}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                  Read Article <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export const ServiceCard = ({ s }) => (
  <Link
    to={`/services/${s.slug}`}
    className="card group flex flex-col justify-between overflow-hidden !p-0 transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
  >
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
      <SmartImage
        src={s.heroImage || '/images/service-home.jpg'}
        alt={s.heroImageAlt || s.name}
        w={700}
        h={438}
        objectPosition="center 30%"
        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
      <div className="absolute top-3 left-3">
        <span className="rounded-full bg-navy-900/80 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white capitalize">
          {s.category}
        </span>
      </div>
    </div>
    <div className="flex flex-1 flex-col justify-between p-6">
      <div>
        <h3 className="text-xl font-bold text-navy-900 group-hover:text-brand transition-colors">{s.name}</h3>
        <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">{s.summary}</p>
      </div>
      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 line-clamp-1">
          {s.priceNote?.split('.')[0] || 'Custom quotation available'}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-brand shrink-0">
          Details <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </div>
  </Link>
);

function parseSectionOverrides(gallery) {
  const map = {};
  for (const g of gallery || []) {
    if (g.serviceSlug === '__cms_override__' && g.areaSlug) {
      let parsed = {};
      try {
        if (g.caption && g.caption.startsWith('{')) parsed = JSON.parse(g.caption);
      } catch { /* ignore */ }
      map[g.areaSlug] = { image: g.image, alt: g.alt, ...parsed };
    }
  }
  return map;
}

function CmsVideoPlayer({ item, galleryRaw, idx }) {
  const [blobUrl, setBlobUrl] = useState('');
  const isChunked = String(item.url || '').startsWith('cms-video://');
  const videoId = isChunked ? item.url.slice('cms-video://'.length) : '';

  useEffect(() => {
    if (!isChunked || !videoId) return;
    const chunks = (galleryRaw || [])
      .filter((g) => g.serviceSlug === '__cms_video_chunk__' && g.areaSlug === videoId)
      .sort((a, b) => Number(a.caption || 0) - Number(b.caption || 0));
    if (!chunks.length) return;
    const mime = chunks[0].alt || 'video/mp4';
    const byteArrays = chunks.map((c) => {
      const bin = atob(c.image || '');
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    });
    const blob = new Blob(byteArrays, { type: mime });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [isChunked, videoId, galleryRaw]);

  const ytMatch = String(item.url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${ytMatch[1]}`}
        title={item.label || `Cleaning video ${idx + 1}`}
        className="w-full aspect-video border-0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  const src = isChunked ? blobUrl : item.url;
  if (!src) {
    return <div className="aspect-video w-full flex items-center justify-center text-xs text-slate-300">Loading video…</div>;
  }
  return (
    <video
      controls
      playsInline
      preload="metadata"
      src={src}
      className="w-full aspect-video object-contain bg-navy-950"
      aria-label={item.label || `Ritesh Cleaning Service video ${idx + 1}`}
    >
      Your browser does not support HTML5 video playback.
    </video>
  );
}

export function Home() {
  const st = useSettings();
  const baseHc = st.homeContent || defaultHomeContent;
  const { data: servicesDataApi } = useApi('/public/services');
  const { data: areasDataApi } = useApi('/public/areas');
  const { data: reviews } = useApi('/public/testimonials');
  const { data: galleryRaw } = useApi('/public/gallery');
  const { data: blogsDataApi } = useApi('/public/blog');

  const overrides = parseSectionOverrides(galleryRaw);
  const hc = {
    ...baseHc,
    ...(overrides.homeHero
      ? {
          ...overrides.homeHero,
          heroImage: overrides.homeHero.image || baseHc.heroImage,
          heroImageAlt: overrides.homeHero.alt || baseHc.heroImageAlt,
        }
      : {}),
    ...(overrides.videoShowcase?.videoShowcase ? { videoShowcase: overrides.videoShowcase.videoShowcase } : {}),
  };
  const vs = hc.videoShowcase || {
    enabled: true,
    badge: 'Our Team in Action',
    heading: 'Real Cleaning & Sealing Work Across Chandigarh Tricity',
    subheading: 'Watch how our trained crew handles glass cleaning, silicone sealing, water tank sanitization, and deep property care with professional equipment.',
    items: [
      { type: 'video', url: '/videos/cleaning-showcase.mp4', label: 'Ritesh Cleaning Service on-site cleaning demonstration video 1' },
      { type: 'video', url: '/videos/cleaning-showcase-2.mp4', label: 'Ritesh Cleaning Service on-site cleaning demonstration video 2' },
    ],
  };
  const vsItems = Array.isArray(vs.items) ? vs.items.filter((x) => x && x.url) : [];
  const gallery = (galleryRaw || []).filter((g) => !String(g.serviceSlug || '').startsWith('__cms_'));

  const services = servicesDataApi !== null ? servicesDataApi : servicesData;
  const areas = areasDataApi !== null ? areasDataApi : areasData;
  const blogs = blogsDataApi !== null ? blogsDataApi : blogData;
  const highlights = Array.isArray(hc.heroHighlights) && hc.heroHighlights.length > 0 ? hc.heroHighlights : defaultHomeContent.heroHighlights;
  const promo = hc.promoBanner || {};
  const cta = hc.ctaBanner || defaultHomeContent.ctaBanner;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.riteshcleaningservice.in';
  const brand = st.businessName || 'Ritesh Cleaning Service';
  const sameAs = Object.values(st.social || {}).filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));

  usePageMeta(
    st.homeMetaTitle || `${brand} | ${st.tagline || 'Chandigarh Tricity Cleaning'}`,
    st.homeMetaDescription || st.tagline,
    {
      canonical: `${origin}/`,
      keywords: 'cleaning services in Chandigarh, Ritesh Cleaning Service, glass cleaning Chandigarh, silicone sealing Chandigarh, water tank cleaning Chandigarh, home deep cleaning Mohali Zirakpur Kharar Derabassi',
      ogImage: st.defaultOgImage || hc.heroImage || '/images/hero-home.jpg',
      schemas: [
        { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${origin}/#website`, name: brand, url: `${origin}/` },
        {
          '@context': 'https://schema.org',
          '@type': 'HomeAndConstructionBusiness',
          '@id': `${origin}/#localbusiness`,
          name: brand,
          description: st.businessDescription || st.tagline,
          url: `${origin}/`,
          logo: `${origin}/images/ritesh-logo.png`,
          image: `${origin}/images/hero-home.jpg`,
          telephone: st.phone || '8264495171',
          email: st.email || 'contact@riteshcleaning.in',
          openingHours: st.openingHours || 'Mo-Su 07:30-20:00',
          address: {
            '@type': 'PostalAddress',
            streetAddress: st.addressLine || 'Pushpa Complex, Sector 49B, House No. 1161, Chandigarh',
            addressLocality: 'Chandigarh',
            addressRegion: 'CH',
            postalCode: '160047',
            addressCountry: 'IN',
          },
          areaServed: ['Chandigarh', 'Mohali', 'Zirakpur', 'Kharar', 'Derabassi'].map((city) => ({ '@type': 'City', name: city })),
          hasMap: 'https://www.google.com/maps/search/?api=1&query=Pushpa+Complex+Sector+49B+House+1161+Chandigarh',
          ...(sameAs.length ? { sameAs } : {}),
        },
      ],
    }
  );

  return (
    <>
      <Hero
        badge={hc.heroBadge || 'Residential, Commercial, Glass & Tank Cleaning'}
        h1={hc.heroTitle || st.tagline || 'Flawless Cleaning for Homes & Workplaces'}
        sub={hc.heroSubtitle || 'Experience spotless, healthy living spaces with our bonded, background-checked cleaning specialists.'}
        bgImage={hc.heroImage || '/images/hero-home.jpg'}
        bgAlt={hc.heroImageAlt || 'Professional residential and commercial cleaning team at work'}
        objectPosition="center 22%"
      >
        <div className="mt-6 flex flex-wrap items-center gap-4 text-sm text-blue-100">
          {highlights.map((item, idx) => (
            <div key={item} className="flex items-center gap-2">
              {idx > 0 && <span className="hidden sm:inline text-white/40 mr-2">·</span>}
              {idx === 0 ? <ShieldCheck size={16} className="text-emerald-400" /> : idx === 1 ? <Sparkles size={16} className="text-amber-300" /> : <CheckCircle2 size={16} className="text-blue-300" />}
              <span className={idx === 0 ? 'font-semibold text-white' : ''}>{item}</span>
            </div>
          ))}
        </div>
        <Ctas
          primaryText={hc.heroPrimaryCtaText || 'Book a Cleaning'}
          primaryLink={hc.heroPrimaryCtaLink || '/book-cleaning'}
          secondaryText={hc.heroSecondaryCtaText || 'Get a Free Quote'}
          secondaryLink={hc.heroSecondaryCtaLink || '/get-a-quote'}
        />
      </Hero>

      {/* On-Site Cleaning Video & Work Showcase */}
      {vs.enabled !== false && vsItems.length > 0 && (
        <section className="border-y border-blue-100/80 bg-white/80 backdrop-blur-sm py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl space-y-3">
                {vs.badge && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 border border-blue-200/80 px-3.5 py-1 text-xs font-bold text-brand uppercase tracking-wider">
                    {vs.badge}
                  </span>
                )}
                <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 leading-tight">
                  {vs.heading || 'Real Cleaning & Sealing Work Across Chandigarh Tricity'}
                </h2>
                {vs.subheading && (
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    {vs.subheading}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/book-cleaning" className="btn btn-primary text-xs sm:text-sm">
                  Book a Cleaning <ArrowRight size={15} />
                </Link>
                <a href={`tel:${st.phone || '8264495171'}`} className="btn btn-ghost text-xs sm:text-sm">
                  <Phone size={15} className="text-brand" /> Call {st.phone || '8264495171'}
                </a>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              {vsItems.map((item, idx) => (
                <div key={`${item.url}-${idx}`} className="overflow-hidden rounded-2xl border border-blue-100 bg-navy-950 shadow-[0_14px_40px_rgba(0,44,106,0.14)]">
                  {item.type === 'image' ? (
                    <div className="aspect-video w-full bg-slate-100">
                      <SmartImage
                        src={item.url}
                        alt={item.label || 'Ritesh Cleaning Service work photo'}
                        w={1200}
                        h={675}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <CmsVideoPlayer item={item} galleryRaw={galleryRaw} idx={idx} />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Optional Admin-Controlled Promotional Banner */}
      {promo.enabled && promo.heading && (
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
          <div className="rounded-3xl border border-brand/20 bg-gradient-to-r from-brand-50 via-white to-blue-50 overflow-hidden shadow-md grid md:grid-cols-12 items-center">
            <div className="md:col-span-7 p-6 sm:p-8 space-y-3">
              {promo.badge && <span className="inline-block rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand uppercase tracking-wider">{promo.badge}</span>}
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">{promo.heading}</h2>
              {promo.text && <p className="text-sm text-slate-600 leading-relaxed">{promo.text}</p>}
              {promo.ctaText && (
                <div className="pt-2">
                  <Link to={promo.ctaLink || '/get-a-quote'} className="btn btn-primary text-xs sm:text-sm">
                    {promo.ctaText} <ArrowRight size={15} />
                  </Link>
                </div>
              )}
            </div>
            {promo.image && (
              <div className="md:col-span-5 aspect-[16/10] h-full w-full overflow-hidden bg-slate-100">
                <SmartImage src={promo.image} alt={promo.imageAlt || promo.heading} w={800} h={500} className="h-full w-full object-cover" />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3-Step Process */}
      {hc.showHowItWorksOnHome !== false && <HowItWorksSection />}

      {/* Services Grid */}
      {hc.showServicesOnHome !== false && (
        <section className="section">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-brand font-semibold text-sm tracking-wide uppercase">{hc.servicesBadge || 'What We Offer'}</span>
            <h2 className="text-3xl sm:text-4xl mt-1">{hc.servicesHeading || 'Tailored Cleaning Solutions'}</h2>
            <p className="mt-3 text-slate-600">{hc.servicesSubheading || 'From recurring weekly maintenance to intensive deep cleans and corporate offices, choose the service that fits your schedule.'}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(services || []).map((s) => (
              <ServiceCard key={s.slug} s={s} />
            ))}
          </div>
          <div className="mt-10 text-center">
            <Link to="/services" className="btn btn-ghost font-semibold">
              View All Services & Inclusions →
            </Link>
          </div>
        </section>
      )}

      {/* Optional Integrated Admin & Operations Control Center */}
      {!!hc.showAdminShowcaseOnHome && <AdminPanelSection />}

      {/* Project Gallery Section on Home */}
      {hc.showGalleryOnHome !== false && gallery?.length > 0 && (
        <section className="section">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-brand font-semibold text-xs uppercase tracking-wider">Recent Work</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">Our Cleaning Showcase</h2>
              <p className="mt-2 text-slate-600 text-sm">Real photography from recent residential and commercial projects.</p>
            </div>
            <Link to="/gallery" className="btn btn-ghost text-sm font-semibold self-start sm:self-auto">View Full Gallery →</Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.slice(0, 6).map((g) => (
              <figure key={g._id} className="group overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-lg transition">
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <SmartImage src={g.image} alt={g.alt} w={800} h={600} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </div>
                {g.caption && <figcaption className="p-4 text-xs sm:text-sm font-medium text-navy-900 border-t border-slate-100">{g.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Optional Admin-Controlled Verified Testimonials on Home */}
      {hc.showTestimonialsOnHome && reviews?.length > 0 && (
        <section className="bg-slate-50 py-16 border-t border-slate-200">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-brand font-semibold text-xs uppercase tracking-wider">Verified Client Feedback</span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 mt-1">What Our Clients Say</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {reviews.slice(0, 3).map((r) => (
                <figure key={r._id} className="card flex flex-col justify-between bg-white">
                  <div>
                    <StarRating rating={5} size={16} />
                    <blockquote className="mt-4 text-sm text-slate-700 leading-relaxed italic">“{r.text}”</blockquote>
                  </div>
                  <figcaption className="mt-6 pt-4 border-t border-slate-100 text-xs">
                    <p className="font-bold text-navy-900 text-sm">{r.name}</p>
                    {r.location && <p className="text-slate-500">{r.location}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Cleaning Guides & Blog Articles */}
      {hc.showBlogOnHome !== false && <RecentBlogSection blogs={blogs} />}

      {/* Locations We Serve + Live Google Maps Pin */}
      {areas?.length > 0 && (
        <section className="bg-gradient-to-b from-brand-50/80 via-ocean-50/50 to-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
            <div className="text-center max-w-2xl mx-auto">
              <span className="text-brand font-semibold text-sm tracking-wide uppercase">Chandigarh Tricity Service Areas</span>
              <h2 className="text-3xl sm:text-4xl mt-1">Where We Clean</h2>
              <p className="mt-2 text-slate-600">Dedicated local crews operating from Pushpa Complex, Sector 49B, House No. 1161, Chandigarh across all 5 Tricity areas.</p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {areas.map((a) => (
                <Link
                  key={a.slug}
                  to={`/locations/${a.slug}`}
                  className="card group overflow-hidden !p-0 transition hover:shadow-lg hover:-translate-y-1"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-teal-50">
                    <SmartImage
                      src={a.heroImage || '/images/area-downtown.jpg'}
                      alt={a.heroImageAlt || `Cleaning services in ${a.name}`}
                      w={600}
                      h={375}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-navy-900 group-hover:text-brand transition-colors flex items-center gap-1.5 text-base">
                      <MapPin size={16} className="text-brand shrink-0" /> {a.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{a.intro}</p>
                  </div>
                </Link>
              ))}
            </div>

            <LocationMapCard />
          </div>
        </section>
      )}

      {/* SECTION 7: Guarantee & Interactive FAQs */}
      <SatisfactionGuaranteeSection />

      {/* Free Quote Banner */}
      <section className="bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2 items-center">
            <div className="text-white">
              <span className="text-teal-200 font-semibold text-sm uppercase tracking-wider">{cta.badge || 'Fast Local Response · 8264495171'}</span>
              <h2 className="text-3xl sm:text-4xl text-white font-extrabold mt-1">{cta.heading || 'Book Your Cleaning in Chandigarh Tricity Today'}</h2>
              <p className="mt-4 text-cyan-50/90 leading-relaxed text-base">
                {cta.subheading || 'Tell us your location (Chandigarh, Mohali, Zirakpur, Kharar, or Derabassi) and cleaning requirement for an instant quote.'}
              </p>
              <div className="mt-8 space-y-3">
                {(cta.bullets || defaultHomeContent.ctaBanner.bullets).map((b) => (
                  <div key={b} className="flex items-center gap-3">
                    <div className="rounded-full bg-white/15 backdrop-blur-md p-2 text-teal-200 border border-white/15">
                      <CheckCircle2 size={18} />
                    </div>
                    <span className="text-sm text-slate-100">{b}</span>
                  </div>
                ))}
              </div>
              <div className="mt-8 pt-6 border-t border-white/15">
                <ContactLines light />
              </div>
            </div>
            <div className="rounded-3xl bg-white/95 backdrop-blur-xl p-6 sm:p-8 shadow-2xl border border-white/60">
              <h3 className="text-xl font-bold text-navy-900 mb-1">{cta.formTitle || 'Request a Free Quote'}</h3>
              <p className="text-xs text-slate-500 mb-6">{cta.formSubtitle || 'Or call / WhatsApp 8264495171'}</p>
              <EnquiryForm type="quote" services={services || []} compact />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function ContactLines({ light = false }) {
  const s = useSettings();
  const c = light ? 'text-white' : 'text-navy-900';
  const sub = light ? 'text-blue-100' : 'text-slate-600';
  return (
    <ul className={`space-y-3 text-sm ${c}`}>
      {s.phone && (
        <li className="flex items-center gap-3">
          <Phone size={18} className="text-brand shrink-0" />
          <a href={`tel:${s.phone}`} className="font-semibold hover:underline">{s.phone}</a>
        </li>
      )}
      {s.whatsapp && (
        <li className="flex items-center gap-3">
          <MessageCircle size={18} className="text-emerald-500 shrink-0" />
          <a
            href={(() => {
              const digits = s.whatsapp.replace(/\D/g, '');
              return digits.length === 10 ? `https://wa.me/91${digits}` : `https://wa.me/${digits}`;
            })()}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold hover:underline"
          >
            Chat on WhatsApp
          </a>
        </li>
      )}
      {s.email && (
        <li className="flex items-center gap-3">
          <Mail size={18} className="text-brand shrink-0" />
          <a href={`mailto:${s.email}`} className="font-semibold hover:underline break-all">{s.email}</a>
        </li>
      )}
      {s.addressLine && (
        <li className="flex items-center gap-3">
          <MapPin size={18} className="text-brand shrink-0" />
          <span className={sub}>{s.addressLine}</span>
        </li>
      )}
    </ul>
  );
}

// -------------------------------------------------------------
// ABOUT US PAGE
// -------------------------------------------------------------
export function AboutPage() {
  const st = useSettings();
  const baseAb = st.aboutContent || defaultAboutContent;
  const { data: galleryRaw } = useApi('/public/gallery');
  const overrides = parseSectionOverrides(galleryRaw);
  const ab = {
    ...baseAb,
    ...(overrides.aboutTeam || {}),
    ...(overrides.aboutTeam?.image ? { teamImage: overrides.aboutTeam.image, teamImageAlt: overrides.aboutTeam.alt || baseAb.teamImageAlt } : {}),
    ...(overrides.aboutEq1?.image ? { equipmentImage1: overrides.aboutEq1.image, equipmentImage1Alt: overrides.aboutEq1.alt || baseAb.equipmentImage1Alt } : {}),
    ...(overrides.aboutEq2?.image ? { equipmentImage2: overrides.aboutEq2.image, equipmentImage2Alt: overrides.aboutEq2.alt || baseAb.equipmentImage2Alt } : {}),
  };
  const storyParagraphs = Array.isArray(ab.storyParagraphs) && ab.storyParagraphs.length > 0
    ? ab.storyParagraphs
    : defaultAboutContent.storyParagraphs;
  const equipmentItems = Array.isArray(ab.equipmentItems) && ab.equipmentItems.length > 0
    ? ab.equipmentItems
    : defaultAboutContent.equipmentItems;
  const abTitle = `About ${st.businessName || 'Ritesh Cleaning Service'}`;
  const abDesc = ab.heroSubtitle || 'Learn about Ritesh Cleaning Service in Chandigarh Sector 49B and our glass, water tank, home and commercial cleaning services.';
  const origin = getSiteOrigin();
  usePageMeta(abTitle, abDesc, {
    keywords: 'about Ritesh Cleaning Service, cleaning company Sector 49B Chandigarh, Tricity cleaning specialists',
    schemas: [
      buildWebPageSchema(origin, abTitle, abDesc, '/about', 'AboutPage'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/about', 'About Us']]),
    ],
  });

  return (
    <>
      <Hero
        badge={ab.heroBadge || ab.badge || 'About Ritesh Cleaning Service'}
        h1={ab.heroTitle || ab.heading || 'Dependable Home, Glass, Tank & Commercial Cleaning in Chandigarh Tricity'}
        sub={ab.heroSubtitle || ab.sub || 'Operating from Pushpa Complex, Sector 49B, House No. 1161, Chandigarh across Mohali, Zirakpur, Kharar, and Derabassi.'}
        bgImage={ab.teamImage || '/images/cleaning-team.jpg'}
        bgAlt={ab.teamImageAlt || 'Ritesh Cleaning Service technician cleaning interior'}
      />

      {/* Story & Philosophy */}
      <section className="section">
        <div className="grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <span className="text-brand font-semibold text-sm tracking-wide uppercase">{ab.storyBadge || 'Our Story'}</span>
            <h2 className="text-3xl font-extrabold text-navy-900 mt-2">{ab.storyHeading || 'Built on Trust, Attention to Detail & Green Science'}</h2>
            <div className="mt-6 space-y-4 text-slate-700 leading-relaxed text-base">
              {storyParagraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/book-cleaning" className="btn btn-primary">Book an Appointment</Link>
              <Link to="/why-choose-us" className="btn btn-ghost">Our 50-Point Standard</Link>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-xl bg-slate-100">
              <SmartImage
                src="/images/gallery-living-1.jpg"
                alt="Spotless modern residential living room and polished floor surfaces"
                w={1200}
                h={900}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="mt-4 sm:mt-0 sm:absolute sm:-bottom-6 sm:-left-6 bg-navy-900 text-white p-6 rounded-2xl shadow-xl sm:max-w-xs">
              <p className="text-2xl font-extrabold text-brand-100">{ab.guaranteeBadgeValue || 'Tricity Wide'}</p>
              <p className="text-xs text-slate-300 mt-1 font-medium">{ab.guaranteeBadgeText || 'Serving Chandigarh, Mohali, Zirakpur, Kharar & Derabassi from Sector 49B.'}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-brand-50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-brand font-semibold text-sm tracking-wide uppercase">{ab.coreValuesBadge || 'Core Pillars'}</span>
            <h2 className="text-3xl font-extrabold text-navy-900 mt-2">{ab.coreValuesHeading || 'What We Stand For'}</h2>
            <p className="mt-3 text-slate-600">{ab.coreValuesSub || 'Our values guide every vacuum pass, kitchen degreasing, and client interaction.'}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(Array.isArray(ab.coreValues) && ab.coreValues.length > 0 ? ab.coreValues : defaultAboutContent.coreValues).map((val, idx) => {
              const Icon = [ShieldCheck, Sparkles, Clock, HeartHandshake][idx % 4];
              return (
                <div key={val.title || idx} className="card !p-6">
                  <div className="p-3 bg-white text-brand rounded-xl w-fit shadow-sm mb-4">
                    <Icon size={24} />
                  </div>
                  <h3 className="text-lg font-bold text-navy-900">{val.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{val.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Staff & Equipment Standards */}
      <section className="section">
        <div className="grid gap-10 lg:grid-cols-2 items-center">
          <div className="order-2 lg:order-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl overflow-hidden aspect-square shadow-md bg-slate-100">
                <SmartImage
                  src={ab.equipmentImage1 || '/images/equipment-hepa.jpg'}
                  alt={ab.equipmentImage1Alt || 'Commercial HEPA vacuum cleaner head removing deep dust along carpet flooring'}
                  w={1000}
                  h={1000}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="rounded-2xl overflow-hidden aspect-square shadow-md mt-6 bg-slate-100">
                <SmartImage
                  src={ab.equipmentImage2 || '/images/equipment-supplies.jpg'}
                  alt={ab.equipmentImage2Alt || 'Organized cleaning caddy with color-coded microfiber cloths and plant-derived sprays'}
                  w={1000}
                  h={1000}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <span className="text-brand font-semibold text-sm tracking-wide uppercase">{ab.equipmentBadge || 'Professional Protocols'}</span>
            <h2 className="text-3xl font-extrabold text-navy-900 mt-2">{ab.equipmentHeading || 'Equipment That Makes a Measurable Difference'}</h2>
            <div className="mt-6 space-y-4 text-slate-700 text-sm leading-relaxed">
              {equipmentItems.map((item) => (
                <div key={item.title} className="flex gap-3">
                  <CheckCircle2 className="text-brand shrink-0 mt-0.5" size={20} />
                  <div>
                    <h4 className="font-bold text-navy-900 text-base">{item.title}</h4>
                    <p className="mt-1 text-slate-600">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

// -------------------------------------------------------------
// PRICING & PACKAGES PAGE
// -------------------------------------------------------------
export function PricingPage() {
  const st = useSettings();
  const pg = st.pagesContent?.pricingPage || defaultPagesContent.pricingPage;
  const plans = Array.isArray(pg.plans) && pg.plans.length > 0 ? pg.plans : defaultPagesContent.pricingPage.plans;
  const prTitle = `Packages & Quotations | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(prTitle, pg.heroSubtitle, {
    keywords: 'cleaning service prices Chandigarh, cleaning packages Mohali Zirakpur, deep cleaning quotation Chandigarh',
    schemas: [
      buildWebPageSchema(origin, prTitle, pg.heroSubtitle, '/pricing'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/pricing', 'Packages & Quotations']]),
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Transparent Quotations'}
        h1={pg.heroTitle || 'Clear, Honest Service Packages with No Hidden Fees'}
        sub={pg.heroSubtitle || 'Choose the level of cleaning you need. Every package includes verified bonded staff, eco-friendly green supplies, and commercial HEPA equipment.'}
      />

      {/* Plans Grid */}
      <section className="section">
        <div className="grid gap-8 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className="card relative flex flex-col justify-between !p-8 border-2 hover:border-brand transition-all duration-300 shadow-sm hover:shadow-xl"
            >
              {p.badge && (
                <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-brand px-3.5 py-1 text-xs font-bold text-white uppercase tracking-wider shadow-md">
                  {p.badge}
                </span>
              )}
              <div>
                <h3 className="text-2xl font-extrabold text-navy-900">{p.name}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{p.summary}</p>
                
                <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                  <p className="text-xs font-bold text-brand">{p.quoteBasis}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Written quotation · All supplies & labor included</p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-6">
                  <p className="text-xs font-bold text-navy-900 uppercase tracking-wider mb-3">What’s Included:</p>
                  <ul className="space-y-2.5 text-sm text-slate-700">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check size={16} className="text-brand shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-8 pt-6 border-t border-slate-100">
                <Link
                  to={`/get-a-quote?service=${p.slug}`}
                  className="btn btn-primary w-full text-center"
                >
                  Request Quote for This Package →
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Commercial Custom Callout */}
        <div className="mt-12 rounded-3xl bg-navy-900 text-white p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-100">{pg.commercialBadge || 'Business & Facility Care'}</span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">{pg.commercialHeading || 'Commercial & Office Cleaning Contracts'}</h3>
            <p className="mt-2 text-blue-100 text-sm max-w-xl">
              {pg.commercialDesc || 'Flexible daily, weekly, or evening schedules for corporate offices, medical clinics, and retail storefronts. Includes custom scope, itemized invoicing, and dedicated supervisor.'}
            </p>
          </div>
          <Link to="/get-a-quote?service=commercial-office-cleaning" className="btn btn-primary whitespace-nowrap shadow-lg">
            Request Commercial Walkthrough
          </Link>
        </div>
      </section>

      {/* Comparison Matrix */}
      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">Package Feature Comparison</h2>
            <p className="mt-2 text-slate-600 text-sm">See exactly how our standard, deep, and move-out cleans compare side by side.</p>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-bold text-navy-900">Cleaning Task</th>
                  <th className="p-4 font-bold text-navy-900 text-center">Standard</th>
                  <th className="p-4 font-bold text-navy-900 text-center">Deep Clean</th>
                  <th className="p-4 font-bold text-navy-900 text-center">Move-Out</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {[
                  ['HEPA vacuuming all rugs & carpets', true, true, true],
                  ['Sweeping and mopping all hard floors', true, true, true],
                  ['Sanitizing sinks, faucets & counters', true, true, true],
                  ['Cleaning bathroom toilets, tubs & showers', true, true, true],
                  ['Emptying trash & replacing liners', true, true, true],
                  ['Hand-wiping baseboards & door frames', false, true, true],
                  ['Descaling hard water buildup on shower glass', false, true, true],
                  ['Deep stovetop & range hood degreasing', false, true, true],
                  ['Detailing air vents, switch plates & high dusting', false, true, true],
                  ['Cleaning interior kitchen cabinets & drawers', false, false, true],
                  ['Interior oven and refrigerator deep clean', false, false, true],
                  ['Closet shelves & window tracks wiped', false, false, true],
                  ['On-Site Walkthrough Before Sign-Off', false, false, true]
                ].map(([task, std, deep, move]) => (
                  <tr key={task} className="hover:bg-slate-50/50">
                    <td className="p-4 font-medium text-navy-900">{task}</td>
                    <td className="p-4 text-center">{std ? <Check size={18} className="text-emerald-600 mx-auto" /> : <span className="text-slate-300">—</span>}</td>
                    <td className="p-4 text-center">{deep ? <Check size={18} className="text-emerald-600 mx-auto" /> : <span className="text-slate-300">—</span>}</td>
                    <td className="p-4 text-center">{move ? <Check size={18} className="text-emerald-600 mx-auto" /> : <span className="text-slate-300">—</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Pricing FAQs */}
      <section className="section max-w-3xl">
        <h2 className="text-2xl font-bold text-navy-900 text-center mb-8">Pricing Questions & Answers</h2>
        <Faqs
          items={[
            { q: 'Are there any hidden travel or supply fees?', a: 'None. Our quotes include all labor, eco-friendly cleaning formulas, and commercial equipment. Parking fees apply only if no free visitor parking is available on-site.' },
            { q: 'Can I cancel or reschedule my appointment?', a: 'Yes. You can cancel or reschedule free of charge up to 24 hours before your scheduled appointment time.' },
            { q: 'Do you charge by the hour or flat-rate?', a: 'Most residential cleans are flat-rate based on bedrooms and bathrooms, so you know the exact price beforehand even if the job takes our crew longer.' },
            { q: 'What payment methods do you accept?', a: 'We accept all major credit cards, debit cards, bank transfers, and corporate invoicing for business accounts.' }
          ]}
        />
      </section>
    </>
  );
}

// -------------------------------------------------------------
// WHY CHOOSE US & GUARANTEE PAGE
// -------------------------------------------------------------
export function WhyChooseUsPage() {
  const st = useSettings();
  const pg = st.pagesContent?.whyChooseUsPage || defaultPagesContent.whyChooseUsPage;
  const wcuTitle = `Why Choose Us | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(wcuTitle, pg.heroSubtitle, {
    keywords: 'why choose Ritesh Cleaning Service, HEPA vacuum cleaning Chandigarh, neutral cure silicone sealing',
    schemas: [
      buildWebPageSchema(origin, wcuTitle, pg.heroSubtitle, '/why-choose-us'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/why-choose-us', 'Why Choose Us']]),
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Our Standards'}
        h1={pg.heroTitle || 'Trusted Equipment, Local Accountability & Thorough Standards'}
        sub={pg.heroSubtitle || 'See how Ritesh Cleaning Service in Sector 49B Chandigarh handles glass cleaning, waterproof silicone sealing, water tank sanitization, and home care.'}
      />

      {/* 100% Guarantee Banner */}
      <section className="section !pb-4">
        <div className="rounded-3xl bg-gradient-to-r from-brand-50 to-blue-50 border-2 border-brand/20 p-8 sm:p-12 text-center max-w-4xl mx-auto">
          <div className="inline-flex p-4 rounded-full bg-brand text-white mb-4 shadow-lg shadow-brand/20">
            <ShieldCheck size={36} />
          </div>
          <h2 className="text-3xl font-extrabold text-navy-900">{pg.guaranteeHeading || 'Transparent Workmanship Promise'}</h2>
          <p className="mt-4 text-slate-700 text-base max-w-2xl mx-auto leading-relaxed">
            {pg.guaranteeText || 'Before our crew leaves your property, we walk through every cleaned area, glass panel, sealed joint, and floor with you on-site. If any spot inside the agreed scope needs attention, we fix it immediately before sign-off.'}
          </p>
        </div>
      </section>

      {/* The 50-Point Checklist */}
      <section className="section">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-brand font-semibold text-sm tracking-wide uppercase">{pg.standardBadge || 'Methodology'}</span>
          <h2 className="text-3xl font-extrabold text-navy-900 mt-1">{pg.standardHeading || 'Our 50-Point Room-by-Room Standard'}</h2>
          <p className="mt-3 text-slate-600">{pg.standardSub || 'Every home visit follows our comprehensive inspection framework.'}</p>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          <div className="card !p-6 border-l-4 border-l-brand">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="text-brand" size={22} />
              <h3 className="text-xl font-bold text-navy-900">Kitchen Checklist</h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Degrease range hood exterior and stovetop burners',
                'Scrub, sanitize and polish sink basin and faucet',
                'Wipe countertop perimeter and backsplash grout',
                'Clean appliance exteriors (refrigerator, microwave, dishwasher)',
                'Clean inside microwave ceiling and turntable',
                'Wipe down cabinet doors and hardware handles',
                'Empty waste bins and replace liners',
                'Vacuum and damp-mop tile or hardwood floors'
              ].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check size={16} className="text-brand shrink-0" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card !p-6 border-l-4 border-l-brand">
            <div className="flex items-center gap-2 mb-4">
              <SprayCan className="text-brand" size={22} />
              <h3 className="text-xl font-bold text-navy-900">Bathroom Checklist</h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Descale shower tiles, shower head, and sliding glass',
                'Scrub, disinfect and polish bathtub surface',
                'Disinfect toilet bowl interior, seat, base, and flush handle',
                'Clean vanity counters, mirrors, and chrome fixtures',
                'Sanitize soap dispensers and toothbrush holders',
                'Dust exhaust fan vent covers and light fixtures',
                'Vacuum bathroom mats and mop tile with disinfectant',
                'Restock and neatly fold fresh towels upon request'
              ].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check size={16} className="text-brand shrink-0" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card !p-6 border-l-4 border-l-brand">
            <div className="flex items-center gap-2 mb-4">
              <HomeIcon className="text-brand" size={22} />
              <h3 className="text-xl font-bold text-navy-900">Living Areas & Bedrooms</h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Dust all accessible surfaces, nightstands, and consoles',
                'HEPA vacuum upholstery, couches, and underneath cushions',
                'Dust ceiling fans, high crown moldings, and blinds',
                'Wipe all interior door handles and light switch plates',
                'Neatly arrange throw pillows and make beds',
                'Edge-to-edge vacuuming along baseboards',
                'Damp-mop hardwood, tile, and laminate floors with neutral cleaner'
              ].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check size={16} className="text-brand shrink-0" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card !p-6 border-l-4 border-l-brand">
            <div className="flex items-center gap-2 mb-4">
              <ShieldCheck className="text-brand" size={22} />
              <h3 className="text-xl font-bold text-navy-900">Staff Screening & Safety</h3>
            </div>
            <ul className="space-y-2 text-sm text-slate-700">
              {[
                'Comprehensive federal & state criminal background checks',
                'In-person multi-stage practical cleaning evaluation',
                'Fully bonded and insured under comprehensive liability',
                'Signed non-disclosure & strict client privacy agreements',
                'Color-coded microfiber cross-contamination protocol',
                'Eco-friendly non-toxic supplies with zero harmful vapors',
                'Continuous supervisor spot checks and quality audits'
              ].map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <Check size={16} className="text-brand shrink-0" />
                  <span>{x}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* CTA Bottom */}
      <section className="bg-navy-900 py-16 text-center text-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-3xl font-extrabold text-white">{pg.ctaHeading || 'Experience the Difference for Yourself'}</h2>
          <p className="mt-3 text-blue-100 max-w-xl mx-auto">{pg.ctaSub || 'Call 8264495171 or request an upfront quote for your home, office, glass facade, or water tank.'}</p>
          <div className="mt-8 flex justify-center gap-4">
            <Link to="/book-cleaning" className="btn btn-primary">Book a Cleaning</Link>
            <Link to="/get-a-quote" className="btn btn-outline">Request a Quote</Link>
          </div>
        </div>
      </section>
    </>
  );
}

// -------------------------------------------------------------
// SERVICES & SERVICE DETAIL
// -------------------------------------------------------------
export function Services() {
  const st = useSettings();
  const pg = st.pagesContent?.servicesPage || defaultPagesContent.servicesPage;
  const { data, loading } = useApi('/public/services');
  const [cat, setCat] = useState('all');
  const svTitle = `Cleaning Services | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(svTitle, pg.heroSubtitle, {
    keywords: 'cleaning services Chandigarh, glass cleaning, glass repair, silicone sealing, water tank cleaning, residential cleaning, commercial office cleaning',
    schemas: [
      buildWebPageSchema(origin, svTitle, pg.heroSubtitle, '/services'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/services', 'Services']]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Cleaning Services in Chandigarh Tricity',
        itemListElement: (list || []).map((x, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: x.name,
          url: `${origin}/services/${x.slug}`,
        })),
      },
    ],
  });

  const servicesList = (data && data.length > 0) ? data : servicesData;
  const filtered = servicesList.filter((s) => (cat === 'all' ? true : s.category === cat));

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Full Cleaning Menu'}
        h1={pg.heroTitle || 'Our Cleaning Services'}
        sub={pg.heroSubtitle || 'Glass cleaning, glass repair & silicone sealing, water tank cleaning, home deep cleaning, sofa shampooing, and commercial office upkeep.'}
      />
      <div className="section">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2 mb-8 justify-center">
          {[['all', 'All Services'], ['residential', 'Residential'], ['commercial', 'Commercial'], ['specialist', 'Specialist Care']].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setCat(k)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                cat === k ? 'bg-brand text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !data ? (
          <Loading />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => (
              <ServiceCard key={s.slug} s={s} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function ServiceDetail() {
  const { slug } = useParams();
  const { data: apiService, loading } = useApi(`/public/services/${slug}`);
  const { data: allApi } = useApi('/public/services');
  const { data: areasApi } = useApi('/public/areas');

  const s = apiService || servicesData.find((x) => x.slug === slug);
  const all = (allApi && allApi.length > 0) ? allApi : servicesData;
  const areas = (areasApi && areasApi.length > 0) ? areasApi : areasData;

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.riteshcleaningservice.in';
  const serviceSchemas = s
    ? [
        buildWebPageSchema(origin, s.metaTitle || `${s.name} | Ritesh Cleaning Service`, s.metaDescription || s.summary, `/services/${s.slug}`),
        buildBreadcrumbSchema(origin, [['/', 'Home'], ['/services', 'Services'], [`/services/${s.slug}`, s.name]]),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: s.name,
          description: s.metaDescription || s.summary,
          provider: { '@id': `${origin}/#localbusiness` },
          areaServed: ['Chandigarh', 'Mohali', 'Zirakpur', 'Kharar', 'Derabassi'].map((c) => ({ '@type': 'City', name: c })),
          url: s.canonicalUrl || `${origin}/services/${s.slug}`,
        },
        ...(Array.isArray(s.process) && s.process.length > 0
          ? [{ '@context': 'https://schema.org', '@type': 'HowTo', name: `How ${s.name} is performed`, step: s.process.map((stText, i) => ({ '@type': 'HowToStep', position: i + 1, name: stText })) }]
          : []),
        ...(Array.isArray(s.faqs) && s.faqs.length > 0
          ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: s.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }]
          : []),
      ]
    : [];

  usePageMeta(s?.metaTitle || (s && `${s.name} | Ritesh Cleaning Service`), s?.metaDescription || s?.summary, {
    canonical: s?.canonicalUrl || `${origin}/services/${slug}`,
    noindex: !!s?.noindex,
    keywords: [s?.focusKeyword, ...(s?.secondaryKeywords || [])].filter(Boolean).join(', '),
    ogTitle: s?.ogTitle || s?.metaTitle,
    ogDescription: s?.ogDescription || s?.metaDescription || s?.summary,
    ogImage: s?.ogImage || s?.heroImage,
    schemas: serviceSchemas,
  });

  if (loading && !s) return <Loading />;
  if (!s) return <Missing />;
  const related = (all || []).filter((x) => s.relatedServices?.includes(x.slug));
  const rareas = (areas || []).filter((a) => s.areas?.includes(a.slug) || a.services?.includes(s.slug));

  return (
    <>
      <Breadcrumbs items={[['/services', 'Services'], [null, s.name]]} />
      <Hero badge={`Category: ${s.category}`} h1={s.name} sub={s.summary} bgImage={s.heroImage || '/images/service-home.jpg'} bgAlt={s.heroImageAlt || s.name}>
        <Ctas />
      </Hero>
      <div className="section grid gap-10 lg:grid-cols-3">
        <article className="lg:col-span-2 space-y-10">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900">About This Service</h2>
            <div className="mt-4 text-slate-700 leading-relaxed text-base space-y-4">
              <Paragraphs text={s.content} />
            </div>
          </div>

          {s.inclusions?.length > 0 && (
            <div className="rounded-2xl bg-brand-50 p-6 border border-brand/20">
              <h2 className="text-xl font-bold text-navy-900 mb-4 flex items-center gap-2">
                <CheckCircle2 className="text-brand" size={22} /> What’s Included in Every Visit
              </h2>
              <Checklist items={s.inclusions} />
            </div>
          )}

          {s.suitableFor?.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-navy-900 mb-3">Who This Service is Best For</h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {s.suitableFor.map((x) => (
                  <div key={x} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    <Check size={16} className="text-brand shrink-0" />
                    <span>{x}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {s.process?.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-navy-900 mb-4">Step-by-Step Cleaning Process</h2>
              <ol className="space-y-3">
                {s.process.map((p, i) => (
                  <li key={p} className="flex gap-4 items-start card !p-4">
                    <span className="w-8 h-8 rounded-full bg-brand text-white flex items-center justify-center font-bold text-sm shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-sm text-slate-700 font-medium pt-1">{p}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {s.safetyNotes && (
            <div className="rounded-2xl border border-slate-200 p-5 bg-white">
              <h3 className="font-bold text-navy-900 text-base mb-1 flex items-center gap-2">
                <ShieldCheck className="text-emerald-500" size={20} /> Safety & Environmental Standards
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{s.safetyNotes}</p>
            </div>
          )}

          {s.priceNote && (
            <div className="rounded-2xl bg-slate-50 p-5 border border-slate-200">
              <h3 className="font-bold text-navy-900 text-base mb-1 flex items-center gap-2">
                <ClipboardList className="text-brand" size={20} /> Transparent Quotation Scope
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{s.priceNote}</p>
            </div>
          )}

          {s.faqs?.length > 0 && (
            <div>
              <h2 className="mb-4 text-2xl font-bold text-navy-900">Frequently Asked Questions</h2>
              <Faqs items={s.faqs} />
            </div>
          )}
        </article>

        {/* Sidebar */}
        <aside className="space-y-6">
          <div className="card sticky top-24">
            <h3 className="text-xl font-bold text-navy-900">Request a Free Quote</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">We confirm the price with you before any work starts.</p>
            <EnquiryForm type="quote" serviceSlug={s.slug} services={all || []} compact />
          </div>

          {related.length > 0 && (
            <div className="card">
              <h3 className="text-base font-bold text-navy-900 mb-3">Related Services</h3>
              <ul className="space-y-2 text-sm">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link className="text-brand hover:underline font-medium flex items-center gap-1.5" to={`/services/${r.slug}`}>
                      <ArrowRight size={14} /> {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {rareas.length > 0 && (
            <div className="card">
              <h3 className="text-base font-bold text-navy-900 mb-3">Available In These Areas</h3>
              <ul className="space-y-2 text-sm">
                {rareas.map((r) => (
                  <li key={r.slug}>
                    <Link className="text-slate-700 hover:text-brand font-medium flex items-center gap-1.5" to={`/locations/${r.slug}`}>
                      <MapPin size={14} className="text-brand" /> {r.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// SERVICE AREAS & AREA DETAIL
// -------------------------------------------------------------
export function Areas() {
  const st = useSettings();
  const pg = st.pagesContent?.areasPage || defaultPagesContent.areasPage;
  const { data, loading } = useApi('/public/areas');
  const areasList = (data && data.length > 0) ? data : areasData;
  const locListTitle = `Chandigarh Tricity Service Locations | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(locListTitle, pg.heroSubtitle, {
    keywords: 'cleaning services Chandigarh, cleaning services Mohali, cleaning services Zirakpur, cleaning services Kharar, cleaning services Derabassi',
    schemas: [
      buildWebPageSchema(origin, locListTitle, pg.heroSubtitle, '/locations'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/locations', 'Locations']]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Chandigarh Tricity Service Locations',
        itemListElement: (list || []).map((x, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: x.name,
          url: `${origin}/locations/${x.slug}`,
        })),
      },
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Chandigarh Tricity Service Areas'}
        h1={pg.heroTitle || 'Locations We Serve'}
        sub={pg.heroSubtitle || 'Cleaning services operating from Pushpa Complex, Sector 49B, House No. 1161, Chandigarh across Mohali, Zirakpur, Kharar, and Derabassi.'}
      />
      <div className="section space-y-12">
        {loading && !data ? (
          <Loading />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
            {areasList.map((a) => (
              <Link
                key={a.slug}
                to={`/locations/${a.slug}`}
                className="card group overflow-hidden !p-0 transition hover:shadow-xl hover:-translate-y-1"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-teal-50">
                  <SmartImage
                    src={a.heroImage || '/images/area-downtown.jpg'}
                    alt={a.heroImageAlt || `Cleaning services in ${a.name}`}
                    w={1200}
                    h={675}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-xl font-bold text-navy-900 group-hover:text-brand transition-colors flex items-center gap-2">
                    <MapPin className="text-brand" size={20} /> Cleaning Services in {a.name}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{a.intro}</p>
                  <p className="mt-3 text-xs font-semibold text-brand">Explore local services & coverage →</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <LocationMapCard />
      </div>
    </>
  );
}

export function AreaDetail() {
  const { slug } = useParams();
  const { data: aApi, loading } = useApi(`/public/areas/${slug}`);
  const { data: svcsApi } = useApi('/public/services');
  const { data: areasApi } = useApi('/public/areas');
  const a = aApi || areasData.find((x) => x.slug === slug);
  const svcs = (svcsApi && svcsApi.length > 0) ? svcsApi : servicesData;
  const areas = (areasApi && areasApi.length > 0) ? areasApi : areasData;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.riteshcleaningservice.in';
  const locSchemas = a
    ? [
        buildWebPageSchema(origin, a.metaTitle || `Cleaning Services in ${a.name} | Ritesh Cleaning Service`, a.metaDescription || a.intro, `/locations/${a.slug}`),
        buildBreadcrumbSchema(origin, [['/', 'Home'], ['/locations', 'Locations'], [`/locations/${a.slug}`, a.name]]),
        {
          '@context': 'https://schema.org',
          '@type': 'Service',
          name: `Cleaning Services in ${a.name}`,
          description: a.metaDescription || a.intro,
          areaServed: { '@type': 'City', name: a.name },
          provider: { '@id': `${origin}/#localbusiness` },
          url: a.canonicalUrl || `${origin}/locations/${a.slug}`,
        },
        ...(Array.isArray(a.faqs) && a.faqs.length > 0
          ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: a.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }]
          : []),
      ]
    : [];

  usePageMeta(a?.metaTitle || (a && `Cleaning Services in ${a.name} | Ritesh Cleaning Service`), a?.metaDescription || a?.intro, {
    canonical: a?.canonicalUrl || `${origin}/locations/${slug}`,
    noindex: !!a?.noindex,
    keywords: [a?.focusKeyword, ...(a?.secondaryKeywords || [])].filter(Boolean).join(', '),
    ogTitle: a?.ogTitle || a?.metaTitle,
    ogDescription: a?.ogDescription || a?.metaDescription || a?.intro,
    ogImage: a?.ogImage || a?.heroImage,
    schemas: locSchemas,
  });

  if (loading && !a) return <Loading />;
  if (!a) return <Missing />;
  const here = (svcs || []).filter((s) => a.services?.includes(s.slug));
  const near = (areas || []).filter((x) => a.nearbyAreas?.includes(x.slug));

  return (
    <>
      <Breadcrumbs items={[['/locations', 'Locations'], [null, a.name]]} />
      <Hero badge="Local Coverage Area" h1={`Cleaning Services in ${a.name}`} sub={a.intro} bgImage={a.heroImage || '/images/area-downtown.jpg'} bgAlt={a.heroImageAlt || a.name}>
        <Ctas />
      </Hero>
      <div className="section grid gap-10 lg:grid-cols-3">
        <article className="lg:col-span-2 space-y-8">
          <div>
            <h2 className="text-2xl font-bold text-navy-900">Local Service Overview</h2>
            <div className="mt-4 text-slate-700 leading-relaxed text-base space-y-4">
              <Paragraphs text={a.localContent} />
            </div>
          </div>

          {a.coverageNote && (
            <div className="rounded-2xl bg-brand-50 p-5 border border-brand/20">
              <h3 className="font-bold text-navy-900 text-base mb-1 flex items-center gap-2">
                <MapPin className="text-brand" size={18} /> Coverage Boundaries
              </h3>
              <p className="text-sm text-slate-600 mt-1">{a.coverageNote}</p>
            </div>
          )}

          {here.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-navy-900 mb-4">Services Available in {a.name}</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {here.map((s) => (
                  <ServiceCard key={s.slug} s={s} />
                ))}
              </div>
            </div>
          )}

          {a.faqs?.length > 0 && (
            <div>
              <h2 className="mb-4 text-2xl font-bold text-navy-900">Local Questions for {a.name}</h2>
              <Faqs items={a.faqs} />
            </div>
          )}

          {near.length > 0 && (
            <div className="rounded-2xl bg-slate-50 p-5 text-sm">
              <span className="font-semibold text-navy-900">We also serve adjacent areas: </span>
              {near.map((n, i) => (
                <span key={n.slug}>
                  {i > 0 && ', '}
                  <Link className="text-brand hover:underline font-medium" to={`/locations/${n.slug}`}>
                    {n.name}
                  </Link>
                </span>
              ))}
            </div>
          )}
        </article>
        <aside className="space-y-6">
          <div className="card sticky top-24">
            <h3 className="text-xl font-bold text-navy-900">Get a Quote in {a.name}</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">Fast local quotes with transparent rates.</p>
            <EnquiryForm type="quote" areaSlug={a.slug} services={svcs || []} compact />
          </div>
        </aside>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// GALLERY PAGE
// -------------------------------------------------------------
export function Gallery() {
  const st = useSettings();
  const pg = st.pagesContent?.galleryPage || defaultPagesContent.galleryPage;
  const { data, loading } = useApi('/public/gallery');
  const { data: servicesApi } = useApi('/public/services');
  const [filter, setFilter] = useState('all');
  const galTitle = `Project Gallery | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(galTitle, pg.heroSubtitle, {
    keywords: 'cleaning gallery Chandigarh, glass cleaning work photos, water tank cleaning photos Tricity',
    schemas: [
      buildWebPageSchema(origin, galTitle, pg.heroSubtitle, '/gallery'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/gallery', 'Gallery']]),
    ],
  });

  const items = (data || []).filter((g) => !String(g.serviceSlug || '').startsWith('__cms_'));
  const serviceOptions = (servicesApi && servicesApi.length > 0 ? servicesApi : servicesData).map((s) => [s.slug, s.name]);
  const filtered = filter === 'all' ? items : items.filter((x) => x.serviceSlug === filter);

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Real Work Showcase'}
        h1={pg.heroTitle || 'Project Gallery'}
        sub={pg.heroSubtitle || 'Browse high-resolution photographs from our residential deep cleans, apartment resets, and commercial office contracts.'}
      />
      <div className="section">
        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-8 justify-center">
          {[['all', 'All Projects'], ...serviceOptions].map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                filter === k ? 'bg-brand text-white shadow-md' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading && !data ? (
          <Loading />
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            No project photos published in this category yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {filtered.map((g) => (
              <figure key={g._id || g.image} className="group overflow-hidden rounded-2xl bg-white shadow-sm border border-slate-200 hover:shadow-lg transition">
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <SmartImage
                    src={g.image}
                    alt={g.alt || g.caption || 'Cleaning project photograph'}
                    w={1200}
                    h={900}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                {g.caption && (
                  <figcaption className="p-4 text-xs sm:text-sm font-medium text-navy-900 border-t border-slate-100">
                    {g.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// REVIEWS & TESTIMONIALS PAGE
// -------------------------------------------------------------
export function Reviews() {
  const st = useSettings();
  const pg = st.pagesContent?.reviewsPage || defaultPagesContent.reviewsPage;
  const { data, loading } = useApi('/public/testimonials');
  const revTitle = `Client Reviews | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(revTitle, pg.heroSubtitle, {
    keywords: 'Ritesh Cleaning Service reviews, customer feedback Chandigarh cleaning services',
    schemas: [
      buildWebPageSchema(origin, revTitle, pg.heroSubtitle, '/reviews'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/reviews', 'Reviews']]),
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Client Feedback'}
        h1={pg.heroTitle || 'Customer Experiences'}
        sub={pg.heroSubtitle || 'Read feedback shared by homeowners and commercial clients who trust Ritesh Cleaning Service.'}
      />
      <div className="section">
        {loading ? (
          <Loading />
        ) : (data || []).length > 0 ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.map((r) => (
              <figure key={r._id} className="card flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <StarRating rating={5} size={16} />
                    {r.source && <span className="text-[11px] font-semibold text-slate-400">{r.source}</span>}
                  </div>
                  <blockquote className="mt-4 text-sm text-slate-700 leading-relaxed italic">
                    “{r.text}”
                  </blockquote>
                </div>
                <figcaption className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-navy-900 text-sm">{r.name}</p>
                    {r.location && <p className="text-xs text-slate-500">{r.location}</p>}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                    <CheckCircle2 size={12} /> Verified Client
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand flex items-center justify-center mx-auto mb-4">
              <ShieldCheck size={32} />
            </div>
            <h2 className="text-2xl font-bold text-navy-900">{pg.policyHeading || 'Our Genuine Feedback Policy'}</h2>
            <p className="mt-3 text-slate-600 text-sm leading-relaxed">
              {pg.policyText || 'We stand for 100% honesty. We never publish fabricated testimonials or unverified third-party ratings. All reviews published here come directly from verified residential and commercial clients who have granted permission to share their experience.'}
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Have you recently booked Ritesh Cleaning Service? We welcome your honest feedback!
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/contact" className="btn btn-primary text-xs sm:text-sm">
                Share Your Feedback
              </Link>
              <Link to="/get-a-quote" className="btn btn-ghost text-xs sm:text-sm">
                Request a Cleaning Quote
              </Link>
            </div>
          </div>
        )}

        <div className="mt-16 text-center">
          <h3 className="text-2xl font-bold text-navy-900">Ready for a Spotless Space?</h3>
          <p className="text-slate-600 text-sm mt-2">Share your feedback or request an upfront quote for your home, office, glass, or water tank.</p>
          <div className="mt-6 flex justify-center gap-4">
            <Link to="/book-cleaning" className="btn btn-primary">Book Your Clean</Link>
            <Link to="/contact" className="btn btn-ghost">Contact Us</Link>
          </div>
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// BLOG & BLOG POST
// -------------------------------------------------------------
export function Blog() {
  const st = useSettings();
  const pg = st.pagesContent?.blogPage || defaultPagesContent.blogPage;
  const { data, loading } = useApi('/public/blog');
  const blogList = (data && data.length > 0) ? data : blogData;
  const blogTitle = `Cleaning Guides | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(blogTitle, pg.heroSubtitle, {
    keywords: 'cleaning tips Chandigarh, glass maintenance guide, water tank cleaning guide, office cleaning checklist',
    schemas: [
      buildWebPageSchema(origin, blogTitle, pg.heroSubtitle, '/blog'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/blog', 'Blog']]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Cleaning Guides & Articles',
        itemListElement: (list || []).map((x, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: x.title,
          url: `${origin}/blog/${x.slug}`,
        })),
      },
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Advice & Checklists'}
        h1={pg.heroTitle || 'Cleaning Guides & Insights'}
        sub={pg.heroSubtitle || 'Practical cleaning tips, landlord checklist guides, and sustainable home care advice from our professional technicians.'}
      />
      <div className="section">
        {loading && !data ? (
          <Loading />
        ) : (
          <div className="grid gap-8 md:grid-cols-2">
            {blogList.map((p) => (
              <Link
                key={p.slug}
                to={`/blog/${p.slug}`}
                className="card group overflow-hidden !p-0 transition hover:shadow-xl hover:-translate-y-1"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                  <SmartImage
                    src={p.heroImage || '/images/blog-moveout.jpg'}
                    alt={p.heroImageAlt || p.title}
                    w={1400}
                    h={788}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold text-brand uppercase tracking-wider">
                    {p.author || 'Ritesh Cleaning Service'} · {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Article'}
                  </p>
                  <h2 className="text-xl font-bold text-navy-900 group-hover:text-brand transition-colors mt-2">{p.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">{p.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand">
                    Read Guide <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

export function BlogPost() {
  const { slug } = useParams();
  const { data: pApi, loading } = useApi(`/public/blog/${slug}`);
  const { data: svcsApi } = useApi('/public/services');
  const p = pApi || blogData.find((x) => x.slug === slug);
  const svcs = (svcsApi && svcsApi.length > 0) ? svcsApi : servicesData;
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.riteshcleaningservice.in';
  const blogSchema = p
    ? [
        buildWebPageSchema(origin, p.metaTitle || p.title, p.metaDescription || p.excerpt, `/blog/${p.slug}`),
        buildBreadcrumbSchema(origin, [['/', 'Home'], ['/blog', 'Blog'], [`/blog/${p.slug}`, p.title]]),
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: p.title,
          description: p.metaDescription || p.excerpt,
          image: p.heroImage ? (p.heroImage.startsWith('http') ? p.heroImage : `${origin}${p.heroImage}`) : undefined,
          datePublished: p.publishedAt,
          dateModified: p.updatedAt || p.publishedAt,
          author: { '@type': 'Organization', name: p.author || 'Ritesh Cleaning Service' },
          publisher: {
            '@type': 'Organization',
            '@id': `${origin}/#localbusiness`,
            name: 'Ritesh Cleaning Service',
            logo: { '@type': 'ImageObject', url: `${origin}/images/ritesh-logo.png` },
          },
          mainEntityOfPage: p.canonicalUrl || `${origin}/blog/${p.slug}`,
        },
      ]
    : [];
  usePageMeta(p?.metaTitle || p?.title, p?.metaDescription || p?.excerpt, {
    canonical: p?.canonicalUrl || `${origin}/blog/${slug}`,
    noindex: !!p?.noindex,
    keywords: [p?.focusKeyword, ...(p?.secondaryKeywords || [])].filter(Boolean).join(', '),
    ogTitle: p?.ogTitle || p?.metaTitle || p?.title,
    ogDescription: p?.ogDescription || p?.metaDescription || p?.excerpt,
    ogImage: p?.ogImage || p?.heroImage,
    ogType: 'article',
    publishedAt: p?.publishedAt,
    updatedAt: p?.updatedAt,
    schemas: blogSchema,
  });

  if (loading && !p) return <Loading />;
  if (!p) return <Missing />;
  const rel = (svcs || []).filter((s) => p.relatedServices?.includes(s.slug));

  return (
    <>
      <Breadcrumbs items={[['/blog', 'Blog'], [null, p.title]]} />
      <article className="section max-w-3xl">
        <span className="text-xs font-bold text-brand uppercase tracking-wider">Expert Guide</span>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-navy-900 mt-2 leading-tight">{p.title}</h1>
        <p className="mt-3 text-sm text-slate-500">
          By {p.author || 'Ritesh Cleaning Service'} · {p.publishedAt && new Date(p.publishedAt).toLocaleDateString('en-US', { dateStyle: 'long' })}
        </p>

        {p.heroImage && (
          <div className="my-8 aspect-[16/9] w-full rounded-2xl overflow-hidden shadow-lg bg-slate-100">
            <SmartImage src={p.heroImage} alt={p.heroImageAlt || p.title} w={1400} h={788} eager className="w-full h-full object-cover" />
          </div>
        )}

        <div className="text-slate-700 leading-relaxed text-base space-y-4 border-t border-slate-100 pt-6">
          <Paragraphs text={p.content} />
        </div>

        {rel.length > 0 && (
          <div className="mt-12 rounded-3xl bg-brand-50 p-6 sm:p-8 border border-brand/20">
            <h3 className="font-bold text-navy-900 text-lg">Need Professional Help with This?</h3>
            <p className="text-sm text-slate-600 mt-1">Our certified team handles the heavy lifting so you don’t have to.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {rel.map((s) => (
                <Link key={s.slug} className="btn btn-primary text-xs" to={`/services/${s.slug}`}>
                  Book {s.name} →
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
    </>
  );
}

// -------------------------------------------------------------
// FAQS PAGE
// -------------------------------------------------------------
export function FaqsPage() {
  const st = useSettings();
  const pg = st.pagesContent?.faqsPage || defaultPagesContent.faqsPage;
  const { data } = useApi('/public/services');
  const generalFaqs = Array.isArray(pg.generalFaqs) && pg.generalFaqs.length > 0
    ? pg.generalFaqs
    : defaultPagesContent.faqsPage.generalFaqs;

  const faqTitle = `FAQs | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  const allFaqItems = [
    ...generalFaqs,
    ...(data || []).flatMap((s) => s.faqs || []),
  ].filter((f, idx, arr) => f?.q && f?.a && arr.findIndex((x) => x.q === f.q) === idx);

  usePageMeta(faqTitle, pg.heroSubtitle, {
    keywords: 'cleaning service FAQs Chandigarh, glass cleaning cost Chandigarh, water tank cleaning questions, how to book cleaning Tricity',
    schemas: [
      buildWebPageSchema(origin, faqTitle, pg.heroSubtitle, '/faqs'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/faqs', 'FAQs']]),
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: allFaqItems.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Got Questions?'}
        h1={pg.heroTitle || 'Frequently Asked Questions'}
        sub={pg.heroSubtitle || 'Answers about glass cleaning, silicone sealing, water tank cleaning, home deep cleaning, and booking across Chandigarh Tricity.'}
      />
      <div className="section max-w-3xl space-y-12">
        <div>
          <h2 className="text-2xl font-bold text-navy-900 mb-4">{pg.generalHeading || 'General & Booking Questions'}</h2>
          <Faqs items={generalFaqs} />
        </div>

        {(data || []).filter((s) => s.faqs?.length).map((s) => (
          <div key={s.slug}>
            <h2 className="text-2xl font-bold text-navy-900 mb-4">{s.name} FAQs</h2>
            <Faqs items={s.faqs} />
          </div>
        ))}
      </div>
    </>
  );
}

// -------------------------------------------------------------
// CONTACT PAGE
// -------------------------------------------------------------
export function Contact() {
  const { data: svcs } = useApi('/public/services');
  const s = useSettings();
  const pg = s.pagesContent?.contactPage || defaultPagesContent.contactPage;
  const contactTitle = `Contact ${s.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(contactTitle, pg.heroSubtitle, {
    keywords: 'contact Ritesh Cleaning Service, Sector 49B Chandigarh cleaning phone 8264495171, WhatsApp cleaning booking Tricity',
    schemas: [
      buildWebPageSchema(origin, contactTitle, pg.heroSubtitle, '/contact', 'ContactPage'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/contact', 'Contact']]),
    ],
  });

  return (
    <>
      <Hero
        badge={pg.heroBadge || 'Pushpa Complex, Sector 49B · Chandigarh'}
        h1={pg.heroTitle || 'Contact Ritesh Cleaning Service'}
        sub={pg.heroSubtitle || 'Call 8264495171, message on WhatsApp, or send an enquiry for residential, commercial, glass, or water tank cleaning.'}
      />
      <div className="section space-y-10">
        <div className="grid gap-10 lg:grid-cols-2 items-start">
          <div className="space-y-6">
            <div className="card !p-8">
              <h2 className="text-2xl font-bold text-navy-900">{pg.infoHeading || 'Direct Contact Information'}</h2>
              <p className="text-sm text-slate-600 mt-1 mb-6">{pg.infoSub || 'Speak directly with our Chandigarh coordinator for fast estimates and same-day/next-day slots.'}</p>
              <ContactLines />
              {s.openingHours && (
                <div className="mt-6 pt-6 border-t border-teal-100">
                  <span className="text-xs font-bold text-navy-900 uppercase tracking-wider">Business Operating Hours</span>
                  <p className="text-sm text-slate-600 mt-1">{s.openingHours}</p>
                </div>
              )}
            </div>

            <div className="card !p-6 bg-brand-50/80 border-teal-200/80">
              <h3 className="font-bold text-navy-900 text-base mb-2 flex items-center gap-2">
                <ShieldCheck className="text-brand" size={20} /> {pg.responseHeading || 'Fast Tricity Dispatch'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {pg.responseText || 'Enquiries submitted during business hours receive an estimate and time availability promptly.'}
              </p>
            </div>
          </div>

          <div className="card !p-8 shadow-md">
            <h2 className="text-2xl font-bold text-navy-900">{pg.formHeading || 'Send an Enquiry'}</h2>
            <p className="text-xs text-slate-500 mt-1 mb-6">{pg.formSub || 'Tell us about your city/sector and cleaning requirement'}</p>
            <EnquiryForm type="contact" services={svcs || []} />
          </div>
        </div>

        <LocationMapCard />
      </div>
    </>
  );
}

// -------------------------------------------------------------
// FORM PAGE (BOOKING / QUOTE)
// -------------------------------------------------------------
export function FormPage({ type }) {
  const { data: svcs } = useApi('/public/services');
  const st = useSettings();
  const pg = type === 'booking'
    ? (st.pagesContent?.bookingPage || defaultPagesContent.bookingPage)
    : (st.pagesContent?.quotePage || defaultPagesContent.quotePage);

  const formPath = type === 'booking' ? '/book-cleaning' : '/get-a-quote';
  const origin = getSiteOrigin();
  usePageMeta(pg.heroTitle, pg.heroSubtitle, {
    keywords: type === 'booking'
      ? 'book cleaning service Chandigarh, online cleaning booking Mohali Zirakpur Kharar'
      : 'free cleaning quote Chandigarh, glass cleaning estimate, water tank cleaning quotation Tricity',
    schemas: [
      buildWebPageSchema(origin, pg.heroTitle, pg.heroSubtitle, formPath),
      buildBreadcrumbSchema(origin, [['/', 'Home'], [formPath, pg.heroTitle || (type === 'booking' ? 'Book Cleaning' : 'Get a Quote')]]),
    ],
  });

  return (
    <>
      <Hero badge={pg.heroBadge || (type === 'booking' ? 'Easy Scheduling' : 'No Obligation')} h1={pg.heroTitle} sub={pg.heroSubtitle} />
      <div className="section max-w-2xl">
        <div className="card !p-8 shadow-lg">
          <EnquiryForm type={type} services={svcs || []} />
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// PRIVACY POLICY & TERMS PAGES
// -------------------------------------------------------------
export function PrivacyPolicyPage() {
  const st = useSettings();
  const pg = st.pagesContent?.privacyPage || defaultPagesContent.privacyPage;
  const sections = Array.isArray(pg.sections) && pg.sections.length > 0 ? pg.sections : defaultPagesContent.privacyPage.sections;
  const privTitle = `Privacy Policy | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(privTitle, pg.heroSubtitle, {
    schemas: [
      buildWebPageSchema(origin, privTitle, pg.heroSubtitle, '/privacy-policy'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/privacy-policy', 'Privacy Policy']]),
    ],
  });

  return (
    <>
      <Hero badge={pg.heroBadge || 'Legal'} h1={pg.heroTitle || 'Privacy Policy'} sub={pg.heroSubtitle} />
      <div className="section max-w-3xl text-slate-700 space-y-6 text-sm leading-relaxed">
        {sections.map((sec, idx) => (
          <div key={idx} className="space-y-2">
            <h2 className="text-xl font-bold text-navy-900">{sec.heading}</h2>
            <p>{sec.body}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function TermsConditionsPage() {
  const st = useSettings();
  const pg = st.pagesContent?.termsPage || defaultPagesContent.termsPage;
  const sections = Array.isArray(pg.sections) && pg.sections.length > 0 ? pg.sections : defaultPagesContent.termsPage.sections;
  const termsTitle = `Terms & Conditions | ${st.businessName || 'Ritesh Cleaning Service'}`;
  const origin = getSiteOrigin();
  usePageMeta(termsTitle, pg.heroSubtitle, {
    schemas: [
      buildWebPageSchema(origin, termsTitle, pg.heroSubtitle, '/terms-and-conditions'),
      buildBreadcrumbSchema(origin, [['/', 'Home'], ['/terms-and-conditions', 'Terms & Conditions']]),
    ],
  });

  return (
    <>
      <Hero badge={pg.heroBadge || 'Service Agreement'} h1={pg.heroTitle || 'Terms and Conditions'} sub={pg.heroSubtitle} />
      <div className="section max-w-3xl text-slate-700 space-y-6 text-sm leading-relaxed">
        {sections.map((sec, idx) => (
          <div key={idx} className="space-y-2">
            <h2 className="text-xl font-bold text-navy-900">{sec.heading}</h2>
            <p>{sec.body}</p>
          </div>
        ))}
      </div>
    </>
  );
}
