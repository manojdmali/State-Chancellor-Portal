import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Cpu,
  Database,
  FileText,
  Globe,
  GraduationCap,
  HelpCircle,
  Layers,
  LayoutGrid,
  List,
  Menu,
  Printer,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { ROLE_LABELS, t } from '../i18n/translations';
import { PWAInstallButton } from './PWAControls';
import { StatusText } from './StatusText';
import { ModalDialog } from './ModalDialog';
import { PaginationBar } from './PaginationBar';
import { CategorySeatCutoffStrip, InstitutionLogo } from './InstitutionCrestAndApaar';
import { College, NoticeCircular, RoleId } from '../types/portal';

interface PublicPortalProps {
  onOpenAuth: (tab?: 'roles' | 'login' | 'register' | 'recovery') => void;
}

type PublicPage = 'home' | 'institutions' | 'eligibility' | 'notices' | 'helpdesk';

const ROADMAP_PHASES = [
  {
    phase: '01. Foundation & PWA Frontend (Active)',
    icon: Layers,
    scope: 'React + TypeScript + Tailwind PWA, all 10 SRS stakeholder workbenches, bilingual EN/HI UI, normalized multi-tenant static JSON store, static OTP/RBAC auth, and live Gemini Decision 1 calibrated scrutiny/triage.',
  },
  {
    phase: '02. Multi-Tenant PostgreSQL & Hardened Auth',
    icon: Database,
    scope: 'Migrate static JSON entities 1:1 to PostgreSQL with row-level tenant isolation (university_id / college_id), Argon2 password hashing, JWT session management, and live SMS/Email OTP gateways.',
  },
  {
    phase: '03. National Education & Payment Integrations',
    icon: Cpu,
    scope: 'Server-to-server Payment Gateway webhooks with idempotency ledger, DigiLocker certificate verification, Academic Bank of Credits (ABC), National Academic Depository (NAD), and Government SSO.',
  },
  {
    phase: '04. Containerized Microservices & CI/CD',
    icon: Cloud,
    scope: 'Decompose Admission, Merit Engine, Examination, Finance, and Notification APIs into Docker/Kubernetes services with Redis caching, object storage antivirus scanning, VAPT gates, and automated CI/CD.',
  },
];

const ROLE_GROUPS: Array<{ label: string; labelHi: string; roles: RoleId[] }> = [
  {
    label: 'Student Portal',
    labelHi: 'छात्र पोर्टल',
    roles: ['student'],
  },
  {
    label: 'Institute & Academic Officers',
    labelHi: 'संस्थान और अकादमिक अधिकारी',
    roles: ['college_admin', 'university_admin', 'admission_officer', 'registrar', 'exam_controller', 'finance_officer'],
  },
  {
    label: 'State Governance & Support',
    labelHi: 'राज्य प्रशासन और सहायता',
    roles: ['department_admin', 'super_admin', 'helpdesk_operator'],
  },
];

const ADMISSION_JOURNEY_STEPS = [
  {
    step: '01',
    icon: UserPlus,
    title: 'OTP Registration & Profile',
    desc: 'Create a single student account via mobile/email OTP, link your ABC ID, and save personal & academic details.',
  },
  {
    step: '02',
    icon: ClipboardCheck,
    title: 'Common Application & Fee',
    desc: 'Select up to 3 University → College → Programme preferences, upload PDF/JPG certificates, and pay verified fees.',
  },
  {
    step: '03',
    icon: Award,
    title: 'Eligibility & Merit Allotment',
    desc: 'Automated rule verification, category-wise provisional & final merit lists, and transparent seat allocation.',
  },
  {
    step: '04',
    icon: GraduationCap,
    title: 'Registration Slip & Exams',
    desc: 'Confirm allotted seat, receive collision-free University Registration Number, download Admit Cards & Results.',
  },
];

const PUBLIC_FAQS = [
  {
    q: 'How do I apply to multiple colleges under different state universities?',
    a: 'Register once using your mobile/email OTP, complete your academic profile, and add up to 3 ranked University → College → Programme preferences inside the Common Admission Application.',
  },
  {
    q: 'What document formats and sizes are accepted during upload?',
    a: 'Only PDF, JPG, and PNG files up to 2 MB per document are accepted. Unsupported or unsafe file formats are automatically blocked before submission.',
  },
  {
    q: 'What happens if my bank debits the fee twice during a network drop?',
    a: 'Every payment uses a unique idempotency key. Duplicate gateway callbacks are intercepted automatically without double-posting, and you can track refunds under Fee & Receipts.',
  },
  {
    q: 'Can I access my Registration Slip and Admit Card offline on my phone?',
    a: 'Yes. Install the State Chancellor Portal PWA to your home screen to keep notices, slips, and portal pages fast and resilient on low-bandwidth mobile networks.',
  },
];

export const PublicPortal: React.FC<PublicPortalProps> = ({ onOpenAuth }) => {
  const { state, language, setLanguage, loginAsRole } = usePortal();
  const [activePage, setActivePage] = useState<PublicPage>('home');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Institutions Directory State
  const [searchQuery, setSearchQuery] = useState('');
  const [uniFilter, setUniFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'All' | College['category']>('All');
  const [instTypeFilter, setInstTypeFilter] = useState<'All' | NonNullable<College['institutionType']>>('All');
  const [directoryLevel, setDirectoryLevel] = useState<'all' | 'universities' | 'colleges'>('all');
  const [directoryViewMode, setDirectoryViewMode] = useState<'grid' | 'list'>('grid');
  const [collegePage, setCollegePage] = useState(1);
  const [selectedCollege, setSelectedCollege] = useState<College | null>(null);

  // Circulars Inner Page State
  const [noticeSearch, setNoticeSearch] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<string>('All');
  const [noticePage, setNoticePage] = useState(1);
  const [selectedNotice, setSelectedNotice] = useState<NoticeCircular | null>(null);

  // Public Status Tracker State
  const [trackQuery, setTrackQuery] = useState('');
  const [trackSubmitted, setTrackSubmitted] = useState('');

  const navigatePage = (page: PublicPage) => {
    setActivePage(page);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredUniversities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.universities;
    return state.universities.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        (u.aisheCode?.toLowerCase().includes(q) ?? false) ||
        u.city.toLowerCase().includes(q)
    );
  }, [state.universities, searchQuery]);

  const filteredColleges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.colleges.filter((col) => {
      if (uniFilter !== 'ALL' && col.universityId !== uniFilter) return false;
      if (categoryFilter !== 'All' && col.category !== categoryFilter) return false;
      if (instTypeFilter !== 'All' && col.institutionType !== instTypeFilter) return false;
      if (!q) return true;
      const uni = state.universities.find((u) => u.id === col.universityId);
      const colCourses = state.courses.filter((c) => c.collegeId === col.id);
      return (
        col.name.toLowerCase().includes(q) ||
        col.code.toLowerCase().includes(q) ||
        (col.aisheCode?.toLowerCase().includes(q) ?? false) ||
        col.district.toLowerCase().includes(q) ||
        (col.institutionType?.toLowerCase().includes(q) ?? false) ||
        (col.trainingBranches?.some((b) => b.toLowerCase().includes(q)) ?? false) ||
        colCourses.some((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)) ||
        (uni?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.colleges, state.universities, state.courses, searchQuery, uniFilter, categoryFilter, instTypeFilter]);

  const collegePageSize = 6;
  const paginatedColleges = useMemo(() => {
    const start = (collegePage - 1) * collegePageSize;
    return filteredColleges.slice(start, start + collegePageSize);
  }, [filteredColleges, collegePage]);

  const filteredNotices = useMemo(() => {
    const q = noticeSearch.trim().toLowerCase();
    return state.notices.filter((n) => {
      if (!n.active) return false;
      if (noticeCategory !== 'All' && n.category !== noticeCategory) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.id.toLowerCase().includes(q)
      );
    });
  }, [state.notices, noticeSearch, noticeCategory]);

  const noticePageSize = 5;
  const paginatedNotices = useMemo(() => {
    const start = (noticePage - 1) * noticePageSize;
    return filteredNotices.slice(start, start + noticePageSize);
  }, [filteredNotices, noticePage]);

  const trackedResult = useMemo(() => {
    const q = trackSubmitted.trim().toUpperCase();
    if (!q) return null;
    const app = state.applications.find((a) => a.id.toUpperCase() === q);
    if (app) return { kind: 'application' as const, record: app };
    const grv = state.grievances.find((g) => g.id.toUpperCase() === q);
    if (grv) return { kind: 'grievance' as const, record: grv };
    return { kind: 'not_found' as const };
  }, [trackSubmitted, state.applications, state.grievances]);

  const activeSession = state.sessions.find((s) => s.active) ?? state.sessions[0];

  const liveStats = useMemo(() => {
    const totalSeats = state.courses.reduce((s, c) => s + c.totalSeats, 0);
    const filledSeats = state.courses.reduce((s, c) => s + c.filledSeats, 0);
    const openSeats = Math.max(0, totalSeats - filledSeats);
    const publishedMeritLists = state.meritLists.filter((m) => m.status === 'Published').length;
    return { totalSeats, filledSeats, openSeats, publishedMeritLists };
  }, [state.courses, state.meritLists]);

  const navLinks: Array<{ id: PublicPage; label: string }> = [
    { id: 'home', label: t('navHome', language) },
    { id: 'institutions', label: t('navInstitutions', language) },
    { id: 'eligibility', label: t('navEligibility', language) },
    { id: 'notices', label: t('navNotices', language) },
    { id: 'helpdesk', label: t('navHelpdesk', language) },
  ];

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract with Mobile Menu Button */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 md:gap-8">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden min-h-[44px] min-w-[44px] -ml-2 inline-flex items-center justify-center rounded-md text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => navigatePage('home')}
              className="text-base sm:text-lg font-bold tracking-tight text-[#0F294A] whitespace-nowrap shrink-0 cursor-pointer truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t('portalName', language)}
            </button>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            {navLinks.map((link) => {
              const isCurrent = activePage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigatePage(link.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'border-[#C2571A] text-[#0F294A] font-semibold'
                      : 'border-transparent hover:text-[#0F294A]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#86EFAC] rounded-md hover:bg-[#DCFCE7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('signIn', language)}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Height Slide-Over Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
        >
          <div className="fixed inset-0 bg-[#091B33]/60" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 w-80 max-w-[88vw] bg-white flex flex-col h-full shadow-2xl">
            <div className="px-4 py-3.5 bg-[#0F294A] text-white flex items-center justify-between gap-2">
              <span className="text-sm font-bold truncate">{t('portalName', language)}</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Close mobile menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navLinks.map((link) => {
                const isCurrent = activePage === link.id;
                return (
                  <button
                    key={link.id}
                    type="button"
                    onClick={() => navigatePage(link.id)}
                    className={`w-full text-left px-4 py-3 rounded-md text-sm font-medium min-h-[44px] flex items-center justify-between cursor-pointer ${
                      isCurrent ? 'bg-[#EEF4FA] text-[#0F294A] font-semibold' : 'text-[#334155] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8]" />
                  </button>
                );
              })}

              <div className="pt-4 mt-4 border-t border-[#E2E8F0] px-2 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#475569]">Language / भाषा</span>
                  <div className="inline-flex rounded border border-[#CBD5E1] p-0.5 bg-[#F7F8FA]">
                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                        language === 'en' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                      }`}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('hi')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded cursor-pointer ${
                        language === 'hi' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                      }`}
                    >
                      हिंदी
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('register');
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-[#15803D] rounded-md cursor-pointer"
                  >
                    Student Sign Up / {t('applyNow', language)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('login');
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md cursor-pointer"
                  >
                    {t('signIn', language)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      onOpenAuth('roles');
                    }}
                    className="w-full min-h-[44px] px-4 py-2.5 text-xs font-semibold text-[#0F294A] border border-[#0F294A] rounded-md cursor-pointer"
                  >
                    {t('exploreStakeholders', language)}
                  </button>
                  <PWAInstallButton label={t('installApp', language)} />
                </div>
              </div>
            </nav>

            <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="w-full min-h-[44px] px-4 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                Close Menu
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {/* INNER PAGE 1: ENHANCED HOME */}
        {activePage === 'home' && (
          <>
            <section className="bg-white border-b border-[#E2E8F0]">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
                {/* Utility Row inside Hero */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-8 border-b border-[#E2E8F0]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                    <span className="font-semibold text-[#0F294A]">{t('portalSubtitle', language)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums font-medium text-[#C2571A]">
                      {activeSession?.label ?? 'Session 2026–27'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>UG & PG Common Admission Window Open</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F7F8FA] p-0.5">
                      <button
                        type="button"
                        onClick={() => setLanguage('en')}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                          language === 'en' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        <Globe className="w-3 h-3" />
                        <span>EN</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setLanguage('hi')}
                        className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors cursor-pointer ${
                          language === 'hi' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        हिंदी
                      </button>
                    </div>
                    <PWAInstallButton label={t('installApp', language)} compact />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                  {/* Left Hero Value Prop & Action Cards */}
                  <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                    <div className="space-y-4">
                      <div className="text-xs font-mono font-semibold uppercase tracking-wider text-[#C2571A]">
                        Department of Higher & Technical Education · Unified State Platform
                      </div>
                      <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#0F294A] leading-[1.15]">
                        {t('heroTitle', language)}
                      </h1>
                      <p className="text-base text-[#475569] leading-relaxed max-w-2xl">
                        {t('heroDesc', language)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenAuth('register')}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{t('applyNow', language)}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAuth('roles')}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F294A] bg-white border border-[#0F294A] rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>{t('exploreStakeholders', language)}</span>
                      </button>
                    </div>

                    {/* Clear Quick-Jump Directory Cards */}
                    <div className="pt-4 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => navigatePage('institutions')}
                        className="text-left p-3.5 rounded-md border border-[#E2E8F0] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <div className="font-semibold text-[#0F294A] flex items-center justify-between">
                          <span>Universities & Seats</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#C2571A]" />
                        </div>
                        <p className="mt-1 text-[#475569]">
                          {state.colleges.length} colleges & {liveStats.openSeats} open seats across {state.courses.length} programmes.
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigatePage('eligibility')}
                        className="text-left p-3.5 rounded-md border border-[#E2E8F0] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <div className="font-semibold text-[#0F294A] flex items-center justify-between">
                          <span>Eligibility & Fees</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#C2571A]" />
                        </div>
                        <p className="mt-1 text-[#475569]">
                          Check minimum marks, streams, merit formulas & fee schedule.
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigatePage('notices')}
                        className="text-left p-3.5 rounded-md border border-[#E2E8F0] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <div className="font-semibold text-[#0F294A] flex items-center justify-between">
                          <span>Merit & Circulars</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#C2571A]" />
                        </div>
                        <p className="mt-1 text-[#475569]">
                          {liveStats.publishedMeritLists} published merit lists & {state.notices.length} active notices.
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Right Column: Clearly Grouped Stakeholder & Institute Login Hub */}
                  <div className="lg:col-span-5 rounded-lg border border-[#CBD5E1] bg-[#0F294A] text-white p-5 sm:p-6 flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
                      <div>
                        <h2 className="text-sm font-semibold text-white">
                          {language === 'hi' ? 'छात्र, संस्थान और प्रशासन लॉगिन' : 'Direct Stakeholder & Institute Login'}
                        </h2>
                        <p className="text-xs text-[#CBD5E1] mt-0.5">
                          Select a role to launch its live dashboard & workbench
                        </p>
                      </div>
                      <Building2 className="w-5 h-5 text-[#FDBA74] shrink-0" />
                    </div>

                    <div className="space-y-3.5">
                      {ROLE_GROUPS.map((group) => (
                        <div key={group.label} className="space-y-1.5">
                          <div className="text-[11px] font-mono uppercase tracking-wider text-[#93C5FD]">
                            {language === 'hi' ? group.labelHi : group.label}
                          </div>
                          <div className={group.roles.length === 1 ? 'grid grid-cols-1' : 'grid grid-cols-1 sm:grid-cols-2 gap-1.5'}>
                            {group.roles.map((roleId) => (
                              <button
                                key={roleId}
                                type="button"
                                onClick={() => loginAsRole(roleId)}
                                className={`min-h-[38px] flex items-center justify-between gap-2 px-3 py-2 rounded text-left text-xs font-medium transition-colors cursor-pointer ${
                                  roleId === 'student'
                                    ? 'bg-[#C2571A] hover:bg-[#9E4312] text-white font-semibold'
                                    : 'bg-white/10 hover:bg-white/20 text-white'
                                }`}
                              >
                                <span className="truncate">{ROLE_LABELS[roleId][language]}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#FDBA74] shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#CBD5E1]">
                      <span>Multi-tenant RBAC isolation active</span>
                      <span className="font-mono tabular-nums font-semibold text-white">10 / 10 Roles</span>
                    </div>
                  </div>
                </div>

                {/* Live 4-Column State-Wide Admissions Snapshot */}
                <div className="mt-10 pt-8 border-t border-[#E2E8F0] grid grid-cols-2 lg:grid-cols-4 gap-5">
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs font-medium text-[#475569]">{t('statUniversities', language)} & Colleges</div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0F294A]">
                      {state.universities.filter((u) => u.active).length} <span className="text-base font-semibold text-[#64748B]">/ {state.colleges.filter((c) => c.active).length}</span>
                    </div>
                    <div className="mt-1 text-xs text-[#64748B]">State universities & affiliated units</div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs font-medium text-[#475569]">{t('statApplications', language)}</div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#C2571A]">
                      {state.applications.length}
                    </div>
                    <div className="mt-1 text-xs text-[#64748B]">{state.students.length} registered student profiles</div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs font-medium text-[#475569]">{t('statRegistrations', language)}</div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#15803D]">
                      {state.registrations.length}
                    </div>
                    <div className="mt-1 text-xs text-[#64748B]">Collision-free university enrolments</div>
                  </div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="text-xs font-medium text-[#475569]">Available Seat Matrix</div>
                    <div className="mt-1.5 text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0F294A]">
                      {liveStats.openSeats}
                    </div>
                    <div className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
                      of {liveStats.totalSeats} total seats open
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Main Structured Home Information Sections */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
              {/* Inline Quick Status Check Strip */}
              <div className="rounded-lg border border-[#CBD5E1] bg-white p-5 sm:p-6 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[#0F294A]">
                      Instant Application & Grievance Status Lookup
                    </h2>
                    <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                      Enter an Application Number or Grievance ID to check real-time stage without signing in.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      setTrackSubmitted(trackQuery);
                    }}
                    className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[440px]"
                  >
                    <input
                      type="text"
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      placeholder="e.g. APP-2026-00101 or GRV-2026-0412"
                      className="flex-1 min-h-[42px] rounded-md border border-[#CBD5E1] px-3.5 py-2 text-xs sm:text-sm font-mono bg-[#F8FAFC] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer whitespace-nowrap"
                    >
                      Track Status
                    </button>
                  </form>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                  <span>Try sample IDs:</span>
                  {['APP-2026-00101', 'APP-2026-00102', 'GRV-2026-0412'].map((sampleId) => (
                    <button
                      key={sampleId}
                      type="button"
                      onClick={() => {
                        setTrackQuery(sampleId);
                        setTrackSubmitted(sampleId);
                      }}
                      className="font-mono text-[#0F294A] underline hover:text-[#C2571A] cursor-pointer"
                    >
                      {sampleId}
                    </button>
                  ))}
                </div>

                {trackedResult?.kind === 'application' && (
                  <div className="p-4 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-[#64748B]">Application ID</div>
                      <div className="font-mono font-bold text-[#0F294A] mt-0.5">{trackedResult.record.id}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Applicant</div>
                      <div className="font-semibold text-[#0F172A] mt-0.5">{trackedResult.record.studentName}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Fee Status</div>
                      <div className="mt-0.5"><StatusText status={trackedResult.record.paymentStatus} /></div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Current Stage</div>
                      <div className="mt-0.5"><StatusText status={trackedResult.record.status} /></div>
                    </div>
                  </div>
                )}

                {trackedResult?.kind === 'grievance' && (
                  <div className="p-4 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <div className="text-[#64748B]">Grievance ID</div>
                      <div className="font-mono font-bold text-[#0F294A] mt-0.5">{trackedResult.record.id}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Subject</div>
                      <div className="font-semibold text-[#0F172A] mt-0.5">{trackedResult.record.subject}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Assigned Queue</div>
                      <div className="font-mono text-[#0F172A] mt-0.5">{trackedResult.record.assignedQueue.replace(/_/g, ' ')}</div>
                    </div>
                    <div>
                      <div className="text-[#64748B]">Current Status</div>
                      <div className="mt-0.5"><StatusText status={trackedResult.record.status} /></div>
                    </div>
                  </div>
                )}

                {trackedResult?.kind === 'not_found' && (
                  <p className="text-xs font-medium text-[#B91C1C]">
                    No record found for &ldquo;{trackSubmitted}&rdquo;. Verify the ID or open the full Helpdesk & FAQ page.
                  </p>
                )}
              </div>

              {/* 4-Step Admission Journey */}
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#0F294A]">How Online Admission Works</h2>
                    <p className="text-sm text-[#475569] mt-0.5">
                      Four transparent, paperless steps from student registration to university enrolment.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigatePage('eligibility')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2571A] hover:underline cursor-pointer"
                  >
                    <span>Review Eligibility & Document Checklist</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {ADMISSION_JOURNEY_STEPS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.step} className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between space-y-3">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-[#C2571A]">STEP {item.step}</span>
                            <Icon className="w-5 h-5 text-[#0F294A]" />
                          </div>
                          <h3 className="text-sm font-bold text-[#0F294A]">{item.title}</h3>
                          <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Participating Universities Live Seat Overview */}
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#0F294A]">Participating State Universities</h2>
                    <p className="text-sm text-[#475569] mt-0.5">
                      Inspect live college counts, sanctioned seat fill progress, and active programmes per university.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUniFilter('ALL');
                      navigatePage('institutions');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2571A] hover:underline cursor-pointer"
                  >
                    <span>Explore Full Directory</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {state.universities.map((uni) => {
                    const uniCols = state.colleges.filter((c) => c.universityId === uni.id);
                    const uniCourses = state.courses.filter((c) => c.universityId === uni.id);
                    const total = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
                    const filled = uniCourses.reduce((s, c) => s + c.filledSeats, 0);
                    const open = Math.max(0, total - filled);
                    const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

                    return (
                      <div key={uni.id} className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between space-y-4">
                        <div className="space-y-2.5">
                          <div className="flex items-start gap-3">
                            <InstitutionLogo
                              code={uni.code}
                              color={uni.brandColor ?? '#0F294A'}
                              kind="university"
                              size="md"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono">
                                <span className="font-bold text-[#C2571A]">
                                  {uni.code} · {uni.aisheCode ?? 'AISHE'}
                                </span>
                                {uni.naacGrade && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] font-semibold">
                                    NAAC {uni.naacGrade}
                                  </span>
                                )}
                              </div>
                              <h3 className="text-base font-bold text-[#0F294A] mt-0.5 leading-snug">{uni.name}</h3>
                              <div className="text-[11px] text-[#64748B]">
                                Est. {uni.established} · {uni.city}
                              </div>
                            </div>
                          </div>
                          <div className="text-xs text-[#475569]">
                            VC: <strong className="text-[#0F172A]">{uni.viceChancellor}</strong>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-[11px] font-mono tabular-nums pt-1">
                            <div className="rounded bg-[#F8FAFC] border border-[#E2E8F0] p-1.5 text-center">
                              <div className="font-bold text-[#0F294A]">{uni.departmentsCount ?? uniCourses.length}</div>
                              <div className="text-[10px] text-[#64748B] font-sans">Depts</div>
                            </div>
                            <div className="rounded bg-[#F8FAFC] border border-[#E2E8F0] p-1.5 text-center">
                              <div className="font-bold text-[#0F294A]">{uni.facultyCount ?? 180}</div>
                              <div className="text-[10px] text-[#64748B] font-sans">Faculty</div>
                            </div>
                            <div className="rounded bg-[#F8FAFC] border border-[#E2E8F0] p-1.5 text-center">
                              <div className="font-bold text-[#15803D]">{uniCols.length}</div>
                              <div className="text-[10px] text-[#64748B] font-sans">Institutes</div>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-[#E2E8F0]">
                          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                            <span className="text-[#475569]">{uniCourses.length} Branches / Courses</span>
                            <span className="font-semibold text-[#15803D]">{open} seats open</span>
                          </div>
                          <div className="h-2 w-full rounded bg-[#EEF2F6] overflow-hidden">
                            <div className="h-full bg-[#0F294A]" style={{ width: `${pct}%` }} />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#64748B] font-mono tabular-nums">
                            <span>{filled} filled / {total} capacity</span>
                            <span>{pct}% occupied</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setUniFilter(uni.id);
                            setDirectoryLevel('all');
                            setCollegePage(1);
                            navigatePage('institutions');
                          }}
                          className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                        >
                          <span>View Colleges, Seats &amp; Cutoffs</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Latest Official Circulars + Admission Schedule & Key Highlights */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-4">
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-bold text-[#0F294A]">Latest Official Circulars & Notifications</h2>
                      <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                        Click any circular to open full details and printable view.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigatePage('notices')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2571A] hover:underline cursor-pointer"
                    >
                      <span>View All ({state.notices.length})</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="rounded-lg border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
                    {state.notices
                      .filter((n) => n.active)
                      .slice(0, 4)
                      .map((notice) => (
                        <button
                          key={notice.id}
                          type="button"
                          onClick={() => setSelectedNotice(notice)}
                          className="w-full text-left p-4 sm:p-5 hover:bg-[#F8FAFC] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                              <span className="font-mono font-semibold text-[#0F294A]">{notice.id}</span>
                              <span>·</span>
                              <span>{notice.scope}</span>
                              <span>·</span>
                              <span className="font-mono">{notice.publishedAt}</span>
                            </div>
                            <div className="text-sm font-semibold text-[#0F172A]">
                              {language === 'hi' && notice.titleHi ? notice.titleHi : notice.title}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#0F294A] shrink-0">Read Circular →</span>
                        </button>
                      ))}
                  </div>
                </div>

                {/* Key Dates & Student Support Card */}
                <div className="lg:col-span-4 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                      <h3 className="text-base font-bold text-[#0F294A]">Session 2026–27 Key Schedule</h3>
                      <Calendar className="w-4 h-4 text-[#C2571A]" />
                    </div>
                    <div className="space-y-3 text-xs">
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569]">Common Application Window</span>
                        <span className="font-mono font-semibold text-[#0F294A] shrink-0">01 Jun – 30 Jul</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569]">First Provisional Merit List</span>
                        <span className="font-mono font-semibold text-[#15803D] shrink-0">Published</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569]">Correction & Document Window</span>
                        <span className="font-mono font-semibold text-[#C2571A] shrink-0">Active</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569]">Registration Slip & Enrolment</span>
                        <span className="font-mono font-semibold text-[#0F294A] shrink-0">Ongoing</span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569]">Winter Semester Examinations</span>
                        <span className="font-mono font-semibold text-[#0F294A] shrink-0">14 – 22 Dec</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0F294A]">
                      <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                      <span>24×7 Portal Grievance SLA & Helpdesk</span>
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed">
                      Need help with fee verification, document upload, or merit allotment? Check FAQs or raise an SLA-tracked ticket.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigatePage('helpdesk')}
                      className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                    >
                      Open Helpdesk & FAQ Center
                    </button>
                  </div>
                </div>
              </div>

              {/* Phased Architecture Roadmap */}
              <div>
                <h2 className="text-xl font-bold text-[#0F294A] mb-4">Phased Multi-Tenant Architecture Roadmap</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {ROADMAP_PHASES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.phase} className="rounded-lg border border-[#E2E8F0] bg-white p-5">
                        <div className="flex items-center gap-2.5 text-[#0F294A] mb-2">
                          <Icon className="w-4 h-4 text-[#C2571A] shrink-0" />
                          <h3 className="text-sm font-semibold">{item.phase}</h3>
                        </div>
                        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{item.scope}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </>
        )}

        {/* INNER PAGE 2: UNIVERSITIES, COLLEGES, SCHOOLS & TRAINING INSTITUTES DIRECTORY */}
        {activePage === 'institutions' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => navigatePage('home')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F294A] mb-2 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Portal Home</span>
                </button>
                <h1 className="text-2xl font-bold text-[#0F294A]">
                  Universities, Colleges, Schools &amp; Training Institutes Directory
                </h1>
                <p className="text-sm text-[#475569] mt-1">
                  Compare institutional codes (AISHE / UDISE / NSDC), crest logos, branches, faculty strength, category-wise seat capacities (Open, OBC, SC, ST, EWS), and cutoff marks in Grid or List view.
                </p>
              </div>

              {/* Level Switcher + Grid / List View Switcher */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex rounded-md bg-[#EEF2F6] p-1 text-xs">
                  {(
                    [
                      { id: 'all', label: 'All Levels' },
                      { id: 'universities', label: `Universities (${filteredUniversities.length})` },
                      { id: 'colleges', label: `Colleges & Schools (${filteredColleges.length})` },
                    ] as const
                  ).map((lv) => (
                    <button
                      key={lv.id}
                      type="button"
                      onClick={() => setDirectoryLevel(lv.id)}
                      className={`min-h-[34px] px-3 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        directoryLevel === lv.id
                          ? 'bg-white text-[#0F294A] shadow-xs'
                          : 'text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {lv.label}
                    </button>
                  ))}
                </div>

                <div className="inline-flex rounded-md border border-[#CBD5E1] bg-white p-0.5" role="group" aria-label="View mode">
                  <button
                    type="button"
                    onClick={() => setDirectoryViewMode('grid')}
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      directoryViewMode === 'grid'
                        ? 'bg-[#0F294A] text-white'
                        : 'text-[#475569] hover:text-[#0F294A]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Grid</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirectoryViewMode('list')}
                    className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      directoryViewMode === 'list'
                        ? 'bg-[#0F294A] text-white'
                        : 'text-[#475569] hover:text-[#0F294A]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>List</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Search & Multi-Facet Filter Bar */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCollegePage(1);
                    }}
                    placeholder="Search university, college, school, AISHE/UDISE code, branch, or district..."
                    className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs rounded-md border border-[#CBD5E1] bg-white"
                  />
                </div>

                <select
                  value={instTypeFilter}
                  onChange={(e) => {
                    setInstTypeFilter(e.target.value as 'All' | NonNullable<College['institutionType']>);
                    setCollegePage(1);
                  }}
                  className="min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
                  aria-label="Filter by institution type"
                >
                  <option value="All">All Institute Types</option>
                  <option value="Degree College">Degree Colleges</option>
                  <option value="Engineering & Polytechnic">Engineering &amp; Polytechnic</option>
                  <option value="Junior College / School">Schools / Junior Colleges</option>
                  <option value="Skill & Vocational Institute">Skill &amp; Training Institutes</option>
                </select>

                <select
                  value={uniFilter}
                  onChange={(e) => {
                    setUniFilter(e.target.value);
                    setCollegePage(1);
                  }}
                  className="min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
                  aria-label="Filter by parent university"
                >
                  <option value="ALL">All Universities</option>
                  {state.universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code} — {u.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-md bg-[#EEF2F6] overflow-x-auto">
                {(['All', 'Constituent', 'Affiliated', 'Autonomous', 'Government Aided', 'Private / Minority'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategoryFilter(cat);
                      setCollegePage(1);
                    }}
                    className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat ? 'bg-white text-[#0F294A] shadow-xs font-semibold' : 'text-[#475569]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* UNIVERSITY LEVEL DIRECTORY (Grid or List View) */}
            {(directoryLevel === 'all' || directoryLevel === 'universities') && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-bold text-[#0F294A]">
                    University-Level Registry ({filteredUniversities.length})
                  </h2>
                  {uniFilter !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => setUniFilter('ALL')}
                      className="text-xs font-semibold text-[#C2571A] hover:underline cursor-pointer"
                    >
                      Clear University Filter ×
                    </button>
                  )}
                </div>

                {directoryViewMode === 'grid' ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {filteredUniversities.map((uni) => {
                      const colCount = state.colleges.filter((c) => c.universityId === uni.id).length;
                      const uniCourses = state.courses.filter((c) => c.universityId === uni.id);
                      const cap = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
                      const openSeats = uniCourses.reduce((s, c) => s + Math.max(0, c.totalSeats - c.filledSeats), 0);
                      const selected = uniFilter === uni.id;
                      return (
                        <div
                          key={uni.id}
                          className={`rounded-lg border p-4 transition-colors flex flex-col justify-between gap-3 ${
                            selected ? 'border-[#0F294A] bg-[#EEF4FA]' : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
                          }`}
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start gap-3">
                              <InstitutionLogo
                                code={uni.code}
                                color={uni.brandColor ?? '#0F294A'}
                                kind="university"
                                size="md"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono">
                                  <span className="font-bold text-[#C2571A]">
                                    {uni.code} · {uni.aisheCode ?? 'U-STATE'}
                                  </span>
                                  {uni.naacGrade && (
                                    <span className="px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] font-semibold">
                                      NAAC {uni.naacGrade}
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm font-bold text-[#0F294A] mt-0.5">{uni.name}</div>
                                <div className="text-[11px] text-[#64748B]">
                                  {uni.universityType ?? 'State University'} · Est. {uni.established} · {uni.city}
                                </div>
                              </div>
                            </div>

                            <div className="text-xs text-[#475569]">
                              Vice-Chancellor: <strong className="text-[#0F172A]">{uni.viceChancellor}</strong>
                            </div>

                            <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-mono tabular-nums pt-1">
                              <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] py-1">
                                <div className="font-bold text-[#0F294A]">{colCount}</div>
                                <div className="text-[9px] font-sans text-[#64748B]">Colleges</div>
                              </div>
                              <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] py-1">
                                <div className="font-bold text-[#0F294A]">{uni.departmentsCount ?? uniCourses.length}</div>
                                <div className="text-[9px] font-sans text-[#64748B]">Depts</div>
                              </div>
                              <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] py-1">
                                <div className="font-bold text-[#0F294A]">{uni.facultyCount ?? 200}</div>
                                <div className="text-[9px] font-sans text-[#64748B]">Faculty</div>
                              </div>
                              <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] py-1">
                                <div className="font-bold text-[#15803D]">{openSeats}/{cap}</div>
                                <div className="text-[9px] font-sans text-[#64748B]">Open/Cap</div>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setUniFilter(selected ? 'ALL' : uni.id);
                              setCollegePage(1);
                            }}
                            className={`w-full min-h-[36px] rounded text-xs font-semibold border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                : 'bg-white text-[#0F294A] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {selected ? 'Showing Colleges Under This University ✓' : 'Filter Colleges Under University'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-semibold text-[#475569]">
                          <th className="py-3 px-4">University &amp; Logo</th>
                          <th className="py-3 px-4">Code / AISHE</th>
                          <th className="py-3 px-4">NAAC / Type</th>
                          <th className="py-3 px-4 text-right">Colleges / Depts</th>
                          <th className="py-3 px-4 text-right">Faculty</th>
                          <th className="py-3 px-4 text-right">Open / Capacity</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E8F0]">
                        {filteredUniversities.map((uni) => {
                          const colCount = state.colleges.filter((c) => c.universityId === uni.id).length;
                          const uniCourses = state.courses.filter((c) => c.universityId === uni.id);
                          const cap = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
                          const openSeats = uniCourses.reduce((s, c) => s + Math.max(0, c.totalSeats - c.filledSeats), 0);
                          const selected = uniFilter === uni.id;
                          return (
                            <tr key={uni.id} className={selected ? 'bg-[#EEF4FA]' : 'hover:bg-[#F8FAFC]'}>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-2.5">
                                  <InstitutionLogo code={uni.code} color={uni.brandColor} kind="university" size="sm" />
                                  <div>
                                    <div className="font-bold text-[#0F294A]">{uni.name}</div>
                                    <div className="text-[11px] text-[#64748B]">
                                      {uni.city} · Est. {uni.established} · VC: {uni.viceChancellor}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono whitespace-nowrap">
                                <div className="font-bold text-[#0F294A]">{uni.code}</div>
                                <div className="text-[11px] text-[#64748B]">{uni.aisheCode ?? 'U-STATE'}</div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#15803D]">NAAC {uni.naacGrade ?? 'A'}</div>
                                <div className="text-[11px] text-[#64748B]">{uni.universityType ?? 'State Public'}</div>
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                {colCount} Inst. · {uni.departmentsCount ?? uniCourses.length} Depts
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F294A]">
                                {uni.facultyCount ?? 200}
                              </td>
                              <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                <span className="font-bold text-[#15803D]">{openSeats}</span> / {cap}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUniFilter(selected ? 'ALL' : uni.id);
                                    setCollegePage(1);
                                  }}
                                  className="min-h-[34px] px-3 py-1 rounded border border-[#CBD5E1] bg-white hover:bg-[#EEF4FA] font-semibold text-[#0F294A] cursor-pointer"
                                >
                                  {selected ? 'Clear' : 'Filter'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* COLLEGE, SCHOOL & TRAINING INSTITUTE LEVEL DIRECTORY (Grid or List View) */}
            {(directoryLevel === 'all' || directoryLevel === 'colleges') && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-[#0F294A]">
                    Colleges, Junior Colleges / Schools &amp; Training Institutes ({filteredColleges.length})
                  </h2>
                  <span className="text-xs text-[#64748B]">
                    Seat &amp; Cutoff Legend: <strong className="text-[#0F294A]">Seats (s)</strong> · <strong className="text-[#C2571A]">Last Cutoff (%)</strong> across Open, OBC, SC, ST, EWS
                  </span>
                </div>

                {directoryViewMode === 'grid' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {paginatedColleges.map((col) => {
                      const uni = state.universities.find((u) => u.id === col.universityId);
                      const colCourses = state.courses.filter((c) => c.collegeId === col.id);
                      const totalSeats = colCourses.reduce((acc, c) => acc + c.totalSeats, 0);
                      const openSeats = colCourses.reduce((acc, c) => acc + Math.max(0, c.totalSeats - c.filledSeats), 0);
                      const logoKind =
                        col.institutionType === 'Junior College / School'
                          ? 'school'
                          : col.institutionType === 'Skill & Vocational Institute'
                            ? 'skill'
                            : 'college';

                      return (
                        <div
                          key={col.id}
                          className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex flex-col justify-between gap-4 hover:border-[#94A3B8] transition-colors"
                        >
                          <div className="space-y-3">
                            {/* Header with Logo, Code, AISHE/UDISE, NAAC */}
                            <div className="flex items-start gap-3">
                              <InstitutionLogo
                                code={col.code}
                                color={col.brandColor ?? '#0F294A'}
                                kind={logoKind}
                                size="md"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-mono">
                                  <span className="font-bold text-[#0F294A]">
                                    {col.code} · {col.aisheCode ?? 'INST-CODE'}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {col.naacGrade && (
                                      <span className="px-1.5 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] font-semibold">
                                        NAAC {col.naacGrade}
                                      </span>
                                    )}
                                    <span className="px-1.5 py-0.5 rounded bg-[#EEF4FA] text-[#0F294A] font-sans font-semibold">
                                      {col.institutionType ?? col.category}
                                    </span>
                                  </div>
                                </div>
                                <h3 className="text-sm sm:text-base font-bold text-[#0F172A] mt-0.5 leading-snug">
                                  {col.name}
                                </h3>
                                <div className="text-xs text-[#475569] mt-0.5">
                                  {uni?.name} · {col.district} · {col.category}
                                </div>
                              </div>
                            </div>

                            {/* Key Capacity, Branches & Faculty Metrics */}
                            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                              <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-2">
                                <div className="text-[10px] font-sans text-[#64748B]">Branches / Courses</div>
                                <div className="font-bold text-[#0F294A] mt-0.5">
                                  {col.trainingBranches?.length ?? colCourses.length} Tracks ({colCourses.length} Prog.)
                                </div>
                              </div>
                              <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-2">
                                <div className="text-[10px] font-sans text-[#64748B] flex items-center gap-1">
                                  <Users className="w-3 h-3" /> Faculty Strength
                                </div>
                                <div className="font-bold text-[#0F294A] mt-0.5">{col.facultyCount ?? 45} Faculty</div>
                              </div>
                              <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-2">
                                <div className="text-[10px] font-sans text-[#64748B]">Intake Capacity</div>
                                <div className="font-bold text-[#15803D] mt-0.5">
                                  {openSeats} open / {totalSeats}
                                </div>
                              </div>
                            </div>

                            {/* Branches / Training Tracks preview */}
                            {col.trainingBranches && col.trainingBranches.length > 0 && (
                              <div className="text-[11px] text-[#334155]">
                                <span className="font-semibold text-[#0F294A]">Branches / Training: </span>
                                {col.trainingBranches.join(' · ')}
                              </div>
                            )}

                            {/* Category-Wise Seat Matrix (Open, OBC, SC, ST, EWS) & Cutoff Marks (%) */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#0F294A]">
                                  Category-Wise Seats &amp; Cutoff Marks (%)
                                </span>
                                {col.principalName && (
                                  <span className="text-[#64748B] truncate max-w-[180px]">
                                    Head: {col.principalName}
                                  </span>
                                )}
                              </div>
                              <CategorySeatCutoffStrip
                                seats={col.categorySeats}
                                cutoffs={col.categoryCutoffs}
                              />
                            </div>
                          </div>

                          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-[#64748B] truncate">{col.email}</span>
                            <button
                              type="button"
                              onClick={() => setSelectedCollege(col)}
                              className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              Branches, Cutoffs &amp; Fees →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {paginatedColleges.length === 0 && (
                      <div className="md:col-span-2 rounded-lg border border-[#E2E8F0] bg-white py-10 text-center text-sm text-[#64748B]">
                        No colleges, schools, or training institutes match your selected filters.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold text-[#475569]">
                            <th className="py-3 px-4">Institute &amp; Logo</th>
                            <th className="py-3 px-4">Code / AISHE</th>
                            <th className="py-3 px-4">Type &amp; Branches</th>
                            <th className="py-3 px-4 text-right">Faculty</th>
                            <th className="py-3 px-4">Category Seats &amp; Cutoff (%)</th>
                            <th className="py-3 px-4 text-right">Capacity</th>
                            <th className="py-3 px-4 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E2E8F0] text-xs">
                          {paginatedColleges.map((col) => {
                            const uni = state.universities.find((u) => u.id === col.universityId);
                            const colCourses = state.courses.filter((c) => c.collegeId === col.id);
                            const totalSeats = colCourses.reduce((acc, c) => acc + c.totalSeats, 0);
                            const openSeats = colCourses.reduce((acc, c) => acc + Math.max(0, c.totalSeats - c.filledSeats), 0);
                            const logoKind =
                              col.institutionType === 'Junior College / School'
                                ? 'school'
                                : col.institutionType === 'Skill & Vocational Institute'
                                  ? 'skill'
                                  : 'college';

                            return (
                              <tr key={col.id} className="hover:bg-[#F8FAFC]">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-2.5">
                                    <InstitutionLogo code={col.code} color={col.brandColor} kind={logoKind} size="sm" />
                                    <div>
                                      <div className="font-bold text-[#0F172A]">{col.name}</div>
                                      <div className="text-[11px] text-[#64748B]">
                                        {uni?.code} · {col.district} · {col.category}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono whitespace-nowrap">
                                  <div className="font-bold text-[#0F294A]">{col.code}</div>
                                  <div className="text-[11px] text-[#64748B]">{col.aisheCode ?? 'INST'}</div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold text-[#0F294A]">{col.institutionType ?? 'Degree College'}</div>
                                  <div className="text-[11px] text-[#64748B]">
                                    {col.trainingBranches?.length ?? colCourses.length} Branches · NAAC {col.naacGrade ?? 'A'}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F294A]">
                                  {col.facultyCount ?? 45}
                                </td>
                                <td className="py-3 px-4 min-w-[240px]">
                                  <CategorySeatCutoffStrip
                                    seats={col.categorySeats}
                                    cutoffs={col.categoryCutoffs}
                                    compact
                                  />
                                </td>
                                <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                                  <span className="font-bold text-[#15803D]">{openSeats}</span> / {totalSeats}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCollege(col)}
                                    className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer"
                                  >
                                    Inspect
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {paginatedColleges.length === 0 && (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-sm text-[#64748B]">
                                No colleges, schools, or training institutes match your selected criteria.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
                  <PaginationBar
                    currentPage={collegePage}
                    totalItems={filteredColleges.length}
                    pageSize={collegePageSize}
                    onPageChange={setCollegePage}
                  />
                </div>
              </div>
            )}
          </section>
        )}

        {/* INNER PAGE 3: ELIGIBILITY RULES & FEE SCHEDULE */}
        {activePage === 'eligibility' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => navigatePage('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F294A] mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Portal Home</span>
              </button>
              <h1 className="text-2xl font-bold text-[#0F294A]">Admission Eligibility Criteria, Fee Structure & Documents</h1>
              <p className="text-sm text-[#475569] mt-1">
                Version-controlled admission rules for Session 2026–27 across participating state universities.
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th className="py-3 px-4">Programme & Level</th>
                    <th className="py-3 px-4">Rule Version</th>
                    <th className="py-3 px-4 text-right">Min % (Gen / Res)</th>
                    <th className="py-3 px-4">Eligible Streams</th>
                    <th className="py-3 px-4 text-right">App / Adm / Exam Fee</th>
                    <th className="py-3 px-4">Merit Formula</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {state.courses.map((crs) => {
                    const rule = state.eligibilityRules.find((r) => r.courseId === crs.id);
                    const uni = state.universities.find((u) => u.id === crs.universityId);
                    return (
                      <tr key={crs.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F172A]">{crs.name} ({crs.level})</div>
                          <div className="text-[#64748B]">{uni?.name}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-[#0F294A] whitespace-nowrap">{rule?.version ?? 'v1.0'}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {rule ? `${rule.minMarksGeneral}% / ${rule.minMarksReserved}%` : '45% / 40%'}
                        </td>
                        <td className="py-3 px-4 text-[#334155]">{rule?.requiredStreams.join(', ') ?? 'Any Recognized Stream'}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          INR {crs.applicationFee} / {crs.admissionFee} / {crs.examFee}
                        </td>
                        <td className="py-3 px-4 text-[#475569]">{rule?.meritFormula ?? '100% Qualifying Aggregate'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">Ready to submit your Common Admission Application?</h2>
                <p className="text-xs text-[#475569] mt-1">
                  Keep PDF/JPG copies (≤ 2 MB each) of your Photograph, Signature, 10th & 12th Marksheets ready.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAuth('register')}
                className="min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer whitespace-nowrap"
              >
                Register & Start Application
              </button>
            </div>
          </section>
        )}

        {/* INNER PAGE 4: CIRCULARS & NOTICES ARCHIVE */}
        {activePage === 'notices' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            <div>
              <button
                type="button"
                onClick={() => navigatePage('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F294A] mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Portal Home</span>
              </button>
              <h1 className="text-2xl font-bold text-[#0F294A]">Official Circulars & Notifications Archive</h1>
              <p className="text-sm text-[#475569] mt-1">
                Filter department, university, and examination notices. Click any circular for printable details.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={noticeSearch}
                  onChange={(e) => {
                    setNoticeSearch(e.target.value);
                    setNoticePage(1);
                  }}
                  placeholder="Search circular ID, headline, or keywords..."
                  className="w-full pl-9 pr-3 py-2.5 text-xs rounded-md border border-[#CBD5E1] bg-white"
                />
              </div>

              <div className="flex items-center gap-1 p-1 rounded-md bg-[#EEF2F6] overflow-x-auto">
                {['All', 'Admission', 'Merit List', 'Examination', 'Finance', 'General'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setNoticeCategory(cat);
                      setNoticePage(1);
                    }}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap cursor-pointer ${
                      noticeCategory === cat ? 'bg-white text-[#0F294A] shadow-xs font-semibold' : 'text-[#475569]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="divide-y divide-[#E2E8F0]">
                {paginatedNotices.map((notice) => (
                  <div
                    key={notice.id}
                    className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F8FAFC]"
                  >
                    <div className="space-y-1.5 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                        <span className="font-mono font-semibold text-[#0F294A]">{notice.id}</span>
                        <span>·</span>
                        <span>{notice.scope}</span>
                        <span>·</span>
                        <span>{notice.category}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3" />
                          {notice.publishedAt}
                        </span>
                      </div>
                      <h2 className="text-base font-semibold text-[#0F172A]">
                        {language === 'hi' && notice.titleHi ? notice.titleHi : notice.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#475569]">{notice.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedNotice(notice)}
                      className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] shrink-0 cursor-pointer"
                    >
                      Read Full Circular
                    </button>
                  </div>
                ))}
                {paginatedNotices.length === 0 && (
                  <div className="p-8 text-center text-sm text-[#64748B]">No circulars match your filter.</div>
                )}
              </div>
              <PaginationBar
                currentPage={noticePage}
                totalItems={filteredNotices.length}
                pageSize={noticePageSize}
                onPageChange={setNoticePage}
              />
            </div>
          </section>
        )}

        {/* INNER PAGE 5: PUBLIC STATUS TRACKER & HELPDESK FAQ */}
        {activePage === 'helpdesk' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
            <div>
              <button
                type="button"
                onClick={() => navigatePage('home')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F294A] mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Portal Home</span>
              </button>
              <h1 className="text-2xl font-bold text-[#0F294A]">Track Application / Grievance Status & Student Helpdesk</h1>
              <p className="text-sm text-[#475569] mt-1">
                Verify real-time status using an Application Number (e.g. <span className="font-mono">APP-2026-00101</span>) or Grievance Reference (e.g. <span className="font-mono">GRV-2026-0412</span>).
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setTrackSubmitted(trackQuery);
                }}
                className="flex flex-col sm:flex-row gap-3"
              >
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Enter APP-2026-00101 or GRV-2026-0412..."
                  className="flex-1 min-h-[44px] rounded-md border border-[#CBD5E1] px-4 py-2 text-sm font-mono"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Check Live Status
                </button>
              </form>

              {trackedResult?.kind === 'application' && (
                <div className="p-4 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[#64748B]">Application ID</div>
                    <div className="font-mono font-bold text-[#0F294A]">{trackedResult.record.id}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Applicant</div>
                    <div className="font-semibold text-[#0F172A]">{trackedResult.record.studentName}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Fee Status</div>
                    <div className="mt-0.5"><StatusText status={trackedResult.record.paymentStatus} /></div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Current Stage</div>
                    <div className="mt-0.5"><StatusText status={trackedResult.record.status} /></div>
                  </div>
                </div>
              )}

              {trackedResult?.kind === 'grievance' && (
                <div className="p-4 rounded-md bg-[#F8FAFC] border border-[#CBD5E1] grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-[#64748B]">Grievance ID</div>
                    <div className="font-mono font-bold text-[#0F294A]">{trackedResult.record.id}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Subject</div>
                    <div className="font-semibold text-[#0F172A]">{trackedResult.record.subject}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Assigned Queue</div>
                    <div className="font-mono text-[#0F172A]">{trackedResult.record.assignedQueue.replace(/_/g, ' ')}</div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">SLA & Status</div>
                    <div className="mt-0.5"><StatusText status={trackedResult.record.status} /></div>
                  </div>
                </div>
              )}

              {trackedResult?.kind === 'not_found' && (
                <p className="text-xs font-medium text-[#B91C1C]">
                  No record found for &ldquo;{trackSubmitted}&rdquo;. Verify the reference number or sign in to view all records.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {PUBLIC_FAQS.map((faq) => (
                <div key={faq.q} className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-2">
                  <div className="flex items-start gap-2 text-sm font-semibold text-[#0F294A]">
                    <HelpCircle className="w-4 h-4 text-[#C2571A] shrink-0 mt-0.5" />
                    <span>{faq.q}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pl-6">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* College / School / Training Institute Detail Modal */}
      {selectedCollege && (
        <ModalDialog
          title={selectedCollege.name}
          subtitle={`${selectedCollege.code} · ${selectedCollege.aisheCode ?? 'INST'} · ${selectedCollege.institutionType ?? selectedCollege.category} · ${selectedCollege.district}`}
          onClose={() => setSelectedCollege(null)}
          maxWidthClass="max-w-4xl"
          footerActions={
            <button
              type="button"
              onClick={() => {
                setSelectedCollege(null);
                onOpenAuth('register');
              }}
              className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
            >
              Apply to This Institution
            </button>
          }
        >
          <div className="p-5 sm:p-6 space-y-5">
            {/* Institutional Profile Header with Crest Logo */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]">
              <InstitutionLogo
                code={selectedCollege.code}
                color={selectedCollege.brandColor ?? '#0F294A'}
                kind={
                  selectedCollege.institutionType === 'Junior College / School'
                    ? 'school'
                    : selectedCollege.institutionType === 'Skill & Vocational Institute'
                      ? 'skill'
                      : 'college'
                }
                size="lg"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 text-xs">
                <div>
                  <div className="text-[#64748B]">Parent University</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5">
                    {state.universities.find((u) => u.id === selectedCollege.universityId)?.name}
                  </div>
                  <div className="text-[11px] text-[#475569] mt-0.5">
                    Principal / Head: {selectedCollege.principalName ?? 'Designated Principal'}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B]">Codes &amp; Accreditation</div>
                  <div className="font-mono font-bold text-[#0F294A] mt-0.5">
                    {selectedCollege.code} · {selectedCollege.aisheCode ?? 'AISHE'}
                  </div>
                  <div className="text-[11px] font-semibold text-[#15803D] mt-0.5">
                    NAAC {selectedCollege.naacGrade ?? 'A'} · {selectedCollege.facultyCount ?? 45} Faculty Members
                  </div>
                </div>
                <div>
                  <div className="text-[#64748B]">Contact &amp; Approval</div>
                  <div className="font-mono text-[#0F294A] mt-0.5 break-all">{selectedCollege.email}</div>
                  <div className="mt-1"><StatusText status={selectedCollege.approvalStatus} /></div>
                </div>
              </div>
            </div>

            {/* Institution-Wide Category Seat Matrix & Cutoff Marks */}
            {(selectedCollege.categorySeats || selectedCollege.categoryCutoffs) && (
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-[#0F294A]">
                  Institution Category-Wise Seat Matrix (Open, OBC, SC, ST, EWS) &amp; Last Cutoff Marks (%)
                </h3>
                <CategorySeatCutoffStrip
                  seats={selectedCollege.categorySeats}
                  cutoffs={selectedCollege.categoryCutoffs}
                />
              </div>
            )}

            {/* Training Branches & Campus Facilities */}
            {(selectedCollege.trainingBranches?.length || selectedCollege.facilities?.length) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {selectedCollege.trainingBranches && (
                  <div className="rounded-md border border-[#E2E8F0] p-3">
                    <div className="font-bold text-[#0F294A] mb-1">
                      Branches / Training Tracks ({selectedCollege.trainingBranches.length})
                    </div>
                    <div className="text-[#334155] leading-relaxed">
                      {selectedCollege.trainingBranches.join(' · ')}
                    </div>
                  </div>
                )}
                {selectedCollege.facilities && (
                  <div className="rounded-md border border-[#E2E8F0] p-3">
                    <div className="font-bold text-[#0F294A] mb-1">Campus Infrastructure &amp; Facilities</div>
                    <div className="text-[#334155] leading-relaxed">
                      {selectedCollege.facilities.join(' · ')}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Offered Courses / Branches with Per-Branch Category Seats, Cutoffs & Faculty */}
            <div>
              <h3 className="text-xs font-bold text-[#0F294A] mb-2">
                Offered Branches / Programmes — Category Seats, Cutoffs, Faculty &amp; Fees
              </h3>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
                {state.courses
                  .filter((c) => c.collegeId === selectedCollege.id)
                  .map((crs) => (
                    <div key={crs.id} className="p-4 space-y-2.5 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#0F172A]">
                            {crs.name}{' '}
                            <span className="font-mono text-[11px] font-semibold text-[#C2571A]">
                              ({crs.branchCode ?? crs.code} · {crs.level} · {crs.durationYears} yrs)
                            </span>
                          </div>
                          <div className="text-[#475569] mt-0.5">
                            Faculty Lead: <strong>{crs.facultyLead ?? 'Department Chair'}</strong> ({crs.facultyCount ?? 12} Faculty) · Subjects: {crs.subjects.join(', ')}
                          </div>
                        </div>
                        <div className="font-mono tabular-nums text-right shrink-0">
                          <div className="font-bold text-[#15803D]">
                            {Math.max(0, crs.totalSeats - crs.filledSeats)} open / {crs.totalSeats} seats
                          </div>
                          <div className="text-[#475569]">
                            App: ₹{crs.applicationFee} · Adm: ₹{crs.admissionFee} · Exam: ₹{crs.examFee}
                          </div>
                        </div>
                      </div>
                      <CategorySeatCutoffStrip
                        seats={crs.categorySeats}
                        cutoffs={crs.categoryCutoffs}
                        compact
                      />
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Full Official Circular Reader Modal (with top-right X AND bottom Close button) */}
      {selectedNotice && (
        <ModalDialog
          title={`Official Circular · ${selectedNotice.id}`}
          subtitle={`${selectedNotice.scope} · ${selectedNotice.category} · ${selectedNotice.publishedAt}`}
          onClose={() => setSelectedNotice(null)}
          maxWidthClass="max-w-2xl"
          headerActions={
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#C2571A] hover:bg-[#9E4312] text-white rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print</span>
            </button>
          }
          footerActions={
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Print Circular</span>
            </button>
          }
        >
          <div className="p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#0F294A]">{selectedNotice.title}</h3>
            {selectedNotice.titleHi && (
              <p className="text-sm font-medium text-[#475569]">{selectedNotice.titleHi}</p>
            )}
            <p className="text-sm text-[#334155] leading-relaxed border-t border-[#E2E8F0] pt-4">
              {selectedNotice.summary}
            </p>
            <div className="pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B] flex flex-wrap justify-between gap-2">
              <span>Issued by: <strong className="text-[#0F172A]">{selectedNotice.publishedBy}</strong></span>
              <span className="font-mono">Published: {selectedNotice.publishedAt}</span>
            </div>
          </div>
        </ModalDialog>
      )}

      <footer className="bg-[#0F294A] text-[#CBD5E1] py-7 border-t border-[#163A66]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>
            <span className="font-semibold text-white">{t('portalName', language)}</span> · Higher Education Management System (Web & PWA)
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button type="button" onClick={() => navigatePage('institutions')} className="hover:text-white cursor-pointer">
              Universities
            </button>
            <button type="button" onClick={() => navigatePage('eligibility')} className="hover:text-white cursor-pointer">
              Eligibility & Fees
            </button>
            <button type="button" onClick={() => navigatePage('notices')} className="hover:text-white cursor-pointer">
              Circulars
            </button>
            <button type="button" onClick={() => navigatePage('helpdesk')} className="hover:text-white cursor-pointer">
              Track Status
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('roles')}
              className="text-white underline hover:text-[#FDBA74] cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
