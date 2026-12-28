import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  Activity,
  Check,
  CloudSun,
  Download,
  Eye,
  Info,
  MapPin,
  Monitor,
  Moon,
  ShieldAlert,
  Star,
  Sun,
  Trash2,
  Waves,
  Wind,
} from 'lucide-react';
import { usePreferences } from '../hooks/usePreferences';
import { DISTRICTS, displayName, getLocationById } from '../lib/geography';
import { announce } from '../lib/announce';
import { clearLocalData } from '../lib/storage';
import { HAZARD_PREFERENCE_KEYS, type HazardPreference, type ThemePreference } from '../lib/storage';
import { CAP_COPY } from '../features/alerts/capCopy';
import { ExternalLink, cx } from '../components/ui';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun; helper: string }> = [
  { value: 'light', label: 'হালকা', icon: Sun, helper: 'গরম কাগজের পটভূমি ও গাঢ় নদী-সবুজ কালি' },
  { value: 'dark', label: 'গাঢ়', icon: Moon, helper: 'রাতের নদীর গাঢ় পটভূমি, একই বৈপরীত্য' },
  { value: 'system', label: 'সিস্টেম', icon: Monitor, helper: 'ডিভাইসের হালকা/গাঢ় সেটিং অনুসরণ করে' },
];

const HAZARD_META: Record<HazardPreference, { label: string; helper: string; icon: typeof Sun }> = {
  weather: { label: 'আবহাওয়া', helper: 'সারসংক্ষেপে আবহাওয়ার কার্ড ও মানচিত্র', icon: CloudSun },
  air_quality: { label: 'বায়ুর গুণমান', helper: 'US AQI ও দূষণকারীর কার্ড', icon: Wind },
  official: {
    label: 'সরকারি সতর্কতা (BMD CAP)',
    helper: 'CAP সতর্কতার কার্ড ও নেভিগেশনের সংখ্যা',
    icon: ShieldAlert,
  },
  earthquake: { label: 'ভূমিকম্প', helper: 'USGS ভূমিকম্পের কার্ড ও মানচিত্রের বৃত্ত', icon: Activity },
  flood: { label: 'বন্যা ও নদীর সূত্র', helper: 'FFWC লিংক-আউট কার্ড', icon: Waves },
};

function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function SettingsPage() {
  const { preferences, setTheme, setDefaultLocation, removeFavorite, setHazardVisible, resetPreferences } =
    usePreferences();
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(() => isStandalone());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (!dialog) return;
    if (confirmOpen && !dialog.open) dialog.showModal();
    else if (!confirmOpen && dialog.open) dialog.close();
  }, [confirmOpen]);

  const favourites = preferences.favoriteDistrictIds
    .map((id) => getLocationById(id))
    .filter((location): location is NonNullable<ReturnType<typeof getLocationById>> => location !== null);

  const sortedDistricts = [...DISTRICTS].sort((a, b) => displayName(a).localeCompare(displayName(b), 'bn'));

  const handleTheme = (theme: ThemePreference) => {
    setTheme(theme);
    announce('থিম সংরক্ষিত হয়েছে');
  };

  const handleDefaultLocation = (value: string) => {
    setDefaultLocation(value || null);
    announce(value ? 'ডিফল্ট জেলা সংরক্ষিত হয়েছে' : 'ডিফল্ট জেলা সরানো হয়েছে');
  };

  const handleHazard = (hazard: HazardPreference, visible: boolean) => {
    setHazardVisible(hazard, visible);
    announce('ড্যাশবোর্ড সেটিং সংরক্ষিত হয়েছে');
  };

  const handleReset = () => {
    resetPreferences();
    announce(CAP_COPY.savedToast);
  };

  const handleInstall = async () => {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      const choice = await installEvent.userChoice;
      if (choice.outcome === 'accepted') announce('অ্যাপ ইনস্টল করা হচ্ছে');
      setInstallEvent(null);
    } catch {
      announce('ইনস্টল প্রম্পট খোলা যায়নি');
    }
  };

  const handleClearData = async () => {
    setBusy(true);
    await clearLocalData();
    setConfirmOpen(false);
    announce('স্থানীয় সব তথ্য মুছে ফেলা হয়েছে');
    window.setTimeout(() => window.location.reload(), 400);
  };

  return (
    <div className="page page-narrow">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <div className="eyebrow">সেটিংস</div>
          <h1 className="t-h1">সেটিংস</h1>
          <p className="t-lead">
            থিম, ডিফল্ট জেলা, ড্যাশবোর্ডে কোন বিষয়গুলো দেখবেন আর স্থানীয়ভাবে সংরক্ষিত তথ্য — সব পরিবর্তন সঙ্গে সঙ্গে এই
            ব্রাউজারে সংরক্ষিত হয়।
          </p>
        </header>

        <section className="card card-pad-lg stack" aria-labelledby="settings-appearance-title">
          <h2 id="settings-appearance-title" className="card-title" style={{ margin: 0 }}>
            <Sun aria-hidden="true" />
            রূপ ও প্রদর্শন
          </h2>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="field-label" style={{ marginBottom: 8 }}>
              থিম
            </legend>
            <div className="grid-3" role="radiogroup" aria-label="থিম বাছাই">
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const checked = preferences.theme === option.value;
                return (
                  <label
                    key={option.value}
                    className={cx('pollutant', 'row')}
                    style={{
                      cursor: 'pointer',
                      alignItems: 'flex-start',
                      gap: 10,
                      borderColor: checked ? 'var(--color-brand)' : undefined,
                      boxShadow: checked ? 'inset 0 0 0 1px var(--color-brand)' : undefined,
                    }}
                  >
                    <input
                      type="radio"
                      name="theme"
                      value={option.value}
                      checked={checked}
                      onChange={() => handleTheme(option.value)}
                      style={{ marginTop: 4, accentColor: 'var(--color-brand)', width: 18, height: 18 }}
                    />
                    <span>
                      <span className="row" style={{ gap: 6, fontWeight: 600 }}>
                        <Icon className="icon icon-sm" aria-hidden="true" />
                        {option.label}
                      </span>
                      <span className="t-micro muted" style={{ display: 'block', marginTop: 2 }}>
                        {option.helper}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <p className="t-sm muted">
            গতি কমানোর নীতি: আপনার ডিভাইসে “কম অ্যানিমেশন” (prefers-reduced-motion) চালু থাকলে অ্যাপের সব
            ট্রানজিশন, অ্যানিমেশন ও মানচিত্রের নড়াচড়া স্বয়ংক্রিয়ভাবে বন্ধ থাকে। আলাদা টগল প্রয়োজন নেই।
          </p>
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="settings-location-title">
          <h2 id="settings-location-title" className="card-title" style={{ margin: 0 }}>
            <MapPin aria-hidden="true" />
            এলাকা
          </h2>
          <div className="field">
            <label className="field-label" htmlFor="default-district">
              ডিফল্ট জেলা
            </label>
            <select
              id="default-district"
              className="select"
              value={preferences.defaultLocationId ?? ''}
              onChange={(event) => handleDefaultLocation(event.target.value)}
              aria-describedby="default-district-help"
            >
              <option value="">নির্দিষ্ট নয় — সর্বশেষ নির্বাচিত এলাকা ব্যবহার হবে</option>
              {sortedDistricts.map((district) => (
                <option key={district.id} value={district.id}>
                  {displayName(district)} ({district.nameEn})
                </option>
              ))}
            </select>
            <p id="default-district-help" className="field-help">
              ঠিকানায় (URL) আলাদা এলাকা না থাকলে এই জেলার তথ্য দেখানো হবে। ডিফল্ট না থাকলে সর্বশেষ দেখা জেলা,
              তারপর ঢাকা ব্যবহার হয়।
            </p>
          </div>

          <div className="stack-sm">
            <div className="field-label row" style={{ gap: 6 }}>
              <Star className="icon icon-sm" aria-hidden="true" />
              প্রিয় এলাকা
            </div>
            {favourites.length === 0 ? (
              <p className="t-sm muted">
                এখনো কোনো প্রিয় জেলা নেই। উপরের “এলাকা বদলান” উইন্ডোতে যেকোনো জেলার পাশে তারার চিহ্নে চাপ দিলে
                সেটি এখানে যোগ হবে।
              </p>
            ) : (
              <ul className="list-reset stack-sm">
                {favourites.map((location) => (
                  <li key={location.id} className="row-between" style={{ gap: 8 }}>
                    <span className="row" style={{ gap: 6 }}>
                      <Star
                        className="icon icon-sm"
                        fill="currentColor"
                        style={{ color: 'var(--color-warning)' }}
                        aria-hidden="true"
                      />
                      <span style={{ fontWeight: 500 }}>{displayName(location)}</span>
                      <span className="t-micro muted">জেলা · {location.nameEn}</span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        removeFavorite(location.id);
                        announce('প্রিয় এলাকা থেকে সরানো হয়েছে');
                      }}
                      aria-label={`${displayName(location)} প্রিয় এলাকা থেকে সরান`}
                    >
                      সরান
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="settings-dashboard-title">
          <div className="row-between">
            <h2 id="settings-dashboard-title" className="card-title" style={{ margin: 0 }}>
              <Eye aria-hidden="true" />
              ড্যাশবোর্ড
            </h2>
            <span className="t-micro muted">যে বিষয়গুলো সারসংক্ষেপ পাতায় দেখাতে চান</span>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }} className="stack-sm">
            <legend className="sr-only">ড্যাশবোর্ডে দৃশ্যমান বিষয়</legend>
            {HAZARD_PREFERENCE_KEYS.map((hazard) => {
              const meta = HAZARD_META[hazard];
              const Icon = meta.icon;
              const checked = preferences.visibleHazards.includes(hazard);
              const isLastVisible = checked && preferences.visibleHazards.length === 1;
              return (
                <label
                  key={hazard}
                  className="row"
                  style={{
                    alignItems: 'flex-start',
                    gap: 10,
                    minHeight: 44,
                    cursor: isLastVisible ? 'not-allowed' : 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isLastVisible}
                    onChange={(event) => handleHazard(hazard, event.target.checked)}
                    style={{ marginTop: 5, width: 18, height: 18, accentColor: 'var(--color-brand)' }}
                  />
                  <span>
                    <span className="row" style={{ gap: 6, fontWeight: 600 }}>
                      <Icon className="icon icon-sm" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="t-micro muted" style={{ display: 'block' }}>
                      {meta.helper}
                      {isLastVisible ? ' · অন্তত একটি বিষয় দৃশ্যমান থাকতে হবে' : ''}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
          <p className="t-micro muted">
            আড়াল করলে শুধু সারসংক্ষেপ পাতার কার্ড লুকায়; প্রতিটি পাতার ঠিকানা ও নেভিগেশন আগের মতোই থাকে। CAP সতর্কতা
            লুকালেও নেভিগেশনের সতর্কতা পাতা সবসময় পাওয়া যায়।
          </p>
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="settings-privacy-title">
          <h2 id="settings-privacy-title" className="card-title" style={{ margin: 0 }}>
            <Trash2 aria-hidden="true" />
            গোপনীয়তা ও সংরক্ষণ
          </h2>
          <ul className="list-reset stack-sm t-sm ink-2">
            <li>
              <strong>এই ব্রাউজারে কী সংরক্ষিত হয়:</strong> পছন্দ (থিম, ডিফল্ট জেলা, প্রিয় জেলা, দৃশ্যমান বিষয়) এবং
              সূত্র থেকে সর্বশেষ সফলভাবে আনা তথ্যের সংক্ষিপ্ত কপি — যাতে অফলাইনে বা সূত্র বন্ধ থাকলে “সর্বশেষ সংরক্ষিত
              তথ্য” দেখানো যায়।
            </li>
            <li>
              <strong>কী সংরক্ষিত হয় না:</strong> কোনো অ্যাকাউন্ট, নাম, ইমেল বা ট্র্যাকিং নেই; কোনো সার্ভার-সাইড
              ডেটাবেস নেই। “আমার অবস্থান ব্যবহার করুন” চাপলে অবস্থান শুধু নিকটতম জেলা বের করতে এই ব্রাউজারেই ব্যবহৃত
              হয়; কোথাও পাঠানো বা সংরক্ষণ করা হয় না।
            </li>
            <li>
              <strong>সার্ভিস ওয়ার্কার:</strong> শুধু অ্যাপের শেল ও স্ট্যাটিক ফাইল ক্যাশ করে; BMD CAP প্রক্সি (
              <span className="mono">/api/bmd-cap</span>) কখনো ক্যাশ হয় না।
            </li>
          </ul>
          <div className="row">
            <button type="button" className="btn btn-danger" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="icon icon-sm" aria-hidden="true" />
              স্থানীয় তথ্য মুছুন
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleReset}>
              <Check className="icon icon-sm" aria-hidden="true" />
              সেটিংস ডিফল্টে ফেরান
            </button>
          </div>
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="settings-install-title">
          <h2 id="settings-install-title" className="card-title" style={{ margin: 0 }}>
            <Download aria-hidden="true" />
            অ্যাপ ইনস্টল
          </h2>
          {installed ? (
            <p className="t-sm ink-2 row" style={{ gap: 6 }}>
              <Check className="icon icon-sm" style={{ color: 'var(--color-success)' }} aria-hidden="true" />
              বাংলাদেশ ওয়াচার এখন এই ডিভাইসে অ্যাপ হিসেবে চলছে (স্ট্যান্ডঅ্যালোন মোড)।
            </p>
          ) : installEvent ? (
            <>
              <p className="t-sm ink-2">
                বাংলাদেশ ওয়াচারকে হোম স্ক্রিন বা ডেস্কটপে অ্যাপের মতো ইনস্টল করে অফলাইনেও খুলতে পারেন। অ্যাপের শেল ও
                সর্বশেষ সংরক্ষিত তথ্য তখনো পাওয়া যাবে; নতুন তথ্য আসতে ইন্টারনেট লাগবে।
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => void handleInstall()}
                style={{ alignSelf: 'flex-start' }}
              >
                <Download className="icon icon-sm" aria-hidden="true" />
                অ্যাপ ইনস্টল করুন
              </button>
            </>
          ) : (
            <>
              <p className="t-sm ink-2">
                এই ব্রাউজার এখন সরাসরি ইনস্টল প্রম্পট দিচ্ছে না। আপনি নিজে থেকেও ইনস্টল করতে পারেন:
              </p>
              <ul className="list-reset stack-sm t-sm ink-2">
                <li>
                  <strong>Chrome / Edge (ডেস্কটপ):</strong> ঠিকানার বারের ডানদিকে ইনস্টল আইকনে ক্লিক করুন, অথবা
                  ব্রাউজার মেনু → “Install Bangladesh Watcher”।
                </li>
                <li>
                  <strong>Android Chrome:</strong> মেনু (⋮) → “Add to Home screen” / “Install app”।
                </li>
                <li>
                  <strong>iPhone / iPad Safari:</strong> Share বোতাম → “Add to Home Screen”।
                </li>
              </ul>
              <p className="t-micro muted">
                ইনস্টল সুবিধা পেতে সাইটটি HTTPS-এ খোলা থাকা দরকার; প্রথমবার খোলার পর অ্যাপ শেল ক্যাশ হয়।
              </p>
            </>
          )}
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="settings-about-title">
          <h2 id="settings-about-title" className="card-title" style={{ margin: 0 }}>
            <Info aria-hidden="true" />
            অ্যাপ সম্পর্কে
          </h2>
          <dl className="kv t-sm" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
            <div>
              <dt>সংস্করণ</dt>
              <dd className="mono">1.0.0</dd>
            </div>
            <div>
              <dt>ভিত্তি</dt>
              <dd>BanglayAI BUILD EVENT #1 (2027) — Problem 01</dd>
            </div>
            <div>
              <dt>ভাষা</dt>
              <dd>বাংলা-প্রথম; সূত্রের ইংরেজি মূল পাঠ অপরিবর্তিত</dd>
            </div>
            <div>
              <dt>ভূগোল</dt>
              <dd>OCHA COD-AB: ৮ বিভাগ, ৬৪ জেলা, ৫০৭ উপজেলা/সিটি কর্পোরেশন</dd>
            </div>
          </dl>
          <p className="t-sm muted">{CAP_COPY.disclaimer}</p>
          <div className="row" style={{ gap: 12 }}>
            <Link to="/sources" className="btn btn-secondary btn-sm">
              তথ্যসূত্র ও স্বচ্ছতা
            </Link>
            <ExternalLink href="https://aware.ddm.gov.bd/home" className="t-sm">
              DDM AWARE
            </ExternalLink>
            <a href="tel:999" className="t-sm">
              ৯৯৯
            </a>
            <a href="tel:1090" className="t-sm">
              ১০৯০
            </a>
          </div>
        </section>
      </div>

      <dialog
        ref={confirmRef}
        className="bw-dialog"
        aria-labelledby="clear-dialog-title"
        aria-describedby="clear-dialog-desc"
        onCancel={(event) => {
          event.preventDefault();
          setConfirmOpen(false);
        }}
        onClose={() => setConfirmOpen(false)}
        onClick={(event) => {
          if (event.target === confirmRef.current) setConfirmOpen(false);
        }}
      >
        <div className="dialog-head">
          <h2 id="clear-dialog-title" className="t-h2">
            স্থানীয় তথ্য মুছবেন?
          </h2>
        </div>
        <div className="dialog-body">
          <p id="clear-dialog-desc" className="t-sm ink-2">
            {CAP_COPY.resetConfirm} এরপর অ্যাপটি ডিফল্ট সেটিংস ও নতুন করে সূত্র থেকে তথ্য নিয়ে চালু হবে।
          </p>
        </div>
        <div className="dialog-foot">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setConfirmOpen(false)}
            disabled={busy}
          >
            বাতিল
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => void handleClearData()}
            disabled={busy}
          >
            <Trash2 className="icon icon-sm" aria-hidden="true" />
            {busy ? 'মোছা হচ্ছে…' : 'হ্যাঁ, মুছে ফেলুন'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
