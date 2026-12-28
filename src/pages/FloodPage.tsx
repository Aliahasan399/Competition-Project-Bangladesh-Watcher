import { useMemo } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ExternalLink as ExternalLinkIcon,
  FileText,
  Waves,
} from 'lucide-react';
import { useSelectedLocation } from '../hooks/useSelectedLocation';
import { useCapData } from '../hooks/useMonitoringData';
import { CAP_COPY } from '../features/alerts/capCopy';
import { buildTimeline } from '../features/alerts/buildTimeline';
import { AlertCard } from '../components/AlertCard';
import { CapFeedNotice } from '../components/CapFeedNotice';
import { ExternalLink, KindBadge, StatePanel } from '../components/ui';

const FFWC_LINKS = [
  {
    href: 'https://ffwc.gov.bd/app',
    title: 'FFWC ওয়েব অ্যাপ',
    label: 'সরকারি',
    description:
      'নদীর পানির স্তর, বিপদসীমা, ১/৩/৫ দিনের পূর্বাভাস ও বন্যা সতর্কতা দেখার সরকারি ওয়েব অ্যাপ। এটিই পানির স্তরের প্রাথমিক সূত্র।',
    icon: Waves,
  },
  {
    href: 'https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf',
    title: 'FFWC পাবলিক বুলেটিন (PDF)',
    label: 'বুলেটিন ডকুমেন্ট',
    description:
      'সরকারি স্ট্যাটিক বুলেটিন PDF। এটি একটি প্রতিবেদন, স্টেশনভিত্তিক কাঠামোবদ্ধ ডেটা নয় — তাই অ্যাপে সরাসরি যুক্ত করা হয়নি।',
    icon: FileText,
  },
  {
    href: 'http://old.ffwc.gov.bd/',
    title: 'পুরাতন FFWC পোর্টাল (লিগ্যাসি)',
    label: 'লিগ্যাসি · শুধু HTTP',
    description:
      'পুরাতন পোর্টাল শুধু HTTP-তে চলে (HTTPS নয়)। এতে প্রকাশ্য টেবিল ও বুলেটিন আছে, কিন্তু নিরাপদ কাঠামোবদ্ধ API নেই।',
    icon: BookOpen,
  },
];

export function FloodPage() {
  const { location } = useSelectedLocation();
  const cap = useCapData();
  const now = useMemo(() => new Date(), []);

  const weatherBulletins = useMemo(() => {
    const items = buildTimeline({
      capResolution: cap.resolution,
      capResponse: cap.response,
      regionalQuakes: null,
      air: null,
      location,
      now,
    });
    return items.filter((item) => item.providerId === 'bmd-cap').slice(0, 3);
  }, [cap.resolution, cap.response, location, now]);

  return (
    <div className="page page-narrow">
      <div className="stack" style={{ gap: 16 }}>
        <header className="stack-sm">
          <Link to={`/?loc=${location.id}`} className="t-sm row" style={{ gap: 4, textDecoration: 'none' }}>
            <ArrowLeft className="icon icon-sm" aria-hidden="true" />
            সারসংক্ষেপে ফিরুন
          </Link>
          <div className="eyebrow">বন্যা ও নদী</div>
          <h1 className="t-h1">বন্যা ও নদী</h1>
          <p className="t-lead">{CAP_COPY.floodUnavailable}</p>
        </header>

        <div className="notice notice-warning">
          <AlertTriangle className="icon" aria-hidden="true" />
          <div>
            <strong>নদীর পানির স্তর, বিপদসীমা বা বন্যার পূর্বাভাসের কোনো সংখ্যা এই অ্যাপে দেখানো হয় না।</strong>{' '}
            কারণ আমাদের কাছে অনুমোদিত, নির্ভরযোগ্য ও যাচাইযোগ্য নদীর ডেটা নেই — অনুমান করে কোনো গেজ বা মানচিত্র তৈরি
            করা তথ্যের বিশ্বাসযোগ্যতা নষ্ট করে।
          </div>
        </div>

        <section className="card card-pad-lg" aria-labelledby="flood-why-title">
          <h2 id="flood-why-title" className="card-title" style={{ marginBottom: 10 }}>
            <BookOpen aria-hidden="true" />
            FFWC কী প্রকাশ করে, আমরা কী পেয়েছি
          </h2>
          <div className="stack t-sm ink-2">
            <p>
              <strong>FFWC / BWDB কী প্রকাশ করে:</strong> নদীর পানির স্তর, বিপদসীমা, ১/৩/৫ দিনের পূর্বাভাস ও বন্যা
              সতর্কতা — বাংলাদেশের নদী ব্যবস্থাপনার সরকারি সূত্র।
            </p>
            <p>
              <strong>আমরা যা যাচাই করেছি:</strong> FFWC-এর ওয়েব অ্যাপের API ভিত্তি (
              <span className="mono">api.ffwc.gov.bd</span>) অনুমতিহীন অনুরোধে খালি{' '}
              <span className="mono">{'{}'}</span> ফেরত দেয় বা <span className="mono">403</span> দেখায়; নথিভুক্ত
              ব্যবহারের শর্ত কেবল নিবন্ধনের পর পাওয়া যায়। ২৫ ডিসেম্বর ২০২৬-এ এ বিষয়ে অনুসন্ধান করা হয়েছে।
            </p>
            <p>
              <strong>আমরা কী করি না:</strong> FFWC-এর অ্যাপ বান্ডল থেকে পাওয়া কোনো অভ্যন্তরীণ হেডার বা অনুমতিহীন
              এন্ডপয়েন্ট ব্যবহার করি না, সাইট স্ক্র্যাপ করি না, এবং নদীর পানির স্তর অনুমান করে দেখাই না।
            </p>
            <p>
              <strong>GloFAS কেন নেই:</strong> Open-Meteo-এর GloFAS মডেল নদীর প্রবাহ (m³/s) দেয়, পানির স্তর নয়।
              COD-AB-এর প্রতিনিধি পয়েন্টে যাচাইয়ে ৮টির মধ্যে ৬টিতে নিকটতম গ্রিড সেল স্থানীয় সর্বোচ্চের ১%-এরও কম
              প্রবাহ এনেছে; ০.১° সরালে ফল ৯৮.৭ গুণ থেকে ১০ লাখ গুণ পর্যন্ত বদলেছে। তাই এটি প্রদর্শন থেকে বাদ দেওয়া
              হয়েছে।
            </p>
            <p>
              <strong>আপনার করণীয়:</strong> পানির স্তর, বিপদসীমা বা বন্যার সরকারি সতর্কতার জন্য সরাসরি FFWC-র
              সরকারি সূত্র দেখুন এবং স্থানীয় প্রশাসনের নির্দেশনা অনুসরণ করুন।
            </p>
          </div>
        </section>

        <section aria-labelledby="flood-links-title" className="stack">
          <h2 id="flood-links-title" className="t-h2">
            সরকারি FFWC সূত্র
          </h2>
          <div className="grid-3">
            {FFWC_LINKS.map((link) => {
              const Icon = link.icon;
              return (
                <article key={link.href} className="card stack-sm">
                  <div className="row-between">
                    <span className="badge badge-official">
                      <Icon aria-hidden="true" />
                      সরকারি
                    </span>
                    <span className="badge badge-muted">{link.label}</span>
                  </div>
                  <h3 className="t-h3">{link.title}</h3>
                  <p className="t-sm ink-2">{link.description}</p>
                  <ExternalLink href={link.href} className="btn btn-secondary btn-sm">
                    সূত্রে দেখুন
                  </ExternalLink>
                </article>
              );
            })}
          </div>
          <p className="t-micro muted">
            উপরের লিংকগুলো FFWC/BWDB-র সরকারি ঠিকানাগুলোতে নিয়ে যাবে; সেগুলোর বিষয়বস্তু আমাদের নিয়ন্ত্রণে নয় এবং
            লিংকগুলোরও স্বয়ংক্রিয় যাচাইকরণ এখানে হয় না।{' '}
            <ExternalLinkIcon className="icon icon-sm" aria-hidden="true" />
          </p>
        </section>

        <section className="card card-pad-lg stack" aria-labelledby="flood-cap-title">
          <div>
            <div className="row" style={{ gap: 6, marginBottom: 4 }}>
              <h2 id="flood-cap-title" className="t-h2" style={{ margin: 0 }}>
                সম্পর্কিত আবহাওয়া বার্তা (BMD CAP)
              </h2>
              <KindBadge kind="official" />
            </div>
            <p className="t-sm muted">
              এগুলো BMD-র সরকারি আবহাওয়া সতর্কতা ও বুলেটিন — <strong>নদীর পানির স্তরের তথ্য নয়</strong>। ফিডে
              সর্বশেষ ৫টি আইটেমের মধ্যে যা আছে তা এখানে দেখানো হচ্ছে।
            </p>
          </div>
          <CapFeedNotice cap={cap} includeBulletins={false} />
          {weatherBulletins.length > 0 ? (
            <div className="stack">
              {weatherBulletins.map((item) => (
                <AlertCard key={item.id} item={item} />
              ))}
            </div>
          ) : !cap.isLoading && cap.response ? (
            <p className="t-sm muted">CAP ফিডে এই মুহূর্তে দেখানোর মতো আবহাওয়া বার্তা নেই।</p>
          ) : null}
          <div className="row">
            <Link to="/alerts?type=official" className="btn btn-secondary btn-sm">
              সব সরকারি সতর্কতা
            </Link>
          </div>
        </section>

        <StatePanel
          icon={Waves}
          title="জরুরি অবস্থায়"
          actions={
            <>
              <a className="btn btn-primary btn-sm" href="tel:999">
                ৯৯৯-এ কল করুন
              </a>
              <a className="btn btn-secondary btn-sm" href="tel:1090">
                ১০৯০ দুর্যোগ তথ্য
              </a>
            </>
          }
        >
          <p>
            বন্যা বা জরুরি অবস্থায় সরকারি নির্দেশনা অনুসরণ করুন, নিরাপদ স্থানে আশ্রয় নিন এবং স্থানীয় প্রশাসনের সঙ্গে
            যোগাযোগ রাখুন। বাংলাদেশ ওয়াচার কোনো উদ্ধার বা সতর্কতা কর্তৃপক্ষ নয়।
          </p>
        </StatePanel>
      </div>
    </div>
  );
}
