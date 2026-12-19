import { useState, useEffect, createContext, useContext } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, Phone, MessageCircle, MapPin, Mail, Clock, ShieldCheck, ChevronDown } from 'lucide-react';
import { useApi } from '../hooks.js';
import { defaultSettings, servicesData, areasData } from '../data.js';
import { resolveImageUrl } from '../config/images.js';

const SettingsCtx = createContext({});
export const useSettings = () => useContext(SettingsCtx);

const nav = [
  ['/', 'Home'],
  ['/services', 'Services'],
  ['/locations', 'Locations'],
  ['/why-choose-us', 'Why Us'],
  ['/blog', 'Blog'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
];

const waLink = (n) => {
  const digits = String(n || '').replace(/\D/g, '');
  if (!digits) return 'https://wa.me/918264495171';
  return digits.length === 10 ? `https://wa.me/91${digits}` : `https://wa.me/${digits}`;
};

export default function Layout() {
  const { data: s } = useApi('/public/settings');
  const { data: svcsApi } = useApi('/public/services');
  const { data: areasApi } = useApi('/public/areas');
  const [open, setOpen] = useState(false);
  const [mobileDrop, setMobileDrop] = useState(null);
  const navServices = (svcsApi && svcsApi.length > 0 ? svcsApi : servicesData).map((x) => [`/services/${x.slug}`, x.name]);
  const navAreas = (areasApi && areasApi.length > 0 ? areasApi : areasData).map((x) => [`/locations/${x.slug}`, x.name]);

  const validApiSettings =
    s && s.businessName && !s.businessName.includes('placeholder') && s.businessName !== 'SparkleClean Pro' ? s : null;
  const st = validApiSettings
    ? {
        ...defaultSettings,
        ...validApiSettings,
        social: { ...defaultSettings.social, ...(validApiSettings.social || {}) },
        homeContent: {
          ...defaultSettings.homeContent,
          ...(validApiSettings.homeContent || {}),
          promoBanner: {
            ...defaultSettings.homeContent.promoBanner,
            ...(validApiSettings.homeContent?.promoBanner || {}),
          },
          commercialSection: {
            ...defaultSettings.homeContent.commercialSection,
            ...(validApiSettings.homeContent?.commercialSection || {}),
          },
          ctaBanner: {
            ...defaultSettings.homeContent.ctaBanner,
            ...(validApiSettings.homeContent?.ctaBanner || {}),
          },
        },
        aboutContent: {
          ...defaultSettings.aboutContent,
          ...(validApiSettings.aboutContent || {}),
        },
        pagesContent: {
          ...defaultSettings.pagesContent,
          ...(validApiSettings.pagesContent || {}),
        },
      }
    : defaultSettings;

  // Dynamically sync Favicon from admin settings across all devices
  useEffect(() => {
    const rawFav = !st.favicon || st.favicon === '/images/logo.svg' || st.favicon === '/images/ritesh-logo.svg'
      ? '/favicon.png'
      : st.favicon;
    const fav = resolveImageUrl(rawFav);
    if (!fav) return;
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = fav;
  }, [st.favicon, st.logo]);

  const track = (name) => window.gtag?.('event', name);
  const logoSrc = resolveImageUrl(
    !st.logo || st.logo === '/images/logo.svg' || st.logo === '/images/ritesh-logo.svg'
      ? '/images/ritesh-logo.png'
      : st.logo
  );

  return (
    <SettingsCtx.Provider value={st}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-blue-100/80 bg-white/80 backdrop-blur-xl shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 shrink-0" onClick={() => setOpen(false)}>
            <img src={logoSrc} alt={st.logoAlt || st.businessName || 'Ritesh Cleaning Service'} className="h-11 w-11 sm:h-12 sm:w-12 rounded-full object-contain shrink-0" />
            <div className="leading-tight">
              <span className="block text-sm sm:text-lg font-extrabold tracking-tight text-navy-900">
                Ritesh <span className="text-brand">Cleaning Service</span>
              </span>
              <span className="hidden sm:block text-[10px] font-bold uppercase tracking-[0.14em] text-leaf-600">
                Clean Home... Happy Home...
              </span>
            </div>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-5 lg:gap-6 md:flex">
            {nav.map(([to, l]) => {
              const dropItems = to === '/services' ? navServices : to === '/locations' ? navAreas : null;
              if (!dropItems) {
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    className={({ isActive }) => `text-sm font-semibold transition-colors hover:text-brand ${isActive ? 'text-brand' : 'text-slate-700'}`}
                  >
                    {l}
                  </NavLink>
                );
              }
              return (
                <div key={to} className="relative group">
                  <NavLink
                    to={to}
                    className={({ isActive }) => `inline-flex items-center gap-1 py-2 text-sm font-semibold transition-colors hover:text-brand ${isActive ? 'text-brand' : 'text-slate-700'}`}
                  >
                    <span>{l}</span>
                    <ChevronDown size={14} className="transition-transform duration-200 group-hover:rotate-180" />
                  </NavLink>
                  <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:visible group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 absolute left-0 top-full pt-1.5 z-50 w-64">
                    <div className="rounded-2xl border border-blue-100 bg-white/95 backdrop-blur-xl p-2 shadow-xl">
                      <Link
                        to={to}
                        className="block rounded-xl px-3 py-2 text-xs font-bold uppercase tracking-wider text-brand hover:bg-brand-50"
                      >
                        All {l}
                      </Link>
                      <div className="my-1 border-t border-slate-100" />
                      {dropItems.map(([subTo, subLabel]) => (
                        <NavLink
                          key={subTo}
                          to={subTo}
                          className={({ isActive }) =>
                            `block rounded-xl px-3 py-2 text-xs font-medium transition-colors ${isActive ? 'bg-brand-50 text-brand font-semibold' : 'text-slate-700 hover:bg-slate-50 hover:text-brand'}`
                          }
                        >
                          {subLabel}
                        </NavLink>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
            <Link to="/book-cleaning" className="btn btn-primary !py-2 !px-4 text-xs whitespace-nowrap">
              Book a Cleaning
            </Link>
          </nav>
          <button
            className="md:hidden rounded-lg p-2 min-h-[44px] min-w-[44px]"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav aria-label="Mobile" className="border-t border-blue-100 bg-white/95 backdrop-blur-xl px-4 pb-4 md:hidden">
            {nav.map(([to, l]) => {
              const dropItems = to === '/services' ? navServices : to === '/locations' ? navAreas : null;
              if (!dropItems) {
                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => `block py-2.5 text-base font-semibold ${isActive ? 'text-brand' : 'text-navy-900'}`}
                  >
                    {l}
                  </NavLink>
                );
              }
              const isDropOpen = mobileDrop === to;
              return (
                <div key={to} className="border-b border-slate-100/80 last:border-b-0">
                  <div className="flex items-center justify-between">
                    <NavLink
                      to={to}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) => `block py-2.5 text-base font-semibold flex-1 ${isActive ? 'text-brand' : 'text-navy-900'}`}
                    >
                      {l}
                    </NavLink>
                    <button
                      type="button"
                      onClick={() => setMobileDrop(isDropOpen ? null : to)}
                      aria-expanded={isDropOpen}
                      aria-label={`Toggle ${l} submenu`}
                      className="p-2.5 text-slate-600 hover:text-brand"
                    >
                      <ChevronDown size={18} className={`transition-transform ${isDropOpen ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                  {isDropOpen && (
                    <div className="pl-3 pb-2 space-y-1">
                      {dropItems.map(([subTo, subLabel]) => (
                        <NavLink
                          key={subTo}
                          to={subTo}
                          onClick={() => {
                            setOpen(false);
                            setMobileDrop(null);
                          }}
                          className={({ isActive }) => `block py-1.5 text-sm ${isActive ? 'text-brand font-semibold' : 'text-slate-600'}`}
                        >
                          {subLabel}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <Link to="/book-cleaning" onClick={() => setOpen(false)} className="btn btn-primary mt-2 w-full">
              Book a Cleaning
            </Link>
          </nav>
        )}
      </header>

      <main id="main">
        <Outlet />
      </main>

      <footer className={`bg-gradient-to-br from-navy-950 via-navy-900 to-blue-950 text-slate-300 ${(st.phone || st.whatsapp) ? 'pb-24 md:pb-0' : ''}`}>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src={logoSrc} alt={st.logoAlt || st.businessName} className="h-14 w-14 rounded-full object-contain shadow-sm shrink-0" />
              <div className="leading-tight">
                <span className="block text-base sm:text-lg font-extrabold tracking-tight text-white">
                  Ritesh <span className="text-sky-300">Cleaning Service</span>
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-leaf-500">
                  Clean Home... Happy Home...
                </span>
              </div>
            </div>
            <p className="text-sm text-slate-300/90 leading-relaxed">{st.footerDescription || st.businessDescription || st.tagline}</p>
            {st.footerBadge && (
              <div className="flex items-center gap-2 text-xs font-medium text-lime-300 bg-white/10 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-full w-fit">
                <ShieldCheck size={14} /> {st.footerBadge}
              </div>
            )}
          </div>
          <div>
            <p className="font-semibold text-white tracking-wide uppercase text-xs">Quick Links</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {[
                ['/about', 'About Us'],
                ['/services', 'All Cleaning Services'],
                ['/why-choose-us', 'Why Choose Us'],
                ['/faqs', 'FAQs'],
                ['/blog', 'Cleaning Blog'],
                ['/contact', 'Contact & Map'],
                ['/admin/login', 'Admin Sign In'],
              ].map(([to, l]) => (
                <li key={to}>
                  <Link className="hover:text-sky-300 transition-colors" to={to}>
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold text-white tracking-wide uppercase text-xs">Tricity Locations</p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link className="hover:text-sky-300 transition-colors" to="/locations/chandigarh">Cleaning in Chandigarh</Link></li>
              <li><Link className="hover:text-sky-300 transition-colors" to="/locations/mohali">Cleaning in Mohali</Link></li>
              <li><Link className="hover:text-sky-300 transition-colors" to="/locations/zirakpur">Cleaning in Zirakpur</Link></li>
              <li><Link className="hover:text-sky-300 transition-colors" to="/locations/kharar">Cleaning in Kharar</Link></li>
              <li><Link className="hover:text-sky-300 transition-colors" to="/locations/derabassi">Cleaning in Derabassi</Link></li>
            </ul>
            {st.serviceLocationsNote && <p className="mt-4 text-xs text-sky-200/80 leading-relaxed">{st.serviceLocationsNote}</p>}
          </div>
          <div>
            <p className="font-semibold text-white tracking-wide uppercase text-xs">Contact & Location</p>
            <ul className="mt-4 space-y-3 text-sm">
              {st.phone && (
                <li className="flex items-center gap-2.5">
                  <Phone size={15} className="text-sky-300 shrink-0" />
                  <a className="hover:text-white font-semibold" href={`tel:${st.phone}`}>
                    {st.phone}
                  </a>
                </li>
              )}
              {st.email && (
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-sky-300 shrink-0" />
                  <a className="hover:text-white break-all" href={`mailto:${st.email}`}>
                    {st.email}
                  </a>
                </li>
              )}
              {st.addressLine && (
                <li className="flex items-start gap-2.5">
                  <MapPin size={15} className="text-sky-300 shrink-0 mt-0.5" />
                  <span className="text-slate-300">{st.addressLine}</span>
                </li>
              )}
              {st.openingHours && (
                <li className="flex items-start gap-2.5">
                  <Clock size={15} className="text-sky-300 shrink-0 mt-0.5" />
                  <span className="text-slate-300">{st.openingHours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-6 text-center text-xs text-slate-300/80 sm:px-6 flex flex-col sm:flex-row flex-wrap items-center justify-between max-w-6xl mx-auto gap-3">
          <span>{st.copyrightText || `© ${new Date().getFullYear()} ${st.businessName}. All rights reserved.`}</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span>·</span>
            <Link to="/terms-and-conditions" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <span>·</span>
            <a href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </a>
            <span>·</span>
            <Link to="/admin" className="hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </footer>

      {(st.phone || st.whatsapp) && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-blue-200/80 bg-white/85 backdrop-blur-xl px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(0,44,106,0.08)] md:hidden">
          {st.phone && (
            <a href={`tel:${st.phone}`} onClick={() => track('call_click')} className="btn btn-primary flex-1">
              <Phone size={16} /> Call {st.phone}
            </a>
          )}
          {st.whatsapp && (
            <a href={waLink(st.whatsapp)} onClick={() => track('whatsapp_click')} target="_blank" rel="noopener noreferrer" className="btn btn-ghost flex-1">
              <MessageCircle size={16} /> WhatsApp
            </a>
          )}
        </div>
      )}
    </SettingsCtx.Provider>
  );
}
