import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  BellRing,
  BookOpen,
  ChevronDown,
  CloudSun,
  House,
  Map as MapIcon,
  MapPin,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Waves,
  Wind,
  X,
  type LucideIcon,
} from 'lucide-react';
import { usePreferences } from '../hooks/usePreferences';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useNow, useOnlineStatus } from '../hooks/useRuntime';
import { useCapData } from '../hooks/useMonitoringData';
import { displayName, locationTypeBn } from '../lib/geography';
import { formatDhakaDateTime } from '../lib/format';
import { announce } from '../lib/announce';
import { CAP_COPY } from '../features/alerts/capCopy';
import { LocationPicker } from './LocationPicker';
import { GaugeMark } from './Logo';
import { LiveRegion, SkeletonBlock } from './ui';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'সারসংক্ষেপ', icon: House, end: true },
  { to: '/map', label: 'মানচিত্র', icon: MapIcon },
  { to: '/alerts', label: 'সতর্কতা', icon: BellRing },
  { to: '/weather', label: 'আবহাওয়া', icon: CloudSun },
  { to: '/air-quality', label: 'বায়ুর গুণমান', icon: Wind },
  { to: '/earthquakes', label: 'ভূমিকম্প', icon: Activity },
  { to: '/flood', label: 'বন্যা ও নদী', icon: Waves },
  { to: '/sources', label: 'তথ্যসূত্র', icon: BookOpen },
  { to: '/settings', label: 'সেটিংস', icon: Settings },
];

const BOTTOM_NAV: NavItem[] = [
  { to: '/', label: 'সারসংক্ষেপ', icon: House, end: true },
  { to: '/map', label: 'মানচিত্র', icon: MapIcon },
  { to: '/alerts', label: 'সতর্কতা', icon: BellRing },
  { to: '/sources', label: 'সূত্র', icon: BookOpen },
  { to: '/settings', label: 'সেটিংস', icon: Settings },
];

function BrandLockup() {
  return (
    <NavLink to="/" className="sidebar-brand">
      <GaugeMark size={34} />
      <span>
        <span className="wordmark-bn">বাংলাদেশ ওয়াচার</span>
        <span className="wordmark-en">Bangladesh Watcher</span>
        <span className="sr-only"> — সারসংক্ষেপ পাতা</span>
      </span>
    </NavLink>
  );
}

function Helplines({ compact = false }: { compact?: boolean }) {
  return (
    <div className="stack-sm">
      {!compact ? <div className="eyebrow">জরুরি নম্বর</div> : null}
      <div className="helplines">
        <a className="helpline" href="tel:999">
          <strong>৯৯৯</strong>
          <span>জরুরি সেবা</span>
        </a>
        <a className="helpline" href="tel:1090">
          <strong>১০৯০</strong>
          <span>দুর্যোগের তথ্য</span>
        </a>
      </div>
    </div>
  );
}

function ThemeQuickToggle() {
  const { preferences, setTheme } = usePreferences();
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  );
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  const isDark = preferences.theme === 'dark' || (preferences.theme === 'system' && systemDark);
  const apply = (theme: 'light' | 'dark') => {
    setTheme(theme);
    announce(theme === 'dark' ? 'গাঢ় থিম চালু হয়েছে' : 'হালকা থিম চালু হয়েছে');
  };
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={() => apply(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'হালকা থিমে বদলান' : 'গাঢ় থিমে বদলান'}
      style={{ width: '100%' }}
    >
      {isDark ? (
        <Sun className="icon icon-sm" aria-hidden="true" />
      ) : (
        <Moon className="icon icon-sm" aria-hidden="true" />
      )}
      {isDark ? 'হালকা থিম' : 'গাঢ় থিম'}
    </button>
  );
}

function SidebarHealth() {
  const cap = useCapData();
  const online = useOnlineStatus();
  const feed = cap.feedStatus;
  const state = !online
    ? { label: 'অফলাইন', dot: 'dot-info' }
    : feed === 'live'
      ? { label: 'CAP ফিড হালনাগাদ', dot: 'dot-fresh' }
      : feed === 'aging'
        ? { label: 'CAP ফিড কিছুটা পুরোনো', dot: 'dot-aging' }
        : feed === 'error' || feed === 'unavailable'
          ? { label: 'CAP ফিড পাওয়া যাচ্ছে না', dot: 'dot-stale' }
          : { label: 'CAP ফিড যাচাইকৃত নয়', dot: 'dot-aging' };
  return (
    <NavLink
      to="/sources"
      className="sidebar-block t-micro"
      style={{ textDecoration: 'none', color: 'var(--color-ink-2)' }}
    >
      <span className="row" style={{ gap: 6 }}>
        <span className={`dot ${state.dot}`} aria-hidden="true" />
        <span>{state.label}</span>
      </span>
      <span className="muted" style={{ display: 'block', marginTop: 2 }}>
        সূত্রের অবস্থা দেখুন →
      </span>
    </NavLink>
  );
}

export function AppShell() {
  const location = useLocation();
  const { location: selected, selectLocation } = useSelectedLocation();
  const now = useNow(30_000);
  const online = useOnlineStatus();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDialogElement>(null);
  const queryClient = useQueryClient();
  const fetchingCount = useIsFetching();
  const cap = useCapData();
  const confirmedCount = cap.feedStatus === 'live' ? cap.resolution.activeConfirmed.length : 0;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const dialog = menuRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    else if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  const refreshAll = async () => {
    await queryClient.refetchQueries({ type: 'active' });
    announce('তথ্য হালনাগাদ করার চেষ্টা সম্পন্ন হয়েছে');
  };

  const handleSelectLocation = (locationId: string) => {
    selectLocation(locationId);
    announce('এলাকা বদলানো হয়েছে');
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        মূল বিষয়বস্তুতে যান
      </a>
      <div className="app-shell">
        <aside className="sidebar" aria-label="প্রধান নেভিগেশন">
          <div style={{ paddingInline: 6, paddingTop: 2 }}>
            <BrandLockup />
          </div>
          <nav className="stack-sm" aria-label="পাতাসমূহ" style={{ gap: 2 }}>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const showBadge = item.to === '/alerts' && confirmedCount > 0;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className="nav-link">
                  <Icon className="icon" aria-hidden="true" />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {showBadge ? (
                    <span className="badge badge-danger" title="CAP ফিডের সর্বশেষ ৫টির মধ্যে নিশ্চিত সক্রিয়">
                      {confirmedCount.toLocaleString('bn-BD')}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
          </nav>
          <div style={{ marginTop: 'auto' }} className="stack">
            <div className="sidebar-block">
              <Helplines />
            </div>
            <SidebarHealth />
            <ThemeQuickToggle />
          </div>
        </aside>

        <div className="main-col">
          <header className="topbar">
            <button
              type="button"
              className="btn btn-ghost btn-icon mobile-only"
              onClick={() => setMenuOpen(true)}
              aria-label="সব পাতা ও নেভিগেশন খুলুন"
              aria-haspopup="dialog"
            >
              <Menu className="icon" aria-hidden="true" />
            </button>

            <div className="topbar-loc">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPickerOpen(true)}
                aria-haspopup="dialog"
                aria-label={`এলাকা বদলান — বর্তমানে ${displayName(selected)}, ${locationTypeBn(selected)}`}
                title={`${displayName(selected)} — ${locationTypeBn(selected)}`}
                style={{ maxWidth: '100%' }}
              >
                <MapPin className="icon icon-sm" aria-hidden="true" />
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    maxWidth: 'min(46vw, 220px)',
                  }}
                >
                  {displayName(selected)}
                </span>
                <span className="muted t-micro" style={{ whiteSpace: 'nowrap' }}>
                  {locationTypeBn(selected)}
                </span>
                <ChevronDown className="icon icon-sm" aria-hidden="true" />
              </button>
            </div>

            <div className="topbar-date mono" style={{ fontSize: '0.78rem' }} aria-label="ঢাকার তারিখ ও সময়">
              {formatDhakaDateTime(now.toISOString())}
            </div>

            <div className="topbar-status">
              <span className={`pill ${online ? 'pill-fresh' : 'pill-offline'}`}>
                <span className={`dot ${online ? 'dot-fresh' : 'dot-info'}`} aria-hidden="true" />
                {online ? 'অনলাইন' : 'অফলাইন'}
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void refreshAll()}
              disabled={fetchingCount > 0}
              aria-label="সব সক্রিয় তথ্য হালনাগাদ করুন"
            >
              <RefreshCw
                className={fetchingCount > 0 ? 'icon icon-sm spin-slow' : 'icon icon-sm'}
                aria-hidden="true"
              />
            </button>
          </header>

          {!online ? (
            <div style={{ padding: '10px 16px 0' }}>
              <div className="notice notice-info" role="status">
                <span className="dot dot-info" aria-hidden="true" />
                <div>{CAP_COPY.offlineSnapshot}</div>
              </div>
            </div>
          ) : null}

          <main id="main-content" tabIndex={-1}>
            <Suspense
              fallback={
                <div className="page" role="status" aria-label="পাতা আনা হচ্ছে">
                  <div className="card card-pad-lg">
                    <SkeletonBlock lines={5} />
                  </div>
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>

      <nav className="bottom-nav" aria-label="মোবাইল নেভিগেশন">
        {BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} end={item.end}>
              <Icon className="icon" aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <dialog
        ref={menuRef}
        className="bw-dialog"
        aria-labelledby="menu-title"
        onCancel={(event) => {
          event.preventDefault();
          setMenuOpen(false);
        }}
        onClose={() => setMenuOpen(false)}
        onClick={(event) => {
          if (event.target === menuRef.current) setMenuOpen(false);
        }}
      >
        <div className="dialog-head">
          <div>
            <h2 id="menu-title" className="t-h2">
              সব পাতা
            </h2>
            <p className="t-micro muted">এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={() => setMenuOpen(false)}
            aria-label="মেনু বন্ধ করুন"
          >
            <X className="icon" aria-hidden="true" />
          </button>
        </div>
        <div className="dialog-body">
          <nav className="loc-list" aria-label="সব পাতা">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className="nav-link"
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="icon" aria-hidden="true" />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {item.to === '/alerts' && confirmedCount > 0 ? (
                    <span className="badge badge-danger">{confirmedCount.toLocaleString('bn-BD')}</span>
                  ) : null}
                </NavLink>
              );
            })}
          </nav>
          <hr className="divider" />
          <Helplines />
          <ThemeQuickToggle />
        </div>
      </dialog>

      <LocationPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        currentLocationId={selected.id}
        onSelect={handleSelectLocation}
      />
      <LiveRegion />
    </>
  );
}
