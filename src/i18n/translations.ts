import { Language, RoleId } from '../types/portal';

export const ROLE_LABELS: Record<RoleId, { en: string; hi: string; shortEn: string }> = {
  student: { en: 'Student', hi: 'विद्यार्थी', shortEn: 'Student' },
  college_admin: { en: 'College Administrator', hi: 'महाविद्यालय प्रशासक', shortEn: 'College Admin' },
  university_admin: { en: 'University Administrator', hi: 'विश्वविद्यालय प्रशासक', shortEn: 'University Admin' },
  admission_officer: { en: 'Admission Officer', hi: 'नामांकन अधिकारी', shortEn: 'Admission Officer' },
  exam_controller: { en: 'Examination Controller', hi: 'परीक्षा नियंत्रक', shortEn: 'Exam Controller' },
  finance_officer: { en: 'Finance Officer', hi: 'वित्त अधिकारी', shortEn: 'Finance Officer' },
  registrar: { en: 'Registrar / Approver', hi: 'कुलसचिव / अनुमोदक', shortEn: 'Registrar' },
  department_admin: { en: 'Department Administrator', hi: 'विभागीय प्रशासक', shortEn: 'Dept Admin' },
  super_admin: { en: 'Super Administrator', hi: 'मुख्य प्रशासक', shortEn: 'Super Admin' },
  helpdesk_operator: { en: 'Helpdesk Operator', hi: 'हेल्पडेस्क ऑपरेटर', shortEn: 'Helpdesk' },
};

const DICT: Record<string, { en: string; hi: string }> = {
  portalName: {
    en: 'State Chancellor Portal',
    hi: 'राज्य कुलाधिपति पोर्टल',
  },
  portalSubtitle: {
    en: 'Department of Higher & Technical Education',
    hi: 'उच्च एवं तकनीकी शिक्षा विभाग',
  },
  navHome: { en: 'Home', hi: 'मुख्य पृष्ठ' },
  navInstitutions: { en: 'Universities', hi: 'विश्वविद्यालय' },
  navEligibility: { en: 'Eligibility', hi: 'पात्रता व शुल्क' },
  navNotices: { en: 'Circulars', hi: 'सूचनाएं' },
  navHelpdesk: { en: 'Helpdesk', hi: 'सहायता केंद्र' },
  navArchitecture: { en: 'Roadmap', hi: 'रोडमैप' },
  profile: { en: 'My Profile', hi: 'मेरी प्रोफ़ाइल' },
  signIn: { en: 'Sign In', hi: 'लॉगिन करें' },
  signOut: { en: 'Sign Out', hi: 'लॉगआउट' },
  installApp: { en: 'Install App', hi: 'ऐप इंस्टॉल करें' },
  heroTitle: {
    en: 'Unified Admissions, Registration & Examination Governance',
    hi: 'एकीकृत नामांकन, पंजीयन एवं परीक्षा प्रबंधन प्रणाली',
  },
  heroDesc: {
    en: 'A single digital platform connecting state universities, constituent and affiliated colleges, students, and higher-education officers with transparent merit processing and auditable workflows.',
    hi: 'राज्य विश्वविद्यालयों, अंगीभूत व संबद्ध महाविद्यालयों, विद्यार्थियों और विभागीय अधिकारियों को पारदर्शी मेरिट एवं ऑनलाइन सेवाओं से जोड़ने वाला एकीकृत मंच।',
  },
  applyNow: { en: 'Student Registration / Login', hi: 'विद्यार्थी पंजीयन / लॉगिन' },
  exploreStakeholders: { en: 'Explore Stakeholder Portals', hi: 'अधिकारी पोर्टल देखें' },
  statUniversities: { en: 'Participating Universities', hi: 'सहभागी विश्वविद्यालय' },
  statColleges: { en: 'Approved Colleges', hi: 'मान्यता प्राप्त कॉलेज' },
  statApplications: { en: 'Applications Received', hi: 'प्राप्त आवेदन' },
  statRegistrations: { en: 'Registrations Issued', hi: 'जारी पंजीयन संख्या' },
  dashboard: { en: 'Dashboard', hi: 'डैशबोर्ड' },
  myApplication: { en: 'Admission Application', hi: 'नामांकन आवेदन' },
  meritAndSeat: { en: 'Merit & Confirmation', hi: 'मेरिट एवं पुष्टि' },
  registrationSlip: { en: 'Registration Slip', hi: 'पंजीयन पर्ची' },
  examinations: { en: 'Examinations & Results', hi: 'परीक्षा एवं परिणाम' },
  payments: { en: 'Fee & Receipts', hi: 'शुल्क एवं रसीद' },
  grievances: { en: 'Helpdesk & Grievances', hi: 'शिकायत निवारण' },
  scrutinyQueue: { en: 'Scrutiny & Eligibility', hi: 'पात्रता जांच कतार' },
  meritEngine: { en: 'Merit & Seat Allocation', hi: 'मेरिट एवं सीट आवंटन' },
  registrarApprovals: { en: 'Registrar Sign-Off', hi: 'कुलसचिव अनुमोदन' },
  examController: { en: 'Exam & Revaluation Desk', hi: 'परीक्षा एवं पुनर्मूल्यांकन' },
  financeDesk: { en: 'Fee Reconciliation & Refunds', hi: 'शुल्क मिलान एवं रिफंड' },
  helpdeskDesk: { en: 'Grievance & SLA Queue', hi: 'शिकायत एवं एसएलए कतार' },
  masterGovernance: { en: 'Institutions & Rules Master', hi: 'संस्थान एवं नियम मास्टर' },
  analyticsReports: { en: 'Analytics Dashboard', hi: 'विश्लेषण डैशबोर्ड' },
  detailedReports: { en: 'Detailed Reports', hi: 'विस्तृत रिपोर्ट जनरेशन' },
  bulkOperations: { en: 'Bulk Import & Actions', hi: 'बल्क इम्पोर्ट एवं कार्य' },
  notificationsCenter: { en: 'Notifications', hi: 'सूचना केंद्र' },
  auditTrail: { en: 'Audit Trail', hi: 'ऑडिट लॉग' },
  noticesBoard: { en: 'Circulars & Notices', hi: 'परिपत्र एवं सूचनाएं' },
  resetDemoData: { en: 'Reset Demo Data', hi: 'डेमो डेटा रीसेट करें' },
  switchRole: { en: 'Switch Stakeholder', hi: 'भूमिका बदलें' },
};

export function t(key: string, lang: Language): string {
  const entry = DICT[key];
  if (!entry) return key;
  return entry[lang] ?? entry.en;
}
