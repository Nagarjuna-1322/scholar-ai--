import rawData from './scholarAiData.json';
import {
  ExpiredScholarshipRecord,
  FaqItem,
  OfficialPortal,
  Scholarship,
} from '../types/scholarship';

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

const todayIso = getTodayIso();

const NORMALIZED_CATALOG: Scholarship[] = (rawData as Scholarship[]).map((item) => {
  const isPastDeadline = item.deadline < todayIso;
  const closed = isPastDeadline || item.application_status === 'Closed';
  return {
    ...item,
    isExpired: closed,
    application_status: closed ? 'Closed' : item.application_status || 'Open',
    required_documents: item.required_documents ?? [],
    application_steps: item.application_steps ?? [],
    eligible_states: item.eligible_states ?? ['All India'],
    eligible_categories: item.eligible_categories ?? ['General', 'OBC', 'SC', 'ST', 'EWS'],
    min_marks_percent: item.min_marks_percent ?? item.eligibility?.minMarks ?? 50,
  };
});

export const INITIAL_EXPIRED_SCHOLARSHIPS: ExpiredScholarshipRecord[] = NORMALIZED_CATALOG.filter(
  (item) => item.isExpired
).map((item) => ({
  id: item.id,
  title: item.title,
  provider: item.provider,
  deadline: item.deadline,
  category: item.category,
  reason: `Removed automatically: deadline (${item.deadline}) passed prior to ${todayIso}.`,
}));

export const SCHOLARSHIPS: Scholarship[] = NORMALIZED_CATALOG.filter(
  (item) => !item.isExpired
).sort((a, b) => a.deadline.localeCompare(b.deadline));

export interface DiscoverTile {
  id: string;
  title: string;
  subtitle: string;
  iconName:
    | 'landmark'
    | 'map-pin'
    | 'cpu'
    | 'building'
    | 'sparkles'
    | 'microscope'
    | 'graduation-cap'
    | 'shield';
  filterPatch: {
    category?: 'All' | 'Government' | 'Private';
    providerTypes?: string[];
    courses?: string[];
    womenOnly?: boolean;
  };
}

export const DISCOVER_TILES: DiscoverTile[] = [
  {
    id: 'central-govt',
    title: 'Central Govt & NSP',
    subtitle: 'Ministry of Education, CAPF PMSS, and national merit portals',
    iconName: 'landmark',
    filterPatch: { providerTypes: ['Central Government'] },
  },
  {
    id: 'state-portals',
    title: 'State Scholarships',
    subtitle: 'Telangana ePASS, MahaDBT Maharashtra, and Karnataka SSP',
    iconName: 'map-pin',
    filterPatch: { providerTypes: ['State Government'] },
  },
  {
    id: 'aicte-technical',
    title: 'AICTE & Technical',
    subtitle: 'Pragati for girls in engineering & Saksham specially-abled grants',
    iconName: 'cpu',
    filterPatch: { providerTypes: ['AICTE / Statutory'] },
  },
  {
    id: 'corporate-csr',
    title: 'Corporate CSR',
    subtitle: 'Tata Capital, HDFC Parivartan, SBI Asha, Google, Amazon & Siemens',
    iconName: 'building',
    filterPatch: { providerTypes: ['PSU / Corporate CSR'] },
  },
  {
    id: 'women-stem',
    title: 'Women in STEM & Ed',
    subtitle: 'Dedicated scholarships for female engineering and degree students',
    iconName: 'sparkles',
    filterPatch: { womenOnly: true },
  },
  {
    id: 'science-research',
    title: 'UGC & Research',
    subtitle: 'DST INSPIRE SHE mentorship & UGC Ishan Uday North-East grants',
    iconName: 'microscope',
    filterPatch: { providerTypes: ['UGC / Research'] },
  },
  {
    id: 'engineering-tech',
    title: 'Engineering & CS',
    subtitle: 'B.Tech, B.E., diploma, and computer science merit awards',
    iconName: 'graduation-cap',
    filterPatch: { courses: ['Engineering'] },
  },
  {
    id: 'private-foundations',
    title: 'Private Foundations',
    subtitle: 'Kotak Kanya, Sitaram Jindal, Infosys STEM Stars, and Reliance',
    iconName: 'shield',
    filterPatch: { providerTypes: ['Private Foundation'] },
  },
];

export const INDIAN_STATES = [
  'All India',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'West Bengal',
];

export const COURSE_OPTIONS = [
  'Engineering',
  'Bachelors',
  'Masters',
  'Computer Science',
  'Medical',
  'Science',
  'Diploma',
  'Commerce',
  'Arts',
  'MBA',
  'Pharmacy',
  'Law',
  'Nursing',
  'Architecture',
  'PhD',
];

export const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate 1st Year',
  'Postgraduate 2nd Year',
];

export const OFFICIAL_PORTALS: OfficialPortal[] = [
  {
    name: 'National Scholarship Portal (NSP)',
    org: 'Ministry of Electronics and Information Technology (MeitY)',
    url: 'https://scholarships.gov.in/',
    description:
      'Official national portal hosting Central Sector Schemes, Minority Affairs, AICTE Pragati/Saksham, and UGC Ishan Uday scholarships.',
    tag: 'Central Portal',
    type: 'Government',
  },
  {
    name: 'AICTE Student Development Schemes',
    org: 'All India Council for Technical Education',
    url: 'https://www.aicte-india.org/schemes/students-development-schemes',
    description:
      'Official guidelines and circulars for Pragati (Girls in Technical), Saksham (Specially Abled), and Swanath schemes.',
    tag: 'Technical & Engg',
    type: 'Government',
  },
  {
    name: 'Telangana ePASS Portal',
    org: 'Government of Telangana',
    url: 'https://telanganaepass.cgg.gov.in/',
    description:
      'Post-Matric Reimbursement of Tuition Fee (RTF) and Maintenance Fee (MTF) for SC, ST, BC, EBC, and Minority students in Telangana.',
    tag: 'State Portal',
    type: 'Government',
  },
  {
    name: 'DST INSPIRE Portal',
    org: 'Department of Science & Technology, Govt of India',
    url: 'https://online-inspire.gov.in/',
    description:
      'Fellowships and SHE (Scholarship for Higher Education) for top 1% science and research undergraduates nationwide.',
    tag: 'Science & Research',
    type: 'Government',
  },
  {
    name: 'MahaDBT Scholarship Portal',
    org: 'Government of Maharashtra',
    url: 'https://mahadbt.maharashtra.gov.in/',
    description:
      'Unified direct benefit transfer portal for post-matric, Rajarshi Shahu Maharaj, and technical education fee waivers in Maharashtra.',
    tag: 'State Portal',
    type: 'Government',
  },
  {
    name: 'Karnataka State Scholarship Portal (SSP)',
    org: 'Government of Karnataka',
    url: 'https://ssp.postmatric.karnataka.gov.in/',
    description:
      'Post-matric scholarship portal for Karnataka e-Attestation, Vidyasiri hostel stipends, and direct bank transfers.',
    tag: 'State Portal',
    type: 'Government',
  },
  {
    name: 'Reliance Foundation Scholarships',
    org: 'Reliance Foundation',
    url: 'https://www.reliancefoundation.org/scholarships',
    description:
      '5,000 undergraduate (₹2 Lakhs) and 100 postgraduate (₹6 Lakhs) merit-cum-means scholarships for Indian students.',
    tag: 'Private Foundation',
    type: 'Corporate CSR',
  },
  {
    name: 'Buddy4Study Official CSR Host',
    org: 'Buddy4Study India',
    url: 'https://www.buddy4study.com/',
    description:
      'Verified application host for Tata Capital Pankh, HDFC Bank Parivartan ECSS, Kotak Kanya, and SBI Platinum Jubilee Asha.',
    tag: 'CSR Application Host',
    type: 'Corporate CSR',
  },
  {
    name: 'Google Build Your Future',
    org: 'Google / Alphabet',
    url: 'https://buildyourfuture.withgoogle.com/scholarships',
    description:
      'Generation Google Scholarship (APAC / India) supporting computer science and technical leadership students.',
    tag: 'Tech Foundation',
    type: 'Corporate CSR',
  },
  {
    name: 'Amazon Future Engineer India',
    org: 'Amazon India (with FFE)',
    url: 'https://www.amazonfutureengineer.in/scholarship',
    description:
      'Four-year ₹50,000/yr grants, laptops, and Amazon mentorship for female computer science and engineering students.',
    tag: 'Women in Tech',
    type: 'Corporate CSR',
  },
  {
    name: 'Siemens India Scholarship Program',
    org: 'Siemens Limited India',
    url: 'https://www.siemens.com/in/en/company/sustainability/corporate-citizenship/siemens-scholarship-program.html',
    description:
      'Full tuition reimbursement, living allowances, and internships for first-year government engineering college students.',
    tag: 'Engineering CSR',
    type: 'Corporate CSR',
  },
  {
    name: 'ONGC Scholar Portal',
    org: 'ONGC Foundation',
    url: 'https://ongcscholar.org/',
    description:
      'Dedicated ₹48,000/yr scholarship portal for first-year Engineering, MBBS, MBA, and Geology/Geophysics students.',
    tag: 'Public Sector CSR',
    type: 'Corporate CSR',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Do verified NSP, AICTE, State, or Corporate CSR portals ever charge an application fee?',
    answer:
      'Never. Under ScholarAI’s Zero-Fee Guarantee, every official government portal (scholarships.gov.in, telanganaepass.cgg.gov.in, mahadbt.maharashtra.gov.in, ssp.postmatric.karnataka.gov.in) and legitimate corporate CSR foundation accepts student applications completely free of charge. Never pay registration fees or share bank OTPs.',
  },
  {
    id: 'faq-2',
    question: 'Can I combine a Government scholarship (NSP / State) with a Corporate CSR scholarship?',
    answer:
      'In general, students can hold at most ONE Central or State Government scholarship per academic year (for example, you cannot claim both NSP Central Sector and Telangana ePASS concurrently). However, several Corporate CSR programs (like Generation Google or specific private grants) can be combined—always review the Combinability Rules section on each scholarship dossier.',
  },
  {
    id: 'faq-3',
    question: 'How does ScholarAI calculate Eligible, Possibly Eligible, and Not Eligible?',
    answer:
      'Our deterministic eligibility engine evaluates your exact course stream, previous marks (%), annual family income ceiling (₹), state domicile, social category, gender requirement, academic year, and special conditions (such as UDID ≥40% for AICTE Saksham). Every match clearly lists which criteria you meet and which need attention.',
  },
  {
    id: 'faq-4',
    question: 'Why are some scholarships marked as Closed / Archived instead of removed?',
    answer:
      'We never fabricate fake future deadlines. When a verified 2026–27 deadline passes (such as Reliance Foundation or Infosys STEM Stars), the scheme is transparently archived as Closed until the foundation publishes its next official cycle.',
  },
  {
    id: 'faq-5',
    question: 'What documents should Indian students keep ready before deadlines open?',
    answer:
      'Keep clean PDF scans of your Aadhaar card (linked to your bank account for NPCI DBT seeding), latest Tehsildar/MeeSeva Annual Family Income Certificate, previous Class 12 or semester mark sheets, Institute Bonafide Certificate, Caste/EWS certificate (if applicable), and college fee receipt.',
  },
  {
    id: 'faq-6',
    question: 'How does the Annual Fee Coverage Planner work?',
    answer:
      'Enter your yearly tuition, hostel/mess, books/laptop, and transport costs in INR (₹) inside the Tracker & Planner screen. Select eligible scholarships to separate Confirmed Awarded aid from Estimated Planned aid and immediately see your remaining out-of-pocket cost.',
  },
];
