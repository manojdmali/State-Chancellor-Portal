import { ODISHA_UNIVERSITIES } from '../data/odishaUniversities';

export type PersonaId = 'new' | 'enrolled' | 'graduating' | 'alumni';

export type ScreenId =
  | 'home'
  | 'id'
  | 'apply'
  | 'universities'
  | 'colleges'
  | 'cutoffs'
  | 'tracker'
  | 'exams'
  | 'results'
  | 'fees'
  | 'vault'
  | 'scholarship'
  | 'grievance'
  | 'inbox'
  | 'certificates'
  | 'convocation'
  | 'profile'
  | 'services'
  | 'course'
  | 'help';

export type TabId = 'home' | 'services' | 'id' | 'inbox' | 'profile';

export const TAB_SCREEN: Record<TabId, ScreenId> = {
  home: 'home',
  services: 'services',
  id: 'id',
  inbox: 'inbox',
  profile: 'profile',
};

export function tabForScreen(screen: ScreenId): TabId {
  if (screen === 'home') return 'home';
  if (screen === 'id') return 'id';
  if (screen === 'inbox') return 'inbox';
  if (screen === 'profile') return 'profile';
  if (screen === 'services') return 'services';
  return 'services';
}

export const SCREEN_GROUPS: { title: string; items: { id: ScreenId; n: string; title: string }[] }[] = [
  {
    title: 'Identity and discovery',
    items: [
      { id: 'home', n: '01', title: 'Home Dashboard' },
      { id: 'id', n: '02', title: 'Digital Student ID' },
      { id: 'apply', n: '03', title: 'Admission Application' },
      { id: 'universities', n: '04', title: 'University Listing' },
      { id: 'colleges', n: '05', title: 'College Directory' },
      { id: 'cutoffs', n: '06', title: 'Cutoff Analytics' },
    ],
  },
  {
    title: 'Admission and academics',
    items: [
      { id: 'tracker', n: '07', title: 'Admission Tracker' },
      { id: 'exams', n: '08', title: 'Examination Hub' },
      { id: 'results', n: '09', title: 'Results Analytics' },
      { id: 'course', n: '19', title: 'Course Details' },
    ],
  },
  {
    title: 'Finance and benefits',
    items: [
      { id: 'fees', n: '10', title: 'Fee Management' },
      { id: 'vault', n: '11', title: 'DigiLocker Vault' },
      { id: 'scholarship', n: '12', title: 'Scholarship Management' },
      { id: 'convocation', n: '16', title: 'Convocation' },
    ],
  },
  {
    title: 'Services and administration',
    items: [
      { id: 'grievance', n: '13', title: 'Grievance Portal' },
      { id: 'inbox', n: '14', title: 'Notifications' },
      { id: 'certificates', n: '15', title: 'Certificate Services' },
      { id: 'profile', n: '17', title: 'Profile & Settings' },
      { id: 'services', n: '18', title: 'Student Services' },
      { id: 'help', n: '20', title: 'Help & Support' },
    ],
  },
];

export const PERSONAS: {
  id: PersonaId;
  label: string;
  audience: string;
  focus: string;
  name: string;
  programme: string;
  college: string;
  semester: string;
  prn: string;
  status: string;
  progress: number;
  progressLabel: string;
}[] = [
  {
    id: 'new',
    label: 'New student',
    audience: 'Discovery, admission, application, enrolment',
    focus: 'Find a programme and file the common application.',
    name: 'Ananya Verma',
    programme: 'Applicant · Session 2026–27',
    college: 'Preference not confirmed',
    semester: 'Application open',
    prn: 'APP-2026-00101',
    status: 'Applicant',
    progress: 25,
    progressLabel: '1 of 4 steps drafted',
  },
  {
    id: 'enrolled',
    label: 'Existing student',
    audience: 'Academics, examinations, fees, certificates',
    focus: 'Continue the semester, settle fees, and download hall tickets.',
    name: 'Ananya Verma',
    programme: 'B.Sc. Computer Science (Hons)',
    college: 'Government Science & Arts Constituent College',
    semester: 'Semester II',
    prn: 'REG-SCU-2026-000101',
    status: 'Enrolled',
    progress: 63,
    progressLabel: '5 of 8 semesters',
  },
  {
    id: 'graduating',
    label: 'Graduating',
    audience: 'Convocation and degree verification',
    focus: 'Clear convocation checks and request the degree.',
    name: 'Ananya Verma',
    programme: 'B.Sc. Computer Science (Hons)',
    college: 'Government Science & Arts Constituent College',
    semester: 'Semester VI · Final',
    prn: 'REG-SCU-2026-000101',
    status: 'Graduating',
    progress: 100,
    progressLabel: 'Eligible for Convocation 2027',
  },
  {
    id: 'alumni',
    label: 'Alumni',
    audience: 'Alumni registration and credential verification',
    focus: 'Confirm the alumni record and verify issued credentials.',
    name: 'Ananya Verma',
    programme: 'B.Sc. Computer Science (Hons) · 2026',
    college: 'Utkal University',
    semester: 'Alumni',
    prn: 'ALM-SCU-2026-000101',
    status: 'Alumni',
    progress: 100,
    progressLabel: 'Degree recorded on APAAR',
  },
];

export const UNIVERSITIES = ODISHA_UNIVERSITIES.map((row, index) => ({
  id: `UNI-${String(index + 1).padStart(3, '0')}`,
  name: row.name,
  colleges: row.listedCollegeCount ?? 0,
  detail: row.listedCollegeCount ? `${row.listedCollegeCount} colleges` : row.presenceLabel === 'ODL' ? 'Distance mode' : 'Campus',
  city: `${row.city} · ${row.district} district`,
}));

export type CollegeType = 'Government' | 'Private' | 'Autonomous';

export const COLLEGES: {
  id: string;
  name: string;
  short: string;
  universityId: string;
  university: string;
  type: CollegeType;
  naac: string;
  seats: number;
  cutoff: number;
  programme: string;
  years: string;
  eligibility: string;
}[] = [
  {
    id: 'COL-001',
    name: 'Government Science & Arts Constituent College',
    short: 'GSAC',
    universityId: 'UNI-001',
    university: 'Utkal University',
    type: 'Government',
    naac: 'A++',
    seats: 180,
    cutoff: 84.5,
    programme: 'B.Sc. Computer Science (Hons)',
    years: '3 years',
    eligibility: '12th PCM, 60% and above',
  },
  {
    id: 'COL-002',
    name: "State Women's Degree College",
    short: 'SWDC',
    universityId: 'UNI-001',
    university: 'Utkal University',
    type: 'Government',
    naac: 'A+',
    seats: 120,
    cutoff: 79.2,
    programme: 'B.A. Economics (Hons)',
    years: '3 years',
    eligibility: '12th in any stream, 55% and above',
  },
  {
    id: 'COL-003',
    name: 'National Commerce & Management College',
    short: 'NCMC',
    universityId: 'UNI-001',
    university: 'Utkal University',
    type: 'Private',
    naac: 'A',
    seats: 160,
    cutoff: 76.4,
    programme: 'B.Com. Accounting & Finance',
    years: '3 years',
    eligibility: '12th Commerce, 50% and above',
  },
  {
    id: 'COL-004',
    name: 'Institute of Engineering & Applied Sciences',
    short: 'IEAS',
    universityId: 'UNI-002',
    university: 'Sambalpur University',
    type: 'Government',
    naac: 'A+',
    seats: 120,
    cutoff: 91,
    programme: 'B.Tech. Civil Engineering',
    years: '4 years',
    eligibility: '12th PCM, 75% and above',
  },
  {
    id: 'COL-005',
    name: 'Regional Polytechnic & Science College',
    short: 'RPSC',
    universityId: 'UNI-002',
    university: 'Sambalpur University',
    type: 'Private',
    naac: 'A',
    seats: 90,
    cutoff: 88,
    programme: 'B.Tech. Civil Engineering',
    years: '4 years',
    eligibility: '12th PCM, 70% and above',
  },
  {
    id: 'COL-006',
    name: 'Eastern Valley Postgraduate College',
    short: 'EVPC',
    universityId: 'UNI-003',
    university: 'Berhampur University',
    type: 'Autonomous',
    naac: 'A+',
    seats: 40,
    cutoff: 82.5,
    programme: 'M.Sc. Physics',
    years: '2 years',
    eligibility: 'B.Sc. Physics, 55% and above',
  },
];

export const SUBJECTS = [
  { name: 'Data Structures', score: 89 },
  { name: 'Database Systems', score: 92 },
  { name: 'Computer Networks', score: 84 },
  { name: 'Discrete Mathematics', score: 88 },
];

export const NOTICES = [
  { id: 'n1', tag: 'Academic', title: 'Winter result published', when: 'Today', body: 'Semester I marks and SGPA are available in Results.' },
  { id: 'n2', tag: 'Academic', title: 'Exam form is open', when: 'Yesterday', body: 'Semester II examination form closes on 18 Dec 2026.' },
  { id: 'n3', tag: 'Fees', title: 'Promotion fee pending', when: '2 days ago', body: 'INR 4,200 tuition and development fee is awaiting confirmation.' },
  { id: 'n4', tag: 'Scholarship', title: 'Merit scholarship updated', when: '3 days ago', body: 'State post-matric instalment 2 is pending release.' },
];

export const CERTIFICATES = [
  'Bonafide Certificate',
  'Migration Certificate',
  'Degree Certificate',
  'Transcript',
  'Character Certificate',
];

export const DOCUMENTS = {
  Academic: ['Semester I Marksheet', 'Fee Receipt', 'Bonafide Certificate'],
  Identity: ['APAAR ID Card', '10th Marksheet', '12th Marksheet'],
  Others: ['Admission Allotment', 'ABC Credit Record'],
};

export const SERVICES: { id: ScreenId; title: string; detail: string; personas: PersonaId[] }[] = [
  { id: 'apply', title: 'Admission', detail: 'Common application', personas: ['new'] },
  { id: 'universities', title: 'Universities', detail: 'State directory', personas: ['new'] },
  { id: 'colleges', title: 'Colleges', detail: 'Seats and NAAC', personas: ['new'] },
  { id: 'cutoffs', title: 'Cutoffs', detail: 'Compare programmes', personas: ['new'] },
  { id: 'tracker', title: 'Tracker', detail: 'Application status', personas: ['new', 'enrolled'] },
  { id: 'course', title: 'My course', detail: 'Syllabus and seats', personas: ['enrolled', 'graduating'] },
  { id: 'exams', title: 'Examinations', detail: 'Forms and hall tickets', personas: ['enrolled', 'graduating'] },
  { id: 'results', title: 'Results', detail: 'SGPA and subjects', personas: ['enrolled', 'graduating', 'alumni'] },
  { id: 'fees', title: 'Fees', detail: 'Ledger and payment', personas: ['new', 'enrolled', 'graduating'] },
  { id: 'vault', title: 'DigiLocker', detail: 'Issued documents', personas: ['enrolled', 'graduating', 'alumni'] },
  { id: 'scholarship', title: 'Scholarship', detail: 'Releases', personas: ['enrolled', 'new'] },
  { id: 'certificates', title: 'Certificates', detail: 'Request a document', personas: ['enrolled', 'graduating', 'alumni'] },
  { id: 'convocation', title: 'Convocation', detail: 'Degree ceremony', personas: ['graduating', 'alumni'] },
  { id: 'grievance', title: 'Grievance', detail: 'Raise a ticket', personas: ['new', 'enrolled', 'graduating', 'alumni'] },
  { id: 'help', title: 'Help', detail: 'Desk and FAQs', personas: ['new', 'enrolled', 'graduating', 'alumni'] },
];

export function feePlan(persona: PersonaId) {
  if (persona === 'new') {
    return { total: 1500, paid: 0, pending: 1500, purpose: 'Application fee', history: [] as { id: string; label: string; amount: number; when: string }[] };
  }
  if (persona === 'graduating') {
    return {
      total: 20000,
      paid: 20000,
      pending: 0,
      purpose: 'Convocation fee',
      history: [{ id: 'CNV-2027', label: 'Convocation fee', amount: 2000, when: '02 Dec 2026' }],
    };
  }
  if (persona === 'alumni') {
    return {
      total: 500,
      paid: 500,
      pending: 0,
      purpose: 'Alumni registration',
      history: [{ id: 'ALM-500', label: 'Alumni registration', amount: 500, when: '20 Jun 2026' }],
    };
  }
  return {
    total: 10850,
    paid: 6650,
    pending: 4200,
    purpose: 'Promotion fee',
    history: [
      { id: 'PAY-APP', label: 'Application fee', amount: 1500, when: '12 Jun 2026' },
      { id: 'PAY-ADM', label: 'Admission fee', amount: 5150, when: '18 Jul 2026' },
    ],
  };
}
