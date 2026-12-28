export interface SourceDescriptor {
  id: string;
  name: string;
  nameBn: string;
  category:
    'weather' | 'air_quality' | 'earthquake' | 'flood' | 'official_alerts' | 'geography' | 'reference';
  integration: 'direct' | 'proxy' | 'link_out' | 'not_integrated';
  homepageUrl: string;
  dataUrl: string | null;
  dataKindBn: string;
  official: boolean;
  updateCadenceBn: string;
  licence: string;
  attribution: string;
  whatWeShowBn: string;
  limitationsBn: string;
  lastVerified: string;
  liveStatusKey?: 'weather' | 'air' | 'usgs' | 'cap';
}

export const LAST_VERIFIED_DATE = '২০২৬-১২-২৫';

export const SOURCE_DESCRIPTORS: SourceDescriptor[] = [
  {
    id: 'open-meteo-weather',
    name: 'Open-Meteo Weather Forecast API',
    nameBn: 'ওপেন-মেটিও আবহাওয়া পূর্বাভাস',
    category: 'weather',
    integration: 'direct',
    homepageUrl: 'https://open-meteo.com/',
    dataUrl: 'https://open-meteo.com/en/docs',
    dataKindBn: 'পূর্বাভাস ও মডেলভিত্তিক বর্তমান মান',
    official: false,
    updateCadenceBn: 'মডেলভেদে ১–৬ ঘণ্টা; বর্তমান মান ১৫ মিনিটের মডেল ধাপে',
    liveStatusKey: 'weather',
    licence: 'CC BY 4.0 ডেটা; ফ্রি API শুধু বাণিজ্যিক-নয় ব্যবহারের জন্য (১০,০০০ কল/দিন, ৫,০০০/ঘণ্টা, ৬০০/মিনিট)',
    attribution: 'Weather data by Open-Meteo.com',
    whatWeShowBn:
      'তাপমাত্রা, অনুভূত তাপমাত্রা, আর্দ্রতা, বৃষ্টি ও বৃষ্টির সম্ভাবনা, বাতাসের গতি-দিক, ৪৮ ঘণ্টার পূর্বাভাস ও ৫ দিনের সারসংক্ষেপ।',
    limitationsBn:
      '“বর্তমান” মানও মডেলভিত্তিক—স্থানীয় আবহাওয়া স্টেশনের সরাসরি পাঠ নয়। বাংলাদেশে নির্বাচিত গ্রিড পয়েন্ট আবেদনকৃত স্থান থেকে কয়েক কিলোমিটার আলাদা হতে পারে।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'open-meteo-air',
    name: 'Open-Meteo Air Quality API (CAMS global)',
    nameBn: 'ওপেন-মেটিও বায়ুর গুণমান (CAMS গ্লোবাল)',
    category: 'air_quality',
    integration: 'direct',
    homepageUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    dataUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    dataKindBn: 'মডেলভিত্তিক পূর্বাভাস',
    official: false,
    updateCadenceBn: 'CAMS গ্লোবাল প্রায় ১২ ঘণ্টায় হালনাগাদ; ৩-ঘণ্টার ধাপ',
    liveStatusKey: 'air',
    licence: 'CC BY 4.0 ডেটা; ফ্রি API শুধু বাণিজ্যিক-নয় ব্যবহারের জন্য',
    attribution: 'Air quality: Open-Meteo + CAMS global atmospheric composition forecasts (ECMWF/Copernicus)',
    whatWeShowBn: 'US AQI, PM2.5, PM10, NO₂, SO₂, O₃, CO এবং আগামী ৫ দিনের মডেল পূর্বাভাস।',
    limitationsBn:
      'বাংলাদেশে CAMS গ্লোবাল মডেলের গ্রিড প্রায় ৪৫ কিমি (০.৪°) — এটি স্থানীয় মনিটরিং স্টেশনের পাঠ নয়। AQI শ্রেণি US EPA ব্রেকপয়েন্ট থেকে গণনা করা।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'usgs',
    name: 'USGS Earthquake Hazards Program',
    nameBn: 'ইউএসজিএস ভূমিকম্প তথ্য',
    category: 'earthquake',
    integration: 'direct',
    homepageUrl: 'https://earthquake.usgs.gov/',
    dataUrl: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php',
    dataKindBn: 'জানানো ঘটনা (রিপোর্টেড)',
    official: false,
    updateCadenceBn: 'সারসংক্ষেপ ফিড প্রতি মিনিটে হালনাগাদ (USGS নথি)',
    liveStatusKey: 'usgs',
    licence: 'USGS-প্রণীত তথ্য যুক্তরাষ্ট্রের পাবলিক ডোমেইন',
    attribution: 'USGS Earthquake Hazards Program',
    whatWeShowBn:
      'বৈশ্বিক M2.5+ সাপ্তাহিক ফিড এবং বাংলাদেশ অঞ্চলের (২০.৫–২৬.৭° উ, ৮৮–৯২.৭° পূ) ৯০ দিনের M2.5+ তালিকা; নির্বাচিত জেলা থেকে দূরত্ব।',
    limitationsBn:
      'M2.5+ সীমা ও নেটওয়ার্ক কভারেজের কারণে ছোট স্থানীয় কম্পন ফিডে নাও থাকতে পারে। অনুপস্থিতি “কোনো ভূমিকম্প হয়নি” বোঝায় না; এটি সরকারি সতর্কতা নয়।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'bmd-cap',
    name: 'Bangladesh Meteorological Department — CAP Alerts',
    nameBn: 'বাংলাদেশ আবহাওয়া অধিদপ্তর — CAP সতর্কতা',
    category: 'official_alerts',
    integration: 'proxy',
    homepageUrl: 'https://cap.bmd.gov.bd/bmd-cap-alerts/',
    dataUrl: 'https://cap.bmd.gov.bd/api/cap/rss.xml',
    dataKindBn: 'সরকারি সতর্কতা (CAP 1.2)',
    official: true,
    updateCadenceBn: 'ঘটনাভিত্তিক; RSS সর্বশেষ ৫টি আইটেম দেখায়',
    liveStatusKey: 'cap',
    licence: 'RSS-এ copyright: public domain; আনুষ্ঠানিক API শর্তপত্র পাওয়া যায়নি',
    attribution: 'Bangladesh Meteorological Department (BMD) — CAP Alerts',
    whatWeShowBn:
      'বাংলা ও ইংরেজি info ব্লকসহ সরকারি সতর্কতা, মেয়াদ, তীব্রতা, এলাকা ও সক্রিয় সতর্কতার পলিগন; সর্বশেষ ৫টির বাইরে কী আছে অ্যাপ জানতে পারে না।',
    limitationsBn:
      'ফিডে সর্বশেষ ৫টি আইটেম থাকে; শূন্য সক্রিয় মানে পুরো দেশে সতর্কতা নেই নয়। ফিড পুরোনো/অফলাইন হলে সক্রিয় সতর্কতা “যাচাই করা যায়নি” হিসেবে দেখানো হয় এবং মানচিত্রে কোনো পলিগন আঁকা হয় না। CORS নেই বলে একই-অরিজিন প্রক্সি ব্যবহৃত হয়; প্রক্রিয়াটি রেফারেন্স-অসম্পূর্ণ Update কখনো নিশ্চিত সক্রিয় হিসেবে গণনা করে না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'ocha-cod-ab',
    name: 'OCHA COD-AB Bangladesh (HDX)',
    nameBn: 'ওসিএইচএ কোড-এবি বাংলাদেশ (স্থান_dataset)',
    category: 'geography',
    integration: 'not_integrated',
    homepageUrl: 'https://data.humdata.org/dataset/cod-ab-bgd',
    dataUrl: 'https://data.humdata.org/dataset/cod-ab-bgd',
    dataKindBn: 'প্রশাসনিক রেফারেন্স ভূগোল',
    official: false,
    updateCadenceBn: 'মাঝে মাঝে; সংস্করণ ২০২৫ পর্যালোচিত',
    licence: 'CC BY-IGO (OCHA ROAP / BBS)',
    attribution:
      'Administrative boundaries: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB v01 (2025), CC BY-IGO',
    whatWeShowBn:
      '৮ বিভাগ, ৬৪ জেলা ও ৫০৭ উপজেলা/সিটি কর্পোরেশন—ক্যানোনিকাল P-code, পিতা-মাতা সম্পর্ক ও যাচাইকৃত প্রতিনিধি পয়েন্ট (৪৯৬ মূলধন + ৮৩ ফলব্যাক) দিয়ে।',
    limitationsBn:
      'সীমানা ওয়েবের জন্য সরলীকৃত; ৮৩ ইউনিটে একক মূলধন বিন্দু নেই/দ্বৈত আছে বলে GEOS point-on-surface ফলব্যাক ব্যবহৃত। প্রশাসনিক-৩ এর বাংলা নাম এখনো যাচাইকৃত নয়; ইংরেজি নামই দেখানো হয়।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'ffwc',
    name: 'Flood Forecasting & Warning Centre (BWDB)',
    nameBn: 'বন্যা পূর্বাভাস ও সতর্কীকরণ কেন্দ্র (BWDB)',
    category: 'flood',
    integration: 'link_out',
    homepageUrl: 'https://ffwc.gov.bd/app',
    dataUrl: 'http://old.ffwc.gov.bd/',
    dataKindBn: 'সরকারি নদীর তথ্য — সংযুক্ত নয়',
    official: true,
    updateCadenceBn: 'অজানা/প্রকাশিত নয়',
    licence: 'কোনো উন্মুক্ত API লাইসেন্স বা শর্তপত্র পাওয়া যায়নি',
    attribution: 'Flood Forecasting & Warning Centre, Bangladesh Water Development Board',
    whatWeShowBn: 'শুধু ব্যাখ্যা ও সরকারি লিংক—FFWC ওয়েব অ্যাপ, পুরাতন পোর্টাল ও বুলেটিন PDF।',
    limitationsBn:
      'FFWC-এর অ্যাপ API বিনা অনুমতিতে 403 দেয়; আমরা অভ্যন্তরীণ হেডার ব্যবহার করি না বা নদীর পানির স্তর অনুমান করি না। GloFAS মডেল ডিসচার্জ যাচাইয়ে ব্যর্থ হওয়ায় প্রদর্শিত হয় না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'bmd-usf',
    name: 'BMD / RIMES upazila instant-alert service',
    nameBn: 'বিএমডি / রাইমস উপজেলা ইনস্ট্যান্ট-অ্যালার্ট সেবা',
    category: 'weather',
    integration: 'not_integrated',
    homepageUrl: 'https://usf.bmd.gov.bd/',
    dataUrl: 'https://usf.bmd.gov.bd/',
    dataKindBn: 'অফিসিয়াল পূর্বাভাস স্তর (স্থগিত)',
    official: true,
    updateCadenceBn: 'অপ্রকাশিত',
    licence: 'কোনো প্রকাশিত শর্ত, লাইসেন্স বা রেট-লিমিট পাওয়া যায়নি',
    attribution: 'Bangladesh Meteorological Department / RIMES',
    whatWeShowBn: 'বর্তমানে কিছুই না—শুধু তথ্যসূত্র পেজে তালিকাভুক্ত।',
    limitationsBn:
      'প্রযুক্তিগতভাবে পৌঁছানো যায়, কিন্তু অনুমতিহীন ও অনথিভুক্ত এন্ডপয়েন্ট; অনুমতি ছাড়া উৎপাদনে ব্যবহার করা হয় না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'bmd-main',
    name: 'Bangladesh Meteorological Department',
    nameBn: 'বাংলাদেশ আবহাওয়া অধিদপ্তর',
    category: 'official_alerts',
    integration: 'link_out',
    homepageUrl: 'https://www.bmd.gov.bd/',
    dataUrl: 'https://cap.bmd.gov.bd/bmd-cap-alerts/',
    dataKindBn: 'সরকারি পোর্টাল — লিংক-আউট',
    official: true,
    updateCadenceBn: 'সাইটভেদে ভিন্ন',
    licence: 'সরকারি কনটেন্ট; স্বয়ংক্রিয় পুনঃব্যবহারের লাইসেন্স পাওয়া যায়নি',
    attribution: 'Bangladesh Meteorological Department',
    whatWeShowBn: 'প্রধান পোর্টাল, ঘূর্ণিঝড় পেজ ও CAP পূর্ণ তালিকার লিংক।',
    limitationsBn: 'কোনো নথিভুক্ত সর্বজনীন BMD API এই অ্যাপে সরাসরি যুক্ত নয় (CAP ব্যতীত)।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'ddm-aware',
    name: 'DDM AWARE & PROVATi3',
    nameBn: 'ডিডিএম এওয়্যার ও প্রবর্তি-৩',
    category: 'official_alerts',
    integration: 'link_out',
    homepageUrl: 'https://aware.ddm.gov.bd/home',
    dataUrl: 'https://provati.ddm.gov.bd/wehave.php',
    dataKindBn: 'সরকারি পোর্টাল — লিংক-আউট',
    official: true,
    updateCadenceBn: 'পোর্টাল অনুযায়ী',
    licence: 'স্বয়ংক্রিয় পুনঃব্যবহারের উন্মুক্ত লাইসেন্স পাওয়া যায়নি',
    attribution: 'Department of Disaster Management (DDM)',
    whatWeShowBn: 'AWARE, জরুরি হেল্পলাইন ৯৯৯/১০৯০ ও সরকারি নির্দেশনার লিংক।',
    limitationsBn: 'নথিভুক্ত সর্বজনীন API পাওয়া যায়নি; ঘোষণা/ঘটনা স্ক্র্যাপ করা হয় না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'doe',
    name: 'Department of Environment (Bangladesh)',
    nameBn: 'পরিবেশ অধিদপ্তর, বাংলাদেশ',
    category: 'air_quality',
    integration: 'link_out',
    homepageUrl: 'https://doe.gov.bd/',
    dataUrl: 'https://doe.gov.bd/',
    dataKindBn: 'সরকারি প্রতিবেদন — লিংক-আউট',
    official: true,
    updateCadenceBn: 'দৈনিক AQI প্রতিবেদন প্রকাশিত হয় (উৎস পেজ দেখুন)',
    licence: 'সরকারি কনটেন্ট; API শর্তপত্র পাওয়া যায়নি',
    attribution: 'Department of Environment, Bangladesh',
    whatWeShowBn: 'দৈনিক সরকারি AQI প্রতিবেদনের লিংক।',
    limitationsBn: 'এই অ্যাপে স্বয়ংক্রিয়ভাবে যুক্ত করার মতো নথিভুক্ত AQI API পাওয়া যায়নি।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'geoboundaries',
    name: 'geoBoundaries BGD (reference only)',
    nameBn: 'জিওবাউন্ডারিজ বিজিডি (শুধু রেফারেন্স)',
    category: 'reference',
    integration: 'not_integrated',
    homepageUrl: 'https://www.geoboundaries.org/',
    dataUrl: 'https://www.geoboundaries.org/',
    dataKindBn: 'তুলনামূলক রেফারেন্স',
    official: false,
    updateCadenceBn: 'মাঝে মাঝে',
    licence: 'ADM1 CC0; ADM2/ADM3 CC BY 3.0 IGO',
    attribution: 'geoBoundaries / BBS / OCHA ROAP',
    whatWeShowBn: 'কিছুই বান্ডেল করা হয়নি—শুধু তুলনার জন্য উল্লেখ।',
    limitationsBn: '৫৪৪ ADM3 বনাম COD-AB ৫০৭, P-code/পিতা-মাতা নেই; তাই ভূগোল বা আইডি মেশানো হয় না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'aqibd',
    name: 'aqi.bd (Smart Air Bangladesh / AirGradient)',
    nameBn: 'একিউআই.বিডি (স্মার্ট এয়ার বাংলাদেশ)',
    category: 'air_quality',
    integration: 'link_out',
    homepageUrl: 'https://aqi.bd/',
    dataUrl: 'https://aqi.bd/',
    dataKindBn: 'স্থানীয় লো-কস্ট সেন্সর — রেফারেন্স',
    official: false,
    updateCadenceBn: 'সেন্সর-নির্ভর',
    licence: 'উন্মুক্ত পুনঃব্যবহার লাইসেন্স পাওয়া যায়নি',
    attribution: 'Smart Air Bangladesh / AirGradient',
    whatWeShowBn: 'শুধু রেফারেন্স লিংক—ঢাকা, গাজীপুর ও খুলনার সীমিত লো-কস্ট সেন্সর।',
    limitationsBn: 'রেগুলেটরি-গ্রেড নয়, সীমিত কভারেজ, ডকুমেন্টেড API নেই; তথ্য কপি করা হয় না।',
    lastVerified: LAST_VERIFIED_DATE,
  },
  {
    id: 'open-meteo-flood',
    name: 'Open-Meteo Global Flood API (GloFAS v4) — rejected',
    nameBn: 'ওপেন-মেটিও গ্লোবাল ফ্লাড API (গ্লোফাস v4) — বাতিল',
    category: 'reference',
    integration: 'not_integrated',
    homepageUrl: 'https://open-meteo.com/en/docs/flood-api',
    dataUrl: 'https://open-meteo.com/en/docs/flood-api',
    dataKindBn: 'মডেলভিত্তিক নদীর প্রবাহ (m³/s) — ব্যবহার হয় না',
    official: false,
    updateCadenceBn: 'দৈনিক মডেল',
    licence: 'Open-Meteo CC BY 4.0; GloFAS/Copernicus; ফ্রি API বাণিজ্যিক-নয়',
    attribution: 'Open-Meteo / GloFAS Copernicus (not displayed)',
    whatWeShowBn: 'কিছুই না; শুধু মূল্যায়নের ফলাফল প্রকাশ করা হয়েছে।',
    limitationsBn:
      'COD-AB প্রতিনিধি পয়েন্টে ৬/৮ ক্ষেত্রে নিকটতম গ্রিড সেল ভুল/অতি ক্ষুদ্র নদী এনেছে; ০.১° সরে ফল ৯৮.৭×–১০ লাখ× পর্যন্ত বদলেছে; পানির স্তর/বিপদসীমা নেই।',
    lastVerified: LAST_VERIFIED_DATE,
  },
];

export function getSourceDescriptor(id: string): SourceDescriptor | undefined {
  return SOURCE_DESCRIPTORS.find((descriptor) => descriptor.id === id);
}
