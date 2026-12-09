import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Award,
  BookOpen,
  CreditCard,
  Headphones,
  CheckSquare,
  BadgeCheck,
  Building2,
  BarChart3,
  Shield,
  Megaphone,
  LogOut,
  RotateCcw,
  Menu,
  X,
  Globe,
  UserCheck,
  Bell,
  Upload,
  FileSpreadsheet,
  CheckCheck,
  Calendar,
  IndianRupee,
  ArrowRight,
  Search,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { ROLE_LABELS, t } from '../i18n/translations';
import { RoleId } from '../types/portal';
import { PWAInstallButton } from './PWAControls';
import { NotificationCenterView } from './NotificationCenterView';
import { StudentPortalViews } from './student/StudentPortalViews';
import { AdmissionScrutinyView } from './officers/AdmissionScrutinyView';
import { RegistrarApprovalView } from './officers/RegistrarApprovalView';
import { ExamControllerView } from './officers/ExamControllerView';
import { FinanceOfficerView, HelpdeskOperatorView } from './officers/FinanceAndHelpdeskViews';
import { BulkOperationsView } from './admin/BulkOperationsView';
import { ReportGeneratorView } from './admin/ReportGeneratorView';
import {
  AnalyticsDashboardView,
  AuditTrailView,
  MasterGovernanceView,
  NoticesPublisherView,
} from './admin/GovernanceAndAnalyticsViews';
import { DetailRoute, getDetailRouteLabel, InnerDetailPageRouter } from './InnerDetailPages';
import { GlobalSearchModal } from './GlobalSearchModal';
import { ACADEMIC_YEAR_OPTIONS } from '../data/annualLifecycleSeed';
import { formatDateDDMMYYYY } from '../utils/dateFormat';

interface NavItem {
  id: string;
  labelKey: string;
  icon: React.FC<{ className?: string }>;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ROLE_NAV_GROUPS: Record<RoleId, NavGroup[]> = {
  student: [
    {
      title: 'Academics',
      items: [
        { id: 'dashboard', labelKey: 'dashboard', icon: LayoutDashboard },
        { id: 'application', labelKey: 'myApplication', icon: FileText },
        { id: 'merit', labelKey: 'meritAndSeat', icon: Award },
        { id: 'exams', labelKey: 'examinations', icon: BookOpen },
      ],
    },
    {
      title: 'Account & Support',
      items: [
        { id: 'payments', labelKey: 'payments', icon: CreditCard },
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'grievances', labelKey: 'grievances', icon: Headphones },
        { id: 'profile', labelKey: 'profile', icon: UserCheck },
      ],
    },
  ],
  college_admin: [
    {
      title: 'Admissions',
      items: [
        { id: 'scrutiny', labelKey: 'scrutinyQueue', icon: CheckSquare },
        { id: 'merit_engine', labelKey: 'meritEngine', icon: Award },
        { id: 'bulk_ops', labelKey: 'bulkOperations', icon: Upload },
      ],
    },
    {
      title: 'Reports & Alerts',
      items: [
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
      ],
    },
  ],
  admission_officer: [
    {
      title: 'Admissions',
      items: [
        { id: 'scrutiny', labelKey: 'scrutinyQueue', icon: CheckSquare },
        { id: 'merit_engine', labelKey: 'meritEngine', icon: Award },
        { id: 'bulk_ops', labelKey: 'bulkOperations', icon: Upload },
      ],
    },
    {
      title: 'Reports & Alerts',
      items: [
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
      ],
    },
  ],
  registrar: [
    {
      title: 'Registrar Desk',
      items: [
        { id: 'registrar', labelKey: 'registrarApprovals', icon: BadgeCheck },
        { id: 'scrutiny', labelKey: 'scrutinyQueue', icon: CheckSquare },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Alerts & Audit',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  exam_controller: [
    {
      title: 'Examinations',
      items: [
        { id: 'exam_controller', labelKey: 'examController', icon: BookOpen },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Alerts & Audit',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  finance_officer: [
    {
      title: 'Finance & Accounts',
      items: [
        { id: 'finance', labelKey: 'financeDesk', icon: CreditCard },
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Alerts & Audit',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  helpdesk_operator: [
    {
      title: 'Student Support',
      items: [
        { id: 'helpdesk', labelKey: 'helpdeskDesk', icon: Headphones },
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
      ],
    },
    {
      title: 'System',
      items: [
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  university_admin: [
    {
      title: 'Overview',
      items: [
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
        { id: 'bulk_ops', labelKey: 'bulkOperations', icon: Upload },
      ],
    },
    {
      title: 'Governance & Operations',
      items: [
        { id: 'master', labelKey: 'masterGovernance', icon: Building2 },
        { id: 'scrutiny', labelKey: 'scrutinyQueue', icon: CheckSquare },
        { id: 'registrar', labelKey: 'registrarApprovals', icon: BadgeCheck },
      ],
    },
    {
      title: 'Communications',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  department_admin: [
    {
      title: 'Overview & Governance',
      items: [
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'master', labelKey: 'masterGovernance', icon: Building2 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
        { id: 'bulk_ops', labelKey: 'bulkOperations', icon: Upload },
      ],
    },
    {
      title: 'Communications',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
  super_admin: [
    {
      title: 'Overview',
      items: [
        { id: 'analytics', labelKey: 'analyticsReports', icon: BarChart3 },
        { id: 'master', labelKey: 'masterGovernance', icon: Building2 },
        { id: 'reports', labelKey: 'detailedReports', icon: FileSpreadsheet },
        { id: 'bulk_ops', labelKey: 'bulkOperations', icon: Upload },
      ],
    },
    {
      title: 'Operations',
      items: [
        { id: 'scrutiny', labelKey: 'scrutinyQueue', icon: CheckSquare },
        { id: 'registrar', labelKey: 'registrarApprovals', icon: BadgeCheck },
        { id: 'exam_controller', labelKey: 'examController', icon: BookOpen },
        { id: 'finance', labelKey: 'financeDesk', icon: CreditCard },
        { id: 'helpdesk', labelKey: 'helpdeskDesk', icon: Headphones },
      ],
    },
    {
      title: 'System & Audit',
      items: [
        { id: 'notifications', labelKey: 'notificationsCenter', icon: Bell },
        { id: 'notices', labelKey: 'noticesBoard', icon: Megaphone },
        { id: 'audit', labelKey: 'auditTrail', icon: Shield },
      ],
    },
  ],
};

const ALL_ROLES: RoleId[] = [
  'student',
  'college_admin',
  'admission_officer',
  'registrar',
  'exam_controller',
  'finance_officer',
  'helpdesk_operator',
  'university_admin',
  'department_admin',
  'super_admin',
];

export const WorkspaceShell: React.FC<{ onOpenStudentApp?: () => void }> = ({ onOpenStudentApp }) => {
  const {
    state,
    currentUser,
    language,
    setLanguage,
    loginAsRole,
    logout,
    resetDemoData,
    getVisibleNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    selectedSessionId,
    setSelectedSessionId,
  } = usePortal();
  const role = currentUser?.role ?? 'student';
  const navGroups = ROLE_NAV_GROUPS[role];
  const navItems = useMemo(() => navGroups.flatMap((g) => g.items), [navGroups]);
  const [activeNav, setActiveNav] = useState<string>(navItems[0].id);
  const [detailStack, setDetailStack] = useState<DetailRoute[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [drawerBucket, setDrawerBucket] = useState<'ALL' | 'DATES' | 'EXAM' | 'ADMIN'>('ALL');

  useEffect(() => {
    setActiveNav(ROLE_NAV_GROUPS[role][0].items[0].id);
    setDetailStack([]);
    setNotifDrawerOpen(false);
    setSearchModalOpen(false);
    setDrawerBucket('ALL');
  }, [role]);

  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  const pushDetail = (route: DetailRoute) => {
    setDetailStack((prev) => {
      const last = prev[prev.length - 1];
      if (last && JSON.stringify(last) === JSON.stringify(route)) return prev;
      return [...prev, route];
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const popDetail = () => {
    setDetailStack((prev) => prev.slice(0, -1));
  };

  const jumpDetailStack = (index: number) => {
    setDetailStack((prev) => prev.slice(0, index + 1));
  };

  const clearDetailStack = () => {
    setDetailStack([]);
  };

  const selectNav = (navId: string) => {
    setActiveNav(navId);
    setDetailStack([]);
  };

  const uid = currentUser?.id ?? '';
  const visibleNotifications = getVisibleNotifications();
  const drawerFilteredNotifications = useMemo(() => {
    return visibleNotifications.filter((n) => {
      if (drawerBucket === 'DATES') return n.category === 'Important Dates' || Boolean(n.dueDate);
      if (drawerBucket === 'EXAM') return n.category === 'Examination';
      if (drawerBucket === 'ADMIN') {
        return ['Document Verification', 'Admin Notice', 'Admission', 'Merit & Seat'].includes(n.category);
      }
      return true;
    });
  }, [visibleNotifications, drawerBucket]);
  const unreadCount = useMemo(
    () => visibleNotifications.filter((n) => !n.readByUserIds.includes(uid)).length,
    [visibleNotifications, uid]
  );

  const navigateSafe = (targetId: string) => {
    const allowed = navItems.some((item) => item.id === targetId);
    setActiveNav(allowed ? targetId : navItems[0].id);
    setDetailStack([]);
  };

  const currentNavObj = navItems.find((n) => n.id === activeNav) ?? navItems[0];
  const activeDetail = detailStack.length > 0 ? detailStack[detailStack.length - 1] : null;

  const renderMainContent = () => {
    if (activeDetail) {
      return (
        <InnerDetailPageRouter
          route={activeDetail}
          stack={detailStack}
          rootLabel={t(currentNavObj.labelKey, language)}
          onNavigateDetail={pushDetail}
          onBack={popDetail}
          onJumpStack={jumpDetailStack}
          onCloseAll={clearDetailStack}
        />
      );
    }
    if (activeNav === 'notifications') {
      return <NotificationCenterView onNavigate={navigateSafe} />;
    }
    if (role === 'student') {
      return <StudentPortalViews activeSection={activeNav} onNavigate={navigateSafe} />;
    }
    switch (activeNav) {
      case 'scrutiny':
        return <AdmissionScrutinyView key="scrutiny" defaultTab="scrutiny" onOpenDetail={pushDetail} />;
      case 'merit_engine':
        return <AdmissionScrutinyView key="merit" defaultTab="merit" onOpenDetail={pushDetail} />;
      case 'bulk_ops':
        return <BulkOperationsView />;
      case 'reports':
        return <ReportGeneratorView />;
      case 'registrar':
        return <RegistrarApprovalView onOpenDetail={pushDetail} />;
      case 'exam_controller':
        return <ExamControllerView onOpenDetail={pushDetail} />;
      case 'finance':
        return <FinanceOfficerView onOpenDetail={pushDetail} />;
      case 'helpdesk':
        return <HelpdeskOperatorView onOpenDetail={pushDetail} />;
      case 'master':
        return <MasterGovernanceView onOpenDetail={pushDetail} />;
      case 'notices':
        return <NoticesPublisherView />;
      case 'audit':
        return <AuditTrailView />;
      case 'analytics':
      default:
        return <AnalyticsDashboardView onOpenDetail={pushDetail} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0F172A] flex">
      {/* Desktop Fixed Sidebar (256px) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[256px] lg:fixed lg:inset-y-0 bg-[#0F294A] text-white border-r border-[#163A66]">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <div className="min-w-0">
            <span className="block text-[15px] font-semibold tracking-tight truncate" style={{ fontFamily: 'var(--font-display)' }}>
              {t('portalName', language)}
            </span>
            <span className="mt-1 block h-0.5 w-8 rounded-full bg-[#E8A06A]" />
          </div>
        </div>

        <div className="px-5 py-3.5 border-b border-white/10">
          <div className="text-[11px] text-[#94A3B8] font-medium truncate">{ROLE_LABELS[role][language]}</div>
          <div className="text-[13px] font-semibold text-white truncate mt-0.5">{currentUser?.name}</div>
          <div className="text-[11px] font-mono text-[#FDBA74]/90 truncate mt-0.5">
            {currentUser?.collegeId ?? currentUser?.universityId ?? currentUser?.studentId ?? 'State-Wide Scope'}
          </div>
        </div>

        <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-4">
          {navGroups.map((group, gi) => (
            <div key={group.title} className={gi > 0 ? 'pt-2 border-t border-white/10' : ''}>
              <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id && !activeDetail;
                  const showBadge = item.id === 'notifications' && unreadCount > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectNav(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-[13px] leading-5 transition-colors cursor-pointer ${
                        active
                          ? 'bg-white text-[#0F294A] font-semibold'
                          : 'text-[#CBD5E1] font-medium hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C2571A]' : 'text-white/70'}`} />
                        <span className="truncate">{t(item.labelKey, language)}</span>
                      </span>
                      {showBadge && (
                        <span
                          className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            active ? 'bg-[#C2571A] text-white' : 'bg-[#C2571A]/90 text-white'
                          }`}
                        >
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-[#0C213C]/60">
          <div>
            <label className="block text-[10px] uppercase tracking-wider font-semibold text-white/50 px-1 mb-1">
              {t('switchRole', language)}
            </label>
            <select
              value={role}
              onChange={(e) => loginAsRole(e.target.value as RoleId)}
              aria-label="Switch stakeholder role"
              className="w-full rounded-md bg-[#163A66] border border-white/15 px-2.5 py-2 text-xs text-white focus:outline-none cursor-pointer"
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r} className="bg-[#0F294A] text-white">
                  {ROLE_LABELS[r][language]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={resetDemoData}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#CBD5E1] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium text-[#FCA5A5] hover:bg-white/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('signOut', language)}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Workspace navigation menu">
          <div className="fixed inset-0 bg-[#091B33]/65" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 w-80 max-w-[88vw] bg-[#0F294A] text-white flex flex-col h-full shadow-2xl">
            <div className="h-14 px-4 flex items-center justify-between border-b border-white/15 shrink-0">
              <span className="text-sm font-bold truncate">{t('portalName', language)}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 cursor-pointer"
                aria-label="Close navigation menu"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 border-b border-white/10 space-y-2 shrink-0">
              <div className="text-[11px] text-[#94A3B8]">{ROLE_LABELS[role][language]}</div>
              <div className="text-xs font-semibold truncate">{currentUser?.name}</div>
              <select
                value={role}
                onChange={(e) => {
                  loginAsRole(e.target.value as RoleId);
                  setMobileMenuOpen(false);
                }}
                aria-label="Switch stakeholder role"
                className="w-full min-h-[40px] rounded bg-[#163A66] border border-white/20 px-2.5 py-2 text-xs text-white"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r} className="bg-[#0F294A]">
                    {ROLE_LABELS[r][language]}
                  </option>
                ))}
              </select>
            </div>
            <nav className="flex-1 p-3 space-y-4 overflow-y-auto overscroll-contain">
              {navGroups.map((group, gi) => (
                <div key={group.title} className={gi > 0 ? 'pt-2.5 border-t border-white/10' : ''}>
                  <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">
                    {group.title}
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeNav === item.id && !activeDetail;
                      const showBadge = item.id === 'notifications' && unreadCount > 0;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            selectNav(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-xs font-medium min-h-[42px] cursor-pointer ${
                            active ? 'bg-white text-[#0F294A] font-semibold' : 'text-[#CBD5E1] hover:bg-white/10'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C2571A]' : 'text-white/70'}`} />
                            <span className="truncate">{t(item.labelKey, language)}</span>
                          </span>
                          {showBadge && (
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#C2571A] text-white">
                              {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="p-3 border-t border-white/15 space-y-2 shrink-0">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setMobileMenuOpen(false);
                  }}
                  className="flex-1 min-h-[42px] py-2 text-xs font-medium text-[#CBD5E1] bg-white/10 hover:bg-white/15 rounded cursor-pointer"
                >
                  Reset Data
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  className="flex-1 min-h-[42px] py-2 text-xs font-semibold text-[#FCA5A5] bg-white/10 hover:bg-white/15 rounded cursor-pointer"
                >
                  {t('signOut', language)}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full min-h-[44px] py-2.5 text-xs font-semibold text-[#0F294A] bg-white hover:bg-[#EEF4FA] rounded-md cursor-pointer"
              >
                Close Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-[256px] flex flex-col min-w-0">
        {/* Clean Contextual Top Bar with Properly Placed Global Search */}
        <header className="no-print sticky top-0 z-30 h-14 lg:h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#0F294A] min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-[#64748B] truncate hidden xl:inline">{ROLE_LABELS[role][language]}</span>
              <span className="text-[#CBD5E1] hidden xl:inline">/</span>
              {activeDetail ? (
                <>
                  <button
                    type="button"
                    onClick={clearDetailStack}
                    className="text-[#475569] hover:text-[#0F294A] hover:underline truncate cursor-pointer"
                  >
                    {t(currentNavObj.labelKey, language)}
                  </button>
                  <span className="text-[#CBD5E1]">/</span>
                  <span className="font-semibold text-[#0F294A] truncate">
                    {getDetailRouteLabel(activeDetail, state)}
                  </span>
                </>
              ) : (
                <span className="font-semibold text-[#0F294A] truncate">{t(currentNavObj.labelKey, language)}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Global Academic Year Selector */}
            <label
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-md border border-[#CBD5E1] bg-white hover:border-[#0F294A]/40 transition-colors"
              title="Switch active academic year"
            >
              <Calendar className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
              <span className="hidden xl:inline text-[11px] font-semibold text-[#475569] uppercase tracking-wide">
                Year
              </span>
              <select
                aria-label="Global academic year"
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="max-w-[5.5rem] bg-transparent border-0 p-0 text-[13px] font-mono font-semibold text-[#0F294A] focus:outline-none cursor-pointer"
              >
                {ACADEMIC_YEAR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} title={opt.label}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </label>

            {/* Global Search Trigger — Full bar on md+, crisp icon on mobile */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Global search (Ctrl+K)"
              title="Global Search (Ctrl+K)"
              className="hidden md:inline-flex items-center justify-between gap-3 h-9 w-48 lg:w-56 px-3 rounded-md border border-[#CBD5E1] bg-white hover:border-[#0F294A]/40 text-[13px] text-[#64748B] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
                <span className="truncate">Search students, APAAR, institutes...</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold text-[#64748B] bg-white border border-[#E2E8F0] rounded shrink-0">
                ⌘K
              </kbd>
            </button>
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              aria-label="Open global search"
              title="Global Search"
              className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setNotifDrawerOpen(true)}
              aria-label={`Open notifications (${unreadCount} unread)`}
              title="Notifications"
              className="relative h-9 w-9 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-sm bg-[#C2571A] text-white text-[10px] font-mono font-bold flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
            {onOpenStudentApp && (
              <button
                type="button"
                onClick={onOpenStudentApp}
                className="hidden xl:inline-flex items-center h-9 px-3 rounded-md border border-[#0F294A] text-[13px] font-semibold text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
              >
                Student App
              </button>
            )}
            <div className="inline-flex items-center rounded-md border border-[#CBD5E1] bg-[#F7F8FA] p-0.5">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded cursor-pointer ${
                  language === 'en' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                }`}
              >
                <Globe className="w-3 h-3" />
                <span>EN</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('hi')}
                className={`px-2 py-1 text-xs font-semibold rounded cursor-pointer ${
                  language === 'hi' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                }`}
              >
                हिंदी
              </button>
            </div>
            <PWAInstallButton label={t('installApp', language)} compact />
          </div>
        </header>

        {/* Global Search Modal */}
        <GlobalSearchModal
          open={searchModalOpen}
          onClose={() => setSearchModalOpen(false)}
          onSelectDetail={pushDetail}
          onNavigateSection={navigateSafe}
        />

        {/* Slide-Over Notification Drawer with Dual Close Controls */}
        {notifDrawerOpen && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Notifications drawer">
            <div className="fixed inset-0 bg-[#091B33]/55" onClick={() => setNotifDrawerOpen(false)} />
            <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-[#E2E8F0]">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#0F294A] text-white flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Bell className="w-4 h-4 text-[#FDBA74] shrink-0" />
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold truncate">Notifications & Alerts</h2>
                    <div className="text-[11px] text-[#CBD5E1] font-mono">
                      {unreadCount} unread · {visibleNotifications.length} active
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  aria-label="Close notifications drawer"
                  title="Close"
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] space-y-2 shrink-0 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#475569] font-medium">Filter Priority Alerts</span>
                  <button
                    type="button"
                    disabled={unreadCount === 0}
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[#0F294A] font-semibold hover:underline disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark All Read</span>
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1 p-0.5 rounded bg-[#EEF2F6]">
                  {(
                    [
                      { id: 'ALL', label: 'All' },
                      { id: 'DATES', label: 'Dates' },
                      { id: 'EXAM', label: 'Exam' },
                      { id: 'ADMIN', label: 'Admin' },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setDrawerBucket(b.id)}
                      className={`min-h-[30px] px-2 py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        drawerBucket === b.id ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#E2E8F0]">
                {drawerFilteredNotifications.slice(0, 12).map((item) => {
                  const isRead = item.readByUserIds.includes(uid);
                  const isDocReject = item.category === 'Document Verification' && item.priority === 'Urgent';
                  return (
                    <div
                      key={item.id}
                      className={`p-4 space-y-2 transition-colors ${
                        isDocReject ? 'bg-[#FEF2F2]/60' : isRead ? 'bg-white' : 'bg-[#F8FBFF]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span
                          className={`font-bold ${
                            item.priority === 'Urgent'
                              ? 'text-[#B91C1C]'
                              : item.priority === 'Action Required'
                                ? 'text-[#C2571A]'
                                : 'text-[#0F294A]'
                          }`}
                        >
                          {item.priority} · {item.category}
                        </span>
                        <span className="font-mono text-[#64748B] tabular-nums">{formatDateDDMMYYYY(item.createdAt)}</span>
                      </div>
                      <div className="text-xs font-bold text-[#0F172A] leading-snug">{item.title}</div>
                      <p className="text-xs text-[#475569] leading-relaxed">{item.message}</p>

                      {(item.dueDate || item.subjectOrCourse || typeof item.feeAmount === 'number') && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
                          {item.dueDate && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#F59E0B]/35 text-[#92400E] font-mono font-semibold">
                              <Calendar className="w-3 h-3 text-[#C2571A]" />
                              {formatDateDDMMYYYY(item.dueDate)}
                            </span>
                          )}
                          {item.subjectOrCourse && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF4FA] border border-[#0F294A]/15 text-[#0F294A] font-medium">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[200px]">{item.subjectOrCourse}</span>
                            </span>
                          )}
                          {typeof item.feeAmount === 'number' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#15803D]/25 text-[#166534] font-mono font-bold">
                              <IndianRupee className="w-3 h-3" />
                              INR {item.feeAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        {item.actionNav && (
                          <button
                            type="button"
                            onClick={() => {
                              markNotificationRead(item.id);
                              navigateSafe(item.actionNav!);
                              setNotifDrawerOpen(false);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F294A] hover:text-[#C2571A] cursor-pointer"
                          >
                            <span>Open Section</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        )}
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => markNotificationRead(item.id)}
                            className="text-[11px] font-medium text-[#64748B] hover:text-[#0F294A] cursor-pointer ml-auto"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {drawerFilteredNotifications.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#64748B]">No alerts in this category.</div>
                )}
              </div>

              <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    selectNav('notifications');
                    setNotifDrawerOpen(false);
                  }}
                  className="flex-1 min-h-[42px] px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Open Notification Center
                </button>
                <button
                  type="button"
                  onClick={() => setNotifDrawerOpen(false)}
                  className="min-h-[42px] px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-10">
          {renderMainContent()}
        </main>

        {/* Compact Mobile Bottom Tab Bar (Thumb-Zone Navigation, <= 56px height) */}
        <nav
          aria-label="Mobile quick navigation"
          className={`no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-white/95 backdrop-blur-md border-t border-[#E2E8F0] grid ${
            navItems.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {(navItems.length > 4 ? navItems.slice(0, 3) : navItems).map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectNav(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] cursor-pointer ${
                  active ? 'text-[#0F294A] font-semibold' : 'text-[#64748B]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#C2571A]' : ''}`} />
                <span className="truncate max-w-[76px]">{t(item.labelKey, language)}</span>
              </button>
            );
          })}
          {navItems.length > 4 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium min-h-[44px] cursor-pointer ${
                navItems.slice(3).some((n) => n.id === activeNav) ? 'text-[#0F294A] font-semibold' : 'text-[#64748B]'
              }`}
              aria-label="Open all menu items"
            >
              <Menu
                className={`w-4 h-4 ${
                  navItems.slice(3).some((n) => n.id === activeNav) ? 'text-[#C2571A]' : ''
                }`}
              />
              <span>More ({navItems.length - 3})</span>
            </button>
          )}
        </nav>
      </div>
    </div>
  );
};
