import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Download,
  Printer,
  Plus,
  Megaphone,
  Shield,
  FileSpreadsheet,
  Users,
  CheckCircle2,
  Building2,
  IndianRupee,
  Search,
  Eye,
  BarChart3,
  PieChart as PieChartIcon,
  User,
  Calendar,
  History,
  CheckSquare,
  XCircle,
  Sparkles,
  BookOpen,
  LayoutGrid,
  List,
  X,
  Pencil,
  Power,
  FileText,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { ROLE_LABELS } from '../../i18n/translations';
import { StatusText } from '../StatusText';
import { PaginationBar } from '../PaginationBar';
import { DetailRoute } from '../InnerDetailPages';
import { InstitutionLogo } from '../InstitutionCrestAndApaar';
import { StudentAvatar } from '../StudentAvatar';
import { evaluateStudentEligibility, resolveEligibilityRule } from '../../utils/eligibilityValidator';
import { formatDateDDMMYYYY } from '../../utils/dateFormat';
import { ACADEMIC_YEAR_OPTIONS, formatSessionShort } from '../../data/annualLifecycleSeed';
import {
  AcademicSession,
  College,
  Course,
  EligibilityRule,
  MasterChangeRequest,
  NoticeCircular,
  StudentProfile,
  University,
  UserAccount,
} from '../../types/portal';

const ActionIconButton: React.FC<{
  onClick: () => void;
  title: string;
  tone?: 'navy' | 'edit' | 'approve' | 'powerActive' | 'powerInactive' | 'neutral';
  children: React.ReactNode;
}> = ({ onClick, title, tone = 'neutral', children }) => {
  const toneClass =
    tone === 'navy'
      ? 'border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white'
      : tone === 'edit'
        ? 'border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#FFF7ED] hover:border-[#C2571A]/40 hover:text-[#C2571A]'
        : tone === 'approve'
          ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white'
          : tone === 'powerActive'
            ? 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#B91C1C]'
            : tone === 'powerInactive'
              ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white'
              : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]';
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`h-8 w-8 inline-flex items-center justify-center rounded-md border transition-colors cursor-pointer shrink-0 ${toneClass}`}
    >
      {children}
    </button>
  );
};

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const STATUS_CHART_COLORS: Record<string, { label: string; color: string }> = {
  registered: { label: 'Registered', color: '#15803D' },
  admission_confirmed: { label: 'Confirmed', color: '#0F766E' },
  merit_selected: { label: 'Merit Selected', color: '#2563EB' },
  eligible: { label: 'Eligible', color: '#0F294A' },
  under_scrutiny: { label: 'Under Scrutiny', color: '#C2571A' },
  submitted: { label: 'Submitted', color: '#D97706' },
  correction_required: { label: 'Correction Req.', color: '#B45309' },
  rejected: { label: 'Rejected', color: '#B91C1C' },
};

const CATEGORY_COLORS: Record<string, string> = {
  General: '#0F294A',
  OBC: '#C2571A',
  SC: '#15803D',
  ST: '#2563EB',
  EWS: '#7C3AED',
};

interface DetailNavProps {
  onOpenDetail?: (route: DetailRoute) => void;
}

export const AnalyticsDashboardView: React.FC<DetailNavProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    notify,
    selectedSessionId,
    setSelectedSessionId,
    getCourseSeatsForSession,
  } = usePortal();
  const [uniFilter, setUniFilter] = useState<string>(currentUser?.universityId ?? 'ALL');
  const [courseFilter, setCourseFilter] = useState<string>('ALL');

  // Paginated Student & Application Directory controls
  const [dirSearch, setDirSearch] = useState('');
  const [dirStatus, setDirStatus] = useState<string>('ALL');
  const [dirCategory, setDirCategory] = useState<string>('ALL');
  const [dirPage, setDirPage] = useState(1);
  const [dirPageSize, setDirPageSize] = useState(10);

  // Sync university/course filter cleanly whenever stakeholder role or academic year changes
  useEffect(() => {
    setUniFilter(currentUser?.universityId ?? 'ALL');
    setCourseFilter('ALL');
    setDirPage(1);
  }, [currentUser?.id, currentUser?.universityId, selectedSessionId]);

  const targetSessionForSeats = selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId;

  const scopedApps = useMemo(() => {
    return state.applications.filter((a) => {
      if (selectedSessionId !== 'ALL' && a.sessionId !== selectedSessionId) return false;
      const uid = a.allottedUniversityId ?? a.preferences[0]?.universityId;
      const cid = a.allottedCollegeId ?? a.preferences[0]?.collegeId;
      const crsid = a.allottedCourseId ?? a.preferences[0]?.courseId;
      if (currentUser?.collegeId && cid !== currentUser.collegeId) return false;
      if (currentUser?.universityId && uid !== currentUser.universityId) return false;
      if (uniFilter !== 'ALL' && uid !== uniFilter) return false;
      if (courseFilter !== 'ALL' && crsid !== courseFilter) return false;
      return true;
    });
  }, [state.applications, currentUser, uniFilter, courseFilter, selectedSessionId]);

  const scopedCourses = useMemo(() => {
    return state.courses.filter((c) => {
      if (currentUser?.collegeId && c.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && c.universityId !== currentUser.universityId) return false;
      if (uniFilter !== 'ALL' && c.universityId !== uniFilter) return false;
      if (courseFilter !== 'ALL' && c.id !== courseFilter) return false;
      return true;
    });
  }, [state.courses, currentUser, uniFilter, courseFilter]);

  const scopedPayments = useMemo(() => {
    return state.payments.filter((p) => {
      if (selectedSessionId !== 'ALL' && (p.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (currentUser?.collegeId && p.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && p.universityId !== currentUser.universityId) return false;
      if (uniFilter !== 'ALL' && p.universityId !== uniFilter) return false;
      return true;
    });
  }, [state.payments, currentUser, uniFilter, selectedSessionId]);

  const scopedGrievances = useMemo(() => {
    return state.grievances.filter((g) => {
      if (currentUser?.collegeId && g.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && g.universityId !== currentUser.universityId) return false;
      if (uniFilter !== 'ALL' && g.universityId !== uniFilter) return false;
      return true;
    });
  }, [state.grievances, currentUser, uniFilter]);

  const cohortBreakdown = useMemo(() => {
    const relevantStudents = state.students.filter((s) => {
      if (selectedSessionId === 'ALL') return true;
      return (s.currentSessionId ?? 'SES-2026-27') === selectedSessionId || s.admissionSessionId === selectedSessionId;
    });
    const freshCount = relevantStudents.filter((s) => (s.cohortType ?? 'Fresh Intake') === 'Fresh Intake').length;
    const promotedCount = relevantStudents.filter((s) => s.cohortType === 'Promoted Senior').length;
    const promotionsInYear = (state.progressions ?? []).filter(
      (pr) => selectedSessionId === 'ALL' || pr.toSessionId === selectedSessionId || pr.fromSessionId === selectedSessionId
    ).length;
    return { freshCount, promotedCount, promotionsInYear };
  }, [state.students, state.progressions, selectedSessionId]);

  const sessionNotices = useMemo(() => {
    return state.notices
      .filter((n) => selectedSessionId === 'ALL' || (n.sessionId ?? 'SES-2026-27') === selectedSessionId)
      .slice(0, 3);
  }, [state.notices, selectedSessionId]);

  const uniqueStudentCount = useMemo(
    () => new Set(scopedApps.map((a) => a.studentId)).size,
    [scopedApps]
  );

  const confirmedOrRegisteredCount = useMemo(
    () => scopedApps.filter((a) => a.status === 'registered' || a.status === 'admission_confirmed').length,
    [scopedApps]
  );

  const verifiedRevenue = useMemo(
    () => scopedPayments.filter((p) => p.status === 'Verified').reduce((sum, p) => sum + p.amount, 0),
    [scopedPayments]
  );

  const totalCapacity = scopedCourses.reduce(
    (s, c) => s + getCourseSeatsForSession(c.id, targetSessionForSeats).totalSeats,
    0
  );
  const totalFilled = scopedCourses.reduce((s, c) => s + c.filledSeats, 0);
  const seatFillPct = totalCapacity > 0 ? Math.round((totalFilled / totalCapacity) * 100) : 0;

  // Chart 1: Grouped Bar Graph — by University (State-wide) or by College/Programme (Institute-scoped)
  const institutionBarData = useMemo(() => {
    const isCollegeScoped = Boolean(currentUser?.collegeId);
    const isUniScoped = Boolean(currentUser?.universityId) || uniFilter !== 'ALL';

    if (isCollegeScoped) {
      return scopedCourses.map((crs) => {
        const apps = scopedApps.filter((a) => (a.allottedCourseId ?? a.preferences[0]?.courseId) === crs.id);
        return {
          name: crs.code,
          fullName: crs.name,
          Applications: apps.length,
          'Eligible / Merit': apps.filter((a) => ['eligible', 'merit_selected'].includes(a.status)).length,
          'Confirmed / Reg.': apps.filter((a) => ['admission_confirmed', 'registered'].includes(a.status)).length,
        };
      });
    }

    if (isUniScoped) {
      const targetUni = currentUser?.universityId ?? uniFilter;
      const cols = state.colleges.filter((c) => c.universityId === targetUni);
      return cols.map((col) => {
        const apps = scopedApps.filter((a) => (a.allottedCollegeId ?? a.preferences[0]?.collegeId) === col.id);
        return {
          name: col.code,
          fullName: col.name,
          Applications: apps.length,
          'Eligible / Merit': apps.filter((a) => ['eligible', 'merit_selected'].includes(a.status)).length,
          'Confirmed / Reg.': apps.filter((a) => ['admission_confirmed', 'registered'].includes(a.status)).length,
        };
      });
    }

    return state.universities.map((uni) => {
      const apps = scopedApps.filter((a) => (a.allottedUniversityId ?? a.preferences[0]?.universityId) === uni.id);
      return {
        name: uni.code,
        fullName: uni.name,
        Applications: apps.length,
        'Eligible / Merit': apps.filter((a) => ['eligible', 'merit_selected'].includes(a.status)).length,
        'Confirmed / Reg.': apps.filter((a) => ['admission_confirmed', 'registered'].includes(a.status)).length,
      };
    });
  }, [currentUser, uniFilter, state.universities, state.colleges, scopedCourses, scopedApps]);

  // Chart 2: Donut Chart — Application Lifecycle Status Funnel
  const statusDonutData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of scopedApps) {
      counts[a.status] = (counts[a.status] ?? 0) + 1;
    }
    return Object.entries(STATUS_CHART_COLORS)
      .map(([key, meta]) => ({
        key,
        name: meta.label,
        value: counts[key] ?? 0,
        color: meta.color,
      }))
      .filter((d) => d.value > 0);
  }, [scopedApps]);

  // Chart 3: Pie Chart — Policy-Approved Reservation Category Distribution
  const categoryPieData = useMemo(() => {
    const order = ['General', 'OBC', 'SC', 'ST', 'EWS'];
    const map: Record<string, number> = { General: 0, OBC: 0, SC: 0, ST: 0, EWS: 0 };
    for (const a of scopedApps) {
      map[a.category] = (map[a.category] ?? 0) + 1;
    }
    return order
      .map((cat) => ({
        name: cat,
        value: map[cat] ?? 0,
        color: CATEGORY_COLORS[cat] ?? '#0F294A',
      }))
      .filter((d) => d.value > 0);
  }, [scopedApps]);

  // Chart 4: Horizontal Stacked Bar Graph — Programme-Wise Seat Occupancy (Year-Aware)
  const seatOccupancyData = useMemo(() => {
    return scopedCourses.slice(0, 8).map((crs) => {
      const seatInfo = getCourseSeatsForSession(crs.id, targetSessionForSeats);
      const open = Math.max(0, seatInfo.totalSeats - crs.filledSeats);
      return {
        name: crs.name.length > 26 ? `${crs.name.slice(0, 24)}…` : crs.name,
        fullName: crs.name,
        Filled: crs.filledSeats,
        Available: open,
        total: seatInfo.totalSeats,
      };
    });
  }, [scopedCourses, getCourseSeatsForSession, targetSessionForSeats]);

  // Filtered & Paginated Student Directory
  const filteredDirectory = useMemo(() => {
    const q = dirSearch.trim().toLowerCase();
    return scopedApps.filter((app) => {
      if (dirStatus !== 'ALL' && app.status !== dirStatus) return false;
      if (dirCategory !== 'ALL' && app.category !== dirCategory) return false;
      if (!q) return true;
      const stu = state.students.find((s) => s.id === app.studentId);
      return (
        app.id.toLowerCase().includes(q) ||
        app.studentName.toLowerCase().includes(q) ||
        app.studentId.toLowerCase().includes(q) ||
        (app.registrationNumber?.toLowerCase().includes(q) ?? false) ||
        (stu?.district.toLowerCase().includes(q) ?? false) ||
        (stu?.apaarId?.toLowerCase().includes(q) ?? false) ||
        (stu?.apaarId?.replace(/-/g, '').includes(q.replace(/-/g, '')) ?? false) ||
        (stu?.abcId.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedApps, state.students, dirSearch, dirStatus, dirCategory]);

  const safeDirPage = Math.min(dirPage, Math.max(1, Math.ceil(filteredDirectory.length / dirPageSize)));
  const pagedDirectory = useMemo(
    () => filteredDirectory.slice((safeDirPage - 1) * dirPageSize, safeDirPage * dirPageSize),
    [filteredDirectory, safeDirPage, dirPageSize]
  );

  const scopeBadgeText = useMemo(() => {
    if (currentUser?.collegeId) {
      const col = state.colleges.find((c) => c.id === currentUser.collegeId);
      return `Institute View: ${col?.name ?? currentUser.collegeId}`;
    }
    if (currentUser?.universityId) {
      const uni = state.universities.find((u) => u.id === currentUser.universityId);
      return `University View: ${uni?.name ?? currentUser.universityId}`;
    }
    if (uniFilter !== 'ALL') {
      const uni = state.universities.find((u) => u.id === uniFilter);
      return `Filtered View: ${uni?.name ?? uniFilter}`;
    }
    return 'State-Wide Consolidated View (All Participating Universities)';
  }, [currentUser, uniFilter, state.colleges, state.universities]);

  const handleExportApplicationsCsv = () => {
    downloadCsv(
      `chancellor_portal_admissions_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Application ID', 'Student ID', 'Student Name', 'Category', 'Stream', 'Marks %', 'Payment Status', 'Status', 'Registration No'],
      scopedApps.map((a) => [
        a.id,
        a.studentId,
        a.studentName,
        a.category,
        a.stream,
        a.percentageMarks,
        a.paymentStatus,
        a.status,
        a.registrationNumber ?? '-',
      ])
    );
    notify('Exported reconciled CSV report with generation timestamp.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Global Scope Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono font-semibold text-[#C2571A] uppercase tracking-wide">
            {scopeBadgeText}
          </div>
          <h2 className="text-xl font-bold text-[#0F294A] mt-0.5">
            Administrator & Institute Analytics Dashboard
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Live multi-university figures reconciled against tenant records (SRS TC-012) · AY {formatSessionShort(selectedSessionId)}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <select
            value={selectedSessionId}
            onChange={(e) => {
              setSelectedSessionId(e.target.value);
              setDirPage(1);
            }}
            aria-label="Filter analytics by Academic Year"
            className="min-h-[38px] rounded border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-1.5 text-xs font-mono font-semibold text-[#0F294A]"
          >
            {ACADEMIC_YEAR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.shortLabel}
              </option>
            ))}
          </select>
          {!currentUser?.universityId && !currentUser?.collegeId && (
            <select
              value={uniFilter}
              onChange={(e) => {
                setUniFilter(e.target.value);
                setCourseFilter('ALL');
                setDirPage(1);
              }}
              className="min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
            >
              <option value="ALL">All Universities (State-Wide)</option>
              {state.universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          )}
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setDirPage(1);
            }}
            className="min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A]"
          >
            <option value="ALL">All Programmes</option>
            {state.courses
              .filter((c) => {
                if (currentUser?.collegeId && c.collegeId !== currentUser.collegeId) return false;
                if (currentUser?.universityId && c.universityId !== currentUser.universityId) return false;
                if (uniFilter !== 'ALL' && c.universityId !== uniFilter) return false;
                return true;
              })
              .map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
          </select>
          <button
            type="button"
            onClick={handleExportApplicationsCsv}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Annual Cohort Mix & Active Academic Year Notices Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-lg border border-[#CBD5E1] bg-white p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F294A] uppercase tracking-wide">
              Cohort Composition · AY {formatSessionShort(selectedSessionId)}
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#C2571A]">Annual Lifecycle</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
              <div className="text-[10px] font-semibold uppercase text-[#64748B]">Fresh Intake</div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#0F294A] mt-0.5">
                {cohortBreakdown.freshCount}
              </div>
            </div>
            <div className="rounded border border-[#BBF7D0] bg-[#F0FDF4] p-2.5">
              <div className="text-[10px] font-semibold uppercase text-[#166534]">Promoted Seniors</div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#15803D] mt-0.5">
                {cohortBreakdown.promotedCount}
              </div>
            </div>
            <div className="rounded border border-[#FED7AA] bg-[#FFF7ED] p-2.5">
              <div className="text-[10px] font-semibold uppercase text-[#9A3412]">Progressions</div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#C2571A] mt-0.5">
                {cohortBreakdown.promotionsInYear}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-lg border border-[#CBD5E1] bg-white p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0F294A] uppercase tracking-wide inline-flex items-center gap-1.5">
              <Megaphone className="w-3.5 h-3.5 text-[#C2571A]" />
              <span>Active Circulars & Notices · AY {formatSessionShort(selectedSessionId)}</span>
            </span>
            <span className="font-mono text-[11px] text-[#64748B]">{sessionNotices.length} highlighted</span>
          </div>
          {sessionNotices.length === 0 ? (
            <div className="text-xs text-[#64748B] py-2">No notices published for this academic year yet.</div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {sessionNotices.map((n) => (
                <div key={n.id} className="py-1.5 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] truncate">{n.title}</div>
                    <div className="text-[11px] text-[#64748B] font-mono">
                      {n.category} · Audience: {n.targetAudience ?? 'All'}
                      {n.dueDate ? ` · Due ${formatDateDDMMYYYY(n.dueDate)}` : ''}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B] shrink-0 tabular-nums">
                    {formatDateDDMMYYYY(n.publishedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 4-Column Reconciled Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
            <span>Student Applications</span>
            <Users className="w-4 h-4 text-[#0F294A]" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#0F294A]">{scopedApps.length}</div>
          <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-1.5">
            {uniqueStudentCount} unique students · {scopedApps.filter((a) => a.status === 'eligible').length} eligible
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
            <span>Confirmed & Registered</span>
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#15803D]">
            {confirmedOrRegisteredCount}
          </div>
          <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-1.5">
            {scopedApps.length > 0 ? Math.round((confirmedOrRegisteredCount / scopedApps.length) * 100) : 0}% conversion ·{' '}
            {scopedApps.filter((a) => a.status === 'registered').length} reg. issued
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
            <span>Seat Utilization</span>
            <Building2 className="w-4 h-4 text-[#C2571A]" />
          </div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#C2571A]">{seatFillPct}%</div>
          <div className="text-[11px] text-[#64748B] font-mono tabular-nums mt-1.5">
            {totalFilled} filled / {totalCapacity} sanctioned seats
          </div>
        </div>

        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
            <span>Verified Fee Collection</span>
            <IndianRupee className="w-4 h-4 text-[#15803D]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
            INR {verifiedRevenue.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1.5 flex items-center justify-between">
            <span>{scopedPayments.length} txns</span>
            <span className="text-[#B91C1C] font-medium">
              {scopedGrievances.filter((g) => g.status === 'Escalated' || g.priority === 'Critical').length} urgent SLA
            </span>
          </div>
        </div>
      </div>

      {/* Charts Row 1: Grouped Bar Graph + Application Status Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#C2571A]" />
                <span>
                  {currentUser?.collegeId
                    ? 'Programme-Wise Applications & Admissions (Bar Graph)'
                    : currentUser?.universityId || uniFilter !== 'ALL'
                    ? 'College-Wise Applications & Admissions (Bar Graph)'
                    : 'University-Wise Applications & Admissions (Bar Graph)'}
                </span>
              </h3>
              <p className="text-[11px] text-[#64748B] mt-0.5">
                Comparative intake volume from application submission to confirmed registration
              </p>
            </div>
          </div>
          <div className="w-full h-[270px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={institutionBarData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '6px',
                    borderColor: '#CBD5E1',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15,41,74,0.08)',
                  }}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                <Bar dataKey="Applications" fill="#0F294A" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Eligible / Merit" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="Confirmed / Reg." fill="#15803D" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut Chart: Application Lifecycle Status */}
        <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
              <PieChartIcon className="w-4 h-4 text-[#C2571A]" />
              <span>Application Lifecycle Status (Donut Chart)</span>
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Real-time distribution across scrutiny, merit, confirmation & enrolment stages
            </p>
          </div>

          <div className="relative w-full h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDonutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {statusDonutData.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} stroke="#FFFFFF" strokeWidth={1.5} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => {
                    const num = Number(value ?? 0);
                    return [
                      `${num} (${scopedApps.length > 0 ? Math.round((num / scopedApps.length) * 100) : 0}%)`,
                      'Applications',
                    ];
                  }}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#0F294A]">{scopedApps.length}</span>
              <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">Total Apps</span>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E2E8F0] grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {statusDonutData.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[#334155] truncate">
                  <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-[#0F172A] shrink-0">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Reservation Category Pie Chart + Horizontal Seat Occupancy Bar Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Classic Pie Chart */}
        <div className="lg:col-span-5 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
              <PieChartIcon className="w-4 h-4 text-[#0F294A]" />
              <span>Reservation Category Share (Pie Chart)</span>
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Policy-approved demographic breakdown across active applicants
            </p>
          </div>

          <div className="w-full h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={84}
                >
                  {categoryPieData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} stroke="#FFFFFF" strokeWidth={1.5} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => {
                    const num = Number(value ?? 0);
                    return [
                      `${num} (${scopedApps.length > 0 ? Math.round((num / scopedApps.length) * 100) : 0}%)`,
                      'Applicants',
                    ];
                  }}
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E2E8F0] space-y-1.5 text-xs">
            {categoryPieData.map((item) => {
              const pct = scopedApps.length > 0 ? Math.round((item.value / scopedApps.length) * 100) : 0;
              return (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[#334155]">
                    <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="font-medium">{item.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#0F172A]">
                    <strong>{item.value}</strong> <span className="text-[#64748B]">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Horizontal Stacked Bar Graph: Programme-Wise Seat Occupancy */}
        <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#15803D]" />
              <span>Programme-Wise Seat Occupancy (Horizontal Bar Graph)</span>
            </h3>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Filled vs. remaining sanctioned intake across courses in current tenant scope
            </p>
          </div>

          <div className="w-full h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={seatOccupancyData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} axisLine={{ stroke: '#CBD5E1' }} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 11, fill: '#334155' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '6px', borderColor: '#CBD5E1', fontSize: '12px' }}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                <Bar dataKey="Filled" stackId="seats" fill="#0F294A" radius={[0, 0, 0, 0]} barSize={16} />
                <Bar dataKey="Available" stackId="seats" fill="#CBD5E1" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Paginated Student & Application Directory */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F294A]">
              Student & Application Directory ({filteredDirectory.length} Records)
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Search, filter, and inspect individual student applications across your authorized scope.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dirSearch}
                onChange={(e) => {
                  setDirSearch(e.target.value);
                  setDirPage(1);
                }}
                placeholder="Search student, APAAR ID, App ID, ABC ID, district..."
                className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
              />
            </div>

            <select
              value={dirStatus}
              onChange={(e) => {
                setDirStatus(e.target.value);
                setDirPage(1);
              }}
              aria-label="Filter by application status"
              className="min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
            >
              <option value="ALL">All Statuses</option>
              {Object.entries(STATUS_CHART_COLORS).map(([key, meta]) => (
                <option key={key} value={key}>{meta.label}</option>
              ))}
            </select>

            <select
              value={dirCategory}
              onChange={(e) => {
                setDirCategory(e.target.value);
                setDirPage(1);
              }}
              aria-label="Filter by reservation category"
              className="min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A]"
            >
              <option value="ALL">All Categories</option>
              {['General', 'OBC', 'SC', 'ST', 'EWS'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                <th className="py-3.5 px-4">Student &amp; APAAR ID</th>
                <th className="py-3.5 px-4">Programme &amp; University</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4 text-right">Marks %</th>
                <th className="py-3.5 px-4">Fee</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedDirectory.map((app) => {
                const uni = state.universities.find((u) => u.id === (app.allottedUniversityId ?? app.preferences[0]?.universityId));
                const crs = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
                const stu = state.students.find((s) => s.id === app.studentId);
                return (
                  <tr key={app.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar student={stu} fallbackName={app.studentName} size="xs" />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenDetail?.({ type: 'student', studentId: app.studentId, focusAppId: app.id })
                            }
                            className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left truncate block"
                          >
                            {app.studentName}
                          </button>
                          <div className="text-[11px] text-[#64748B] font-mono mt-0.5">
                            {app.id} · APAAR {stu?.apaarId ?? 'Pending'} · AY {formatSessionShort(app.sessionId)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {crs ? (
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                          className="font-medium text-[#0F172A] hover:text-[#0F294A] hover:underline cursor-pointer text-left"
                        >
                          {crs.name}
                        </button>
                      ) : (
                        <div className="font-medium text-[#0F172A]">Programme</div>
                      )}
                      <div className="text-[11px] text-[#64748B] mt-0.5">{uni?.code ?? 'UNI'} · {app.stream}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[#334155] whitespace-nowrap font-medium">
                      {app.category}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0F294A]">
                      {app.percentageMarks.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusText status={app.paymentStatus} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusText status={app.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <ActionIconButton
                          tone="navy"
                          title="View Student Profile & Documents"
                          onClick={() =>
                            onOpenDetail?.({ type: 'student', studentId: app.studentId, focusAppId: app.id })
                          }
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </ActionIconButton>
                        <ActionIconButton
                          tone="edit"
                          title="View Application Details"
                          onClick={() => onOpenDetail?.({ type: 'application', applicationId: app.id })}
                        >
                          <FileText className="w-3.5 h-3.5" />
                        </ActionIconButton>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredDirectory.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#64748B]">
                    No student records match your current search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={safeDirPage}
          totalItems={filteredDirectory.length}
          pageSize={dirPageSize}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={setDirPageSize}
          onPageChange={setDirPage}
          itemLabel="students"
        />
      </div>

    </div>
  );
};

export const MasterGovernanceView: React.FC<DetailNavProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    addInstitutionRecord,
    updateUniversity,
    updateCollege,
    upsertAcademicSession,
    updateCourse,
    saveEligibilityRule,
    submitMasterChangeRequest,
    reviewMasterChangeRequest,
    toggleUserStatus,
    reviseAnnualSeatIntake,
    reviseAnnualFeeSchedule,
    getCourseSeatsForSession,
    getCourseFeeForSession,
    selectedSessionId,
    notify,
  } = usePortal();

  const [subTab, setSubTab] = useState<
    'institutions' | 'sessions_courses' | 'annual_revisions' | 'rules' | 'approvals' | 'users'
  >('institutions');

  // Dynamic Annual Seat Intake Revision State
  const [revSessionId, setRevSessionId] = useState(
    selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId
  );
  const [revCourseId, setRevCourseId] = useState(state.courses[0]?.id ?? 'CRS-001');
  const [revOpen, setRevOpen] = useState('30');
  const [revObc, setRevObc] = useState('16');
  const [revSc, setRevSc] = useState('9');
  const [revSt, setRevSt] = useState('5');
  const [revEws, setRevEws] = useState('6');
  const [revApprovalRef, setRevApprovalRef] = useState('AICTE/2026/SANCTION-REV-09');
  const [revRemarks, setRevRemarks] = useState('Regulatory sanctioned intake expansion for active academic cycle.');

  // Annual Fee Schedule Versioning State
  const [feeSessionId, setFeeSessionId] = useState(
    selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId
  );
  const [feeCourseId, setFeeCourseId] = useState(state.courses[0]?.id ?? 'CRS-001');
  const [feeAppInput, setFeeAppInput] = useState('600');
  const [feeTuitionInput, setFeeTuitionInput] = useState('24000');
  const [feeAdmissionInput, setFeeAdmissionInput] = useState('5500');
  const [feeExamInput, setFeeExamInput] = useState('1200');
  const [feeDevInput, setFeeDevInput] = useState('2500');
  const [feeChangeNote, setFeeChangeNote] = useState('Annual Academic Council fee revision.');

  useEffect(() => {
    const seats = getCourseSeatsForSession(revCourseId, revSessionId);
    setRevOpen(String(seats.categorySeats.open));
    setRevObc(String(seats.categorySeats.obc));
    setRevSc(String(seats.categorySeats.sc));
    setRevSt(String(seats.categorySeats.st));
    setRevEws(String(seats.categorySeats.ews));
  }, [revCourseId, revSessionId, getCourseSeatsForSession]);

  useEffect(() => {
    const fee = getCourseFeeForSession(feeCourseId, feeSessionId);
    setFeeAppInput(String(fee.applicationFee));
    setFeeTuitionInput(String(fee.tuitionFee));
    setFeeAdmissionInput(String(fee.admissionFee));
    setFeeExamInput(String(fee.examFee));
    setFeeDevInput(String(fee.developmentFee));
  }, [feeCourseId, feeSessionId, getCourseFeeForSession]);
  const [masterViewMode, setMasterViewMode] = useState<'list' | 'grid'>('list');
  const [activeCreatePanel, setActiveCreatePanel] = useState<'none' | 'university' | 'college'>('none');
  const [courseDrawerPanel, setCourseDrawerPanel] = useState<'none' | 'course' | 'session'>('none');
  const [ruleDrawerPanel, setRuleDrawerPanel] = useState<'none' | 'editor' | 'validator'>('none');
  const [showChangeReqForm, setShowChangeReqForm] = useState(false);
  const [instSearch, setInstSearch] = useState('');
  const [instUniFilter, setInstUniFilter] = useState('ALL');
  const [instTypeFilter, setInstTypeFilter] = useState('ALL');
  const [instStatusFilter, setInstStatusFilter] = useState('ALL');
  const [courseSearch, setCourseSearch] = useState('');
  const [courseLevelFilter, setCourseLevelFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [inspectUser, setInspectUser] = useState<UserAccount | null>(null);
  const [coursePage, setCoursePage] = useState(1);
  const [userPage, setUserPage] = useState(1);
  const tablePageSize = 8;

  // 4.2 University Master Form State
  const [newUniCode, setNewUniCode] = useState('');
  const [newUniAishe, setNewUniAishe] = useState('');
  const [newUniNaac, setNewUniNaac] = useState('A+');
  const [newUniType, setNewUniType] = useState<NonNullable<University['universityType']>>('State Public University');
  const [newUniFaculty, setNewUniFaculty] = useState('220');
  const [newUniName, setNewUniName] = useState('');
  const [newUniCity, setNewUniCity] = useState('');
  const [newUniAddress, setNewUniAddress] = useState('');
  const [newUniEmail, setNewUniEmail] = useState('');
  const [newUniPhone, setNewUniPhone] = useState('');
  const [newUniVC, setNewUniVC] = useState('');
  const [newUniEst, setNewUniEst] = useState('2005');

  // 4.2 College / Institute Master Form State
  const [newCollegeName, setNewCollegeName] = useState('');
  const [newCollegeAishe, setNewCollegeAishe] = useState('');
  const [newCollegeInstType, setNewCollegeInstType] = useState<NonNullable<College['institutionType']>>('Degree College');
  const [newCollegeNaac, setNewCollegeNaac] = useState('A');
  const [newCollegePrincipal, setNewCollegePrincipal] = useState('');
  const [newCollegeFaculty, setNewCollegeFaculty] = useState('52');
  const [newCollegeCounselling, setNewCollegeCounselling] = useState<NonNullable<College['counsellingMode']>>(
    'Centralized CAP Rounds'
  );
  const [newCollegeUni, setNewCollegeUni] = useState(state.universities[0]?.id ?? 'UNI-001');
  const [newCollegeCat, setNewCollegeCat] = useState<College['category']>('Affiliated');
  const [newCollegeDist, setNewCollegeDist] = useState('');
  const [newCollegeAddress, setNewCollegeAddress] = useState('');
  const [newCollegeEmail, setNewCollegeEmail] = useState('');
  const [newCollegePhone, setNewCollegePhone] = useState('');
  const [newCollegeUnits, setNewCollegeUnits] = useState('Faculty of Science, Faculty of Arts');

  // 4.2 Academic Session Form State
  const [newSesId, setNewSesId] = useState('SES-2027-28');
  const [newSesLabel, setNewSesLabel] = useState('Academic Session 2027–28');
  const [newSesStart, setNewSesStart] = useState('2027-07-01');
  const [newSesEnd, setNewSesEnd] = useState('2028-05-31');

  // 4.2 & 4.3 Programme / Course Form State
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseCol, setNewCourseCol] = useState(state.colleges[0]?.id ?? 'COL-001');
  const [newCourseDept, setNewCourseDept] = useState('Computer Science & Applications');
  const [newCourseLevel, setNewCourseLevel] = useState<Course['level']>('UG');
  const [newCourseDuration, setNewCourseDuration] = useState('4');
  const [newCourseSeats, setNewCourseSeats] = useState('60');
  const [newCourseAdmFee, setNewCourseAdmFee] = useState('3500');
  const [newCourseSubjects, setNewCourseSubjects] = useState('Core Paper I, Core Paper II, Skill Elective, AEC');
  const [newCourseCombos, setNewCourseCombos] = useState(
    'Major Core + Allied Minor + Multidisciplinary Elective'
  );

  // 4.3 Versioned Eligibility Rule Editor & Filter State
  const [ruleUniFilter, setRuleUniFilter] = useState('ALL');
  const [ruleSessionFilter, setRuleSessionFilter] = useState('ALL');
  const [editingRuleId, setEditingRuleId] = useState<string | undefined>(undefined);
  const [ruleCourseId, setRuleCourseId] = useState(state.courses[0]?.id ?? 'CRS-001');
  const [ruleSessionId, setRuleSessionId] = useState(state.sessions[0]?.id ?? 'SES-2026-27');
  const [ruleEffectiveDate, setRuleEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [ruleQualExam, setRuleQualExam] = useState('12th Senior Secondary (Recognized Board)');
  const [ruleMinGen, setRuleMinGen] = useState('55');
  const [ruleMinRes, setRuleMinRes] = useState('45');
  const [ruleStreams, setRuleStreams] = useState('Science (PCM), Science (PCMB)');
  const [ruleReqSubjects, setRuleReqSubjects] = useState('Mathematics');
  const [ruleMeritFormula, setRuleMeritFormula] = useState('100% Qualifying Board Aggregate');
  const [ruleOtherRules, setRuleOtherRules] = useState('Standard ordinance compliance required.');
  const [ruleChangeNote, setRuleChangeNote] = useState('');
  const [expandedHistoryRuleId, setExpandedHistoryRuleId] = useState<string | null>(null);

  // 4.3 Interactive Rule Simulator / Validator State
  const [simCourseId, setSimCourseId] = useState(state.courses[0]?.id ?? 'CRS-001');
  const [simSessionId, setSimSessionId] = useState(state.sessions[0]?.id ?? 'SES-2026-27');
  const [simMarks, setSimMarks] = useState('58');
  const [simCategory, setSimCategory] = useState<StudentProfile['category']>('General');
  const [simQualExam, setSimQualExam] = useState('12th Senior Secondary');
  const [simStream, setSimStream] = useState('Science (PCM)');
  const [simSubjects, setSimSubjects] = useState('Physics, Chemistry, Mathematics, English');

  // 4.2 Controlled Master-Data Change Approval Workflow State
  const [mcrEntityType, setMcrEntityType] = useState<MasterChangeRequest['entityType']>('Course');
  const [mcrActionType, setMcrActionType] = useState<MasterChangeRequest['actionType']>('Update');
  const [mcrTargetCourseId, setMcrTargetCourseId] = useState(state.courses[0]?.id ?? 'CRS-001');
  const [mcrSeatDelta, setMcrSeatDelta] = useState('15');
  const [mcrTitle, setMcrTitle] = useState('');
  const [mcrSummary, setMcrSummary] = useState('');
  const [reviewRemarksMap, setReviewRemarksMap] = useState<Record<string, string>>({});

  const pendingApprovalsCount = useMemo(
    () => state.masterChangeRequests.filter((m) => m.status === 'Pending').length,
    [state.masterChangeRequests]
  );

  const canApproveMasterChanges =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'department_admin' ||
    currentUser?.role === 'university_admin';

  const filteredColleges = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    return state.colleges.filter((c) => {
      if (instUniFilter !== 'ALL' && c.universityId !== instUniFilter) return false;
      if (instTypeFilter !== 'ALL' && (c.institutionType ?? 'Degree College') !== instTypeFilter) return false;
      if (instStatusFilter === 'Active' && !c.active) return false;
      if (instStatusFilter === 'Inactive' && c.active) return false;
      if (instStatusFilter === 'Pending' && c.approvalStatus !== 'Pending') return false;
      if (!q) return true;
      const parentU = state.universities.find((u) => u.id === c.universityId);
      return (
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        (c.aisheCode ?? '').toLowerCase().includes(q) ||
        c.district.toLowerCase().includes(q) ||
        (parentU?.name ?? '').toLowerCase().includes(q) ||
        (parentU?.code ?? '').toLowerCase().includes(q) ||
        (c.trainingBranches ?? []).some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [state.colleges, state.universities, instSearch, instUniFilter, instTypeFilter, instStatusFilter]);

  const filteredUniversities = useMemo(() => {
    const q = instSearch.trim().toLowerCase();
    return state.universities.filter((u) => {
      if (instUniFilter !== 'ALL' && u.id !== instUniFilter) return false;
      if (instStatusFilter === 'Active' && !u.active) return false;
      if (instStatusFilter === 'Inactive' && u.active) return false;
      if (instStatusFilter === 'Pending' && u.approvalStatus !== 'Pending') return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q) ||
        (u.aisheCode ?? '').toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
      );
    });
  }, [state.universities, instSearch, instUniFilter, instStatusFilter]);

  const totalMasterSeats = useMemo(
    () => state.courses.reduce((sum, c) => sum + c.totalSeats, 0),
    [state.courses]
  );
  const totalMasterFilled = useMemo(
    () => state.courses.reduce((sum, c) => sum + c.filledSeats, 0),
    [state.courses]
  );

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return state.courses.filter((crs) => {
      if (courseLevelFilter !== 'ALL' && crs.level !== courseLevelFilter) return false;
      if (!q) return true;
      const col = state.colleges.find((c) => c.id === crs.collegeId);
      const uni = state.universities.find((u) => u.id === crs.universityId);
      return (
        crs.name.toLowerCase().includes(q) ||
        crs.code.toLowerCase().includes(q) ||
        crs.department.toLowerCase().includes(q) ||
        (col?.name ?? '').toLowerCase().includes(q) ||
        (uni?.code ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.courses, state.colleges, state.universities, courseSearch, courseLevelFilter]);

  const safeCoursePage = Math.min(coursePage, Math.max(1, Math.ceil(filteredCourses.length / tablePageSize)));
  const pagedCourses = useMemo(
    () => filteredCourses.slice((safeCoursePage - 1) * tablePageSize, safeCoursePage * tablePageSize),
    [filteredCourses, safeCoursePage]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return state.users.filter((u) => {
      if (userRoleFilter !== 'ALL' && u.role !== userRoleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.collegeId ?? '').toLowerCase().includes(q) ||
        (u.universityId ?? '').toLowerCase().includes(q) ||
        (u.studentId ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.users, userSearch, userRoleFilter]);

  const safeUserPage = Math.min(userPage, Math.max(1, Math.ceil(filteredUsers.length / tablePageSize)));
  const pagedUsers = useMemo(
    () => filteredUsers.slice((safeUserPage - 1) * tablePageSize, safeUserPage * tablePageSize),
    [filteredUsers, safeUserPage]
  );

  const filteredRules = useMemo(() => {
    return state.eligibilityRules.filter((r) => {
      const crs = state.courses.find((c) => c.id === r.courseId);
      const uId = r.universityId ?? crs?.universityId;
      if (ruleUniFilter !== 'ALL' && uId !== ruleUniFilter) return false;
      if (ruleSessionFilter !== 'ALL' && (r.sessionId ?? 'SES-2026-27') !== ruleSessionFilter) return false;
      return true;
    });
  }, [state.eligibilityRules, state.courses, ruleUniFilter, ruleSessionFilter]);

  const simEvaluation = useMemo(() => {
    const crs = state.courses.find((c) => c.id === simCourseId);
    const rule = resolveEligibilityRule(state.eligibilityRules, simCourseId, crs?.universityId, simSessionId);
    return evaluateStudentEligibility(
      {
        percentageMarks: Number(simMarks) || 0,
        category: simCategory,
        stream: simStream,
        qualifyingExam: simQualExam,
        subjectsStudied: simSubjects
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      },
      rule,
      crs
    );
  }, [
    state.courses,
    state.eligibilityRules,
    simCourseId,
    simSessionId,
    simMarks,
    simCategory,
    simStream,
    simQualExam,
    simSubjects,
  ]);

  const nextNum = (ids: string[]) => {
    let max = 0;
    for (const id of ids) {
      const m = id.match(/(\d+)(?!.*\d)/);
      if (m) max = Math.max(max, Number(m[1]));
    }
    return max + 1;
  };

  const handleAddUniversity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUniCode.trim() || !newUniName.trim() || !newUniCity.trim()) return;
    const seq = nextNum(state.universities.map((u) => u.id));
    const id = `UNI-${String(seq).padStart(3, '0')}`;
    const uni: University = {
      id,
      code: newUniCode.trim().toUpperCase(),
      aisheCode: newUniAishe.trim().toUpperCase() || `U-${String(600 + seq).padStart(4, '0')}`,
      naacGrade: newUniNaac,
      universityType: newUniType,
      brandColor: '#0F294A',
      name: newUniName.trim(),
      city: newUniCity.trim(),
      address: newUniAddress.trim() || `${newUniCity.trim()} University Campus`,
      email: newUniEmail.trim() || `registrar@${newUniCode.trim().toLowerCase()}.stateedu.gov.in`,
      phone: newUniPhone.trim() || '+91-651-2200000',
      established: Number(newUniEst) || 2005,
      viceChancellor: newUniVC.trim() || 'Vice-Chancellor Appointed',
      facultyCount: Math.max(20, Number(newUniFaculty) || 220),
      departmentsCount: 14,
      approvalStatus: canApproveMasterChanges ? 'Approved' : 'Pending',
      active: true,
    };
    addInstitutionRecord('university', uni);
    setNewUniCode('');
    setNewUniAishe('');
    setNewUniName('');
    setNewUniCity('');
    setNewUniAddress('');
    setNewUniEmail('');
    setNewUniPhone('');
    setNewUniVC('');
    setActiveCreatePanel('none');
  };

  const handleAddCollege = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollegeName.trim() || !newCollegeDist.trim()) return;
    const seq = nextNum(state.colleges.map((c) => c.id));
    const id = `COL-${String(seq).padStart(3, '0')}`;
    const uni = state.universities.find((u) => u.id === newCollegeUni);
    const parsedUnits = newCollegeUnits
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    const defaultAishePrefix =
      newCollegeInstType === 'Junior College / School'
        ? 'UDISE'
        : newCollegeInstType === 'Skill & Vocational Institute'
          ? 'NSDC'
          : 'C';
    const col: College = {
      id,
      code: `${uni?.code ?? 'UNI'}-${id.slice(-3)}`,
      aisheCode: newCollegeAishe.trim().toUpperCase() || `${defaultAishePrefix}-${55000 + seq}`,
      universityId: newCollegeUni,
      name: newCollegeName.trim(),
      institutionType: newCollegeInstType,
      category: newCollegeCat,
      naacGrade: newCollegeNaac,
      brandColor:
        newCollegeInstType === 'Junior College / School'
          ? '#0369A1'
          : newCollegeInstType === 'Skill & Vocational Institute'
            ? '#B45309'
            : '#0F294A',
      principalName: newCollegePrincipal.trim() || 'Principal Appointed',
      facultyCount: Math.max(5, Number(newCollegeFaculty) || 48),
      counsellingMode: newCollegeCounselling,
      minorityQuotaPercent: 0,
      managementQuotaPercent: newCollegeCat === 'Private / Minority' ? 15 : 0,
      hostelCapacity: 150,
      scholarshipCodes: ['STATE-POST-MATRIC', 'EWS-TUITION-WAIVER'],
      district: newCollegeDist.trim(),
      address: newCollegeAddress.trim() || `Institutional Zone, ${newCollegeDist.trim()}`,
      email: newCollegeEmail.trim() || `office.${id.toLowerCase()}@stateedu.gov.in`,
      phone: newCollegePhone.trim() || '+91-651-2299000',
      academicUnits: parsedUnits.length > 0 ? parsedUnits : ['General Academic Faculty'],
      approvalStatus: canApproveMasterChanges ? 'Approved' : 'Pending',
      active: canApproveMasterChanges,
    };
    addInstitutionRecord('college', col);
    if (!canApproveMasterChanges) {
      submitMasterChangeRequest({
        entityType: 'College',
        actionType: 'Create',
        targetEntityId: id,
        title: `Approve Onboarding of ${col.name} (${col.category})`,
        summary: `Mapped to ${uni?.name ?? newCollegeUni} · Academic Units: ${(col.academicUnits ?? []).join(', ')}.`,
        appliedDelta: { collegeId: id, approveCollege: true },
      });
    }
    setNewCollegeName('');
    setNewCollegeAishe('');
    setNewCollegePrincipal('');
    setNewCollegeDist('');
    setNewCollegeAddress('');
    setNewCollegeEmail('');
    setNewCollegePhone('');
    setActiveCreatePanel('none');
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSesId.trim() || !newSesLabel.trim()) return;
    const ses: AcademicSession = {
      id: newSesId.trim().toUpperCase(),
      label: newSesLabel.trim(),
      startDate: newSesStart,
      endDate: newSesEnd,
      applicationOpen: true,
      correctionWindowOpen: false,
      active: false,
    };
    upsertAcademicSession(ses);
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    const col = state.colleges.find((c) => c.id === newCourseCol);
    if (!col) return;
    const seq = nextNum(state.courses.map((c) => c.id));
    const id = `CRS-${String(seq).padStart(3, '0')}`;
    const subjects = newCourseSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const combos = newCourseCombos
      .split(';')
      .map((c) => c.trim())
      .filter(Boolean);
    const crs: Course = {
      id,
      code: `${newCourseLevel.slice(0, 3).toUpperCase()}-${String(seq).padStart(2, '0')}`,
      universityId: col.universityId,
      collegeId: col.id,
      department: newCourseDept.trim() || 'General Studies',
      name: newCourseName.trim(),
      level: newCourseLevel,
      durationYears: Number(newCourseDuration) || (newCourseLevel === 'PG' ? 2 : newCourseLevel === 'Diploma' ? 1 : 4),
      subjects: subjects.length > 0 ? subjects : ['Core Paper I', 'Core Paper II', 'Skill Elective'],
      subjectCombinations: combos.length > 0 ? combos : [subjects.slice(0, 3).join(' + ')],
      totalSeats: Number(newCourseSeats) || 60,
      filledSeats: 0,
      applicationFee: newCourseLevel === 'PG' || newCourseLevel === 'PhD' ? 650 : 500,
      admissionFee: Number(newCourseAdmFee) || 3500,
      examFee: 1000,
    };
    addInstitutionRecord('course', crs);
    setNewCourseName('');
    setCourseDrawerPanel('none');
    notify(`Programme ${crs.name} [${crs.level}] configured and published.`, 'success');
  };

  const loadRuleIntoEditor = (r: EligibilityRule) => {
    setEditingRuleId(r.id);
    setRuleCourseId(r.courseId);
    setRuleSessionId(r.sessionId ?? 'SES-2026-27');
    setRuleEffectiveDate(new Date().toISOString().slice(0, 10));
    setRuleQualExam(r.qualifyingExam ?? '12th Senior Secondary');
    setRuleMinGen(String(r.minMarksGeneral));
    setRuleMinRes(String(r.minMarksReserved));
    setRuleStreams(r.requiredStreams.join(', '));
    setRuleReqSubjects((r.requiredSubjects ?? []).join(', '));
    setRuleMeritFormula(r.meritFormula);
    setRuleOtherRules(r.otherRules ?? '');
    setRuleChangeNote('');
    setRuleDrawerPanel('editor');
    notify(`Loaded ${r.id} (${r.version}) into editor. Saving will publish a new audited version.`, 'info');
  };

  const handleSaveEligibilityRule = (e: React.FormEvent) => {
    e.preventDefault();
    const crs = state.courses.find((c) => c.id === ruleCourseId);
    if (!crs) return;
    const streamsArr = ruleStreams
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const reqSubsArr = ruleReqSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    saveEligibilityRule(
      {
        id: editingRuleId,
        courseId: crs.id,
        universityId: crs.universityId,
        sessionId: ruleSessionId,
        effectiveDate: ruleEffectiveDate,
        qualifyingExam: ruleQualExam.trim() || '12th Senior Secondary',
        minMarksGeneral: Number(ruleMinGen) || 50,
        minMarksReserved: Number(ruleMinRes) || 45,
        requiredStreams: streamsArr.length > 0 ? streamsArr : ['Any Stream'],
        requiredSubjects: reqSubsArr,
        mandatoryDocuments: ['Photograph', 'Signature', '10th Marksheet', '12th Marksheet'],
        meritFormula: ruleMeritFormula.trim() || '100% Qualifying Aggregate',
        otherRules: ruleOtherRules.trim() || undefined,
      },
      ruleChangeNote || 'Updated session eligibility parameters via Master Governance'
    );
    setEditingRuleId(undefined);
    setRuleChangeNote('');
  };

  const handleSubmitMasterRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcrTitle.trim() || !mcrSummary.trim()) return;
    const seatInc = mcrEntityType === 'Course' && mcrActionType === 'Update' ? Number(mcrSeatDelta) || 0 : 0;
    submitMasterChangeRequest({
      entityType: mcrEntityType,
      actionType: mcrActionType,
      targetEntityId: mcrEntityType === 'Course' ? mcrTargetCourseId : undefined,
      title: mcrTitle.trim(),
      summary: mcrSummary.trim(),
      appliedDelta:
        seatInc > 0
          ? {
              courseId: mcrTargetCourseId,
              seatIncrease: seatInc,
            }
          : undefined,
    });
    setMcrTitle('');
    setMcrSummary('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">
            Master Data, Courses, Eligibility Rules &amp; RBAC Governance
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            SRS 4.2 &amp; 4.3 — Universities, colleges, academic units, sessions, programmes, versioned eligibility rules, and controlled approval workflows.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded bg-[#EEF2F6] overflow-x-auto max-w-full">
          {[
            { id: 'institutions', label: 'Universities & Colleges' },
            { id: 'sessions_courses', label: 'Sessions & Courses' },
            { id: 'annual_revisions', label: 'Annual Seats & Fees' },
            { id: 'rules', label: 'Eligibility Rules (4.3)' },
            {
              id: 'approvals',
              label: `Approval Workflows${pendingApprovalsCount > 0 ? ` (${pendingApprovalsCount})` : ''}`,
            },
            { id: 'users', label: 'Users & 10-Role RBAC' },
          ].map((tabItem) => (
            <button
              key={tabItem.id}
              type="button"
              onClick={() => setSubTab(tabItem.id as typeof subTab)}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === tabItem.id ? 'bg-white text-[#0F294A]' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tabItem.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: UNIVERSITIES & COLLEGES MASTER (SRS 4.2) */}
      {subTab === 'institutions' && (
        <div className="space-y-5">
          {/* Executive KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="text-[11px] font-medium text-[#64748B]">Participating Universities</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
                {state.universities.length}
              </div>
              <div className="text-[11px] text-[#15803D] font-medium mt-0.5">
                {state.universities.filter((u) => u.active).length} Active in Session
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="text-[11px] font-medium text-[#64748B]">Colleges, Schools &amp; Skill</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
                {state.colleges.length}
              </div>
              <div className="text-[11px] text-[#475569] mt-0.5">
                {state.colleges.filter((c) => c.active).length} Active Campuses
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="text-[11px] font-medium text-[#64748B]">Branches &amp; Programmes</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
                {state.courses.length}
              </div>
              <div className="text-[11px] text-[#475569] mt-0.5">UG, PG, HSC &amp; Vocational</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
              <div className="text-[11px] font-medium text-[#64748B]">Statewide Sanctioned Intake</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F766E] mt-0.5">
                {totalMasterSeats}
              </div>
              <div className="text-[11px] text-[#15803D] font-medium mt-0.5">
                {Math.max(0, totalMasterSeats - totalMasterFilled)} Vacant Seats Available
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSubTab('approvals')}
              className="rounded-lg border border-[#E2E8F0] bg-white p-4 text-left hover:bg-[#FAFBFD] cursor-pointer col-span-2 sm:col-span-1"
            >
              <div className="text-[11px] font-medium text-[#64748B]">Pending Master Approvals</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#C2571A] mt-0.5">
                {pendingApprovalsCount}
              </div>
              <div className="text-[11px] text-[#0F294A] font-semibold mt-0.5">Review Approval Queue →</div>
            </button>
          </div>

          {/* Unified Action, Search, Filter & View Switcher Toolbar */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setActiveCreatePanel((prev) => (prev === 'university' ? 'none' : 'university'))
                  }
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                    activeCreatePanel === 'university'
                      ? 'bg-[#163A66] text-white'
                      : 'bg-[#0F294A] text-white hover:bg-[#163A66]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Register University</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCreatePanel((prev) => (prev === 'college' ? 'none' : 'college'))}
                  className={`min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                    activeCreatePanel === 'college'
                      ? 'bg-[#9E4312] text-white'
                      : 'bg-[#C2571A] text-white hover:bg-[#9E4312]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Onboard Institute / School</span>
                </button>
              </div>

              <div className="inline-flex rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setMasterViewMode('list')}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                    masterViewMode === 'list' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F294A]'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span>List View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMasterViewMode('grid')}
                  className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                    masterViewMode === 'grid' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F294A]'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid View</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-[#E2E8F0]">
              <div className="relative lg:col-span-5">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={instSearch}
                  onChange={(e) => setInstSearch(e.target.value)}
                  placeholder="Search university, institute, AISHE/UDISE code, district, or branch..."
                  className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                />
              </div>
              <select
                value={instUniFilter}
                onChange={(e) => setInstUniFilter(e.target.value)}
                aria-label="Filter by parent university"
                className="lg:col-span-3 min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Universities ({state.universities.length})</option>
                {state.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} · {u.name}
                  </option>
                ))}
              </select>
              <select
                value={instTypeFilter}
                onChange={(e) => setInstTypeFilter(e.target.value)}
                aria-label="Filter by institution type"
                className="lg:col-span-2 min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Institute Types</option>
                <option value="Degree College">Degree College</option>
                <option value="Engineering & Polytechnic">Engineering &amp; Poly.</option>
                <option value="Junior College / School">Jr. College / School</option>
                <option value="Skill & Vocational Institute">Skill &amp; Vocational</option>
              </select>
              <select
                value={instStatusFilter}
                onChange={(e) => setInstStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="lg:col-span-2 min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
                <option value="Pending">Pending Approval</option>
              </select>
            </div>
          </div>

          {/* Collapsible Register University Panel */}
          {activeCreatePanel === 'university' && (
            <form onSubmit={handleAddUniversity} className="rounded-lg border border-[#0F294A]/30 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[#C2571A]" />
                  <span>Register Participating University (AISHE &amp; Master ID)</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveCreatePanel('none')}
                  aria-label="Close form"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">University Short Code *</label>
                  <input
                    type="text"
                    value={newUniCode}
                    onChange={(e) => setNewUniCode(e.target.value)}
                    placeholder="e.g. SWU"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">AISHE University Code</label>
                  <input
                    type="text"
                    value={newUniAishe}
                    onChange={(e) => setNewUniAishe(e.target.value)}
                    placeholder="e.g. U-0612"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">NAAC Grade</label>
                  <select
                    value={newUniNaac}
                    onChange={(e) => setNewUniNaac(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono"
                  >
                    <option value="A++">A++</option>
                    <option value="A+">A+</option>
                    <option value="A">A</option>
                    <option value="B++">B++</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">University Type</label>
                  <select
                    value={newUniType}
                    onChange={(e) => setNewUniType(e.target.value as NonNullable<University['universityType']>)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="State Public University">State Public University</option>
                    <option value="State Technical University">State Technical University</option>
                    <option value="Affiliating General University">Affiliating General University</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">University Official Name *</label>
                  <input
                    type="text"
                    value={newUniName}
                    onChange={(e) => setNewUniName(e.target.value)}
                    placeholder="e.g. South-West State Open University"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">City / Headquarters *</label>
                  <input
                    type="text"
                    value={newUniCity}
                    onChange={(e) => setNewUniCity(e.target.value)}
                    placeholder="e.g. Riverport City"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Vice-Chancellor</label>
                  <input
                    type="text"
                    value={newUniVC}
                    onChange={(e) => setNewUniVC(e.target.value)}
                    placeholder="Prof. Dr. ..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Established Year</label>
                  <input
                    type="number"
                    min="1850"
                    max="2027"
                    value={newUniEst}
                    onChange={(e) => setNewUniEst(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Faculty Strength</label>
                  <input
                    type="number"
                    min="10"
                    value={newUniFaculty}
                    onChange={(e) => setNewUniFaculty(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Email</label>
                  <input
                    type="email"
                    value={newUniEmail}
                    onChange={(e) => setNewUniEmail(e.target.value)}
                    placeholder="registrar@uni.stateedu.gov.in"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={newUniPhone}
                    onChange={(e) => setNewUniPhone(e.target.value)}
                    placeholder="+91-651-2204000"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="block font-semibold mb-1">Official Address</label>
                  <input
                    type="text"
                    value={newUniAddress}
                    onChange={(e) => setNewUniAddress(e.target.value)}
                    placeholder="Campus Road, PIN Code"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCreatePanel('none')}
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                >
                  Save University Master Record
                </button>
              </div>
            </form>
          )}

          {/* Collapsible Onboard College / School / Skill Institute Panel */}
          {activeCreatePanel === 'college' && (
            <form onSubmit={handleAddCollege} className="rounded-lg border border-[#C2571A]/40 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-[#C2571A]" />
                  <span>Onboard Participating College, Junior College / School or Skill Institute</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveCreatePanel('none')}
                  aria-label="Close form"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Institute Official Name *</label>
                  <input
                    type="text"
                    value={newCollegeName}
                    onChange={(e) => setNewCollegeName(e.target.value)}
                    placeholder="e.g. Government Institute of Technology & Management"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Institution Type *</label>
                  <select
                    value={newCollegeInstType}
                    onChange={(e) =>
                      setNewCollegeInstType(e.target.value as NonNullable<College['institutionType']>)
                    }
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="Degree College">Degree College</option>
                    <option value="Engineering & Polytechnic">Engineering &amp; Polytechnic</option>
                    <option value="Junior College / School">Junior College / School</option>
                    <option value="Skill & Vocational Institute">Skill &amp; Vocational Institute</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">AISHE / UDISE / NSDC Code</label>
                  <input
                    type="text"
                    value={newCollegeAishe}
                    onChange={(e) => setNewCollegeAishe(e.target.value)}
                    placeholder="e.g. C-54120 / UDISE-..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Parent University *</label>
                  <select
                    value={newCollegeUni}
                    onChange={(e) => setNewCollegeUni(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    {state.universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Approved Classification *</label>
                  <select
                    value={newCollegeCat}
                    onChange={(e) => setNewCollegeCat(e.target.value as College['category'])}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="Constituent">Constituent</option>
                    <option value="Affiliated">Affiliated</option>
                    <option value="Autonomous">Autonomous</option>
                    <option value="Government Aided">Government Aided</option>
                    <option value="Private / Minority">Private / Minority</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Counselling Mode</label>
                  <select
                    value={newCollegeCounselling}
                    onChange={(e) =>
                      setNewCollegeCounselling(e.target.value as NonNullable<College['counsellingMode']>)
                    }
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="Centralized CAP Rounds">Centralized CAP Rounds</option>
                    <option value="Direct Merit Counselling">Direct Merit Counselling</option>
                    <option value="Entrance + Interview">Entrance + Interview</option>
                    <option value="Skill Apprenticeship Intake">Skill Apprenticeship Intake</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">NAAC Grade</label>
                  <select
                    value={newCollegeNaac}
                    onChange={(e) => setNewCollegeNaac(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono"
                  >
                    <option value="A++">A++</option>
                    <option value="A+">A+</option>
                    <option value="A">A</option>
                    <option value="B++">B++</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Principal / Director</label>
                  <input
                    type="text"
                    value={newCollegePrincipal}
                    onChange={(e) => setNewCollegePrincipal(e.target.value)}
                    placeholder="Prof. Dr. ..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Faculty Count</label>
                  <input
                    type="number"
                    min="5"
                    value={newCollegeFaculty}
                    onChange={(e) => setNewCollegeFaculty(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">District *</label>
                  <input
                    type="text"
                    value={newCollegeDist}
                    onChange={(e) => setNewCollegeDist(e.target.value)}
                    placeholder="e.g. West Valley"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official Email</label>
                  <input
                    type="email"
                    value={newCollegeEmail}
                    onChange={(e) => setNewCollegeEmail(e.target.value)}
                    placeholder="principal@college.stateedu.gov.in"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={newCollegePhone}
                    onChange={(e) => setNewCollegePhone(e.target.value)}
                    placeholder="+91-651-2280100"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Institution Address</label>
                  <input
                    type="text"
                    value={newCollegeAddress}
                    onChange={(e) => setNewCollegeAddress(e.target.value)}
                    placeholder="Street / Sector / Campus Address"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Mapped Academic Units (Comma-Separated)</label>
                  <input
                    type="text"
                    value={newCollegeUnits}
                    onChange={(e) => setNewCollegeUnits(e.target.value)}
                    placeholder="e.g. Faculty of Science, School of Law, Dept. of Commerce"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setActiveCreatePanel('none')}
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded hover:bg-[#9E4312] cursor-pointer"
                >
                  {canApproveMasterChanges ? 'Add Institute to Master Directory' : 'Submit Institute for Approval'}
                </button>
              </div>
            </form>
          )}

          {/* University Master Directory */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#0F294A]">
                Universities ({filteredUniversities.length})
              </div>
              <span className="text-xs text-[#64748B] hidden sm:inline">
                Click any row or icon to view campuses, CAP schedule &amp; ordinances
              </span>
            </div>

            {masterViewMode === 'grid' ? (
              <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
                {filteredUniversities.map((u) => {
                  const colCount = state.colleges.filter((c) => c.universityId === u.id).length;
                  const uniCourses = state.courses.filter((c) => c.universityId === u.id);
                  const uniSeats = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
                  return (
                    <div key={u.id} className="rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4 hover:border-[#CBD5E1] transition-colors">
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <InstitutionLogo code={u.code} color={u.brandColor} kind="university" size="md" />
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                              className="text-sm font-bold text-[#0F294A] hover:text-[#C2571A] hover:underline leading-snug text-left cursor-pointer"
                            >
                              {u.name}
                            </button>
                            <div className="text-xs text-[#64748B] font-mono mt-0.5">
                              {u.code} · {u.aisheCode ?? u.id} · {u.city}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-[#F1F5F9] font-mono tabular-nums">
                          <div>
                            <span className="font-bold text-[#0F294A]">{colCount}</span>{' '}
                            <span className="font-sans text-[#64748B]">Institutes</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#0F294A]">{uniCourses.length}</span>{' '}
                            <span className="font-sans text-[#64748B]">Branches</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#15803D]">{uniSeats}</span>{' '}
                            <span className="font-sans text-[#64748B]">Seats</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#15803D]">NAAC {u.naacGrade ?? 'A'}</span>
                          <span className="text-[#CBD5E1]">·</span>
                          <StatusText status={u.active ? 'Active' : 'Rejected'} />
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ActionIconButton
                            tone="navy"
                            title="View University Details"
                            onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </ActionIconButton>
                          <ActionIconButton
                            tone="edit"
                            title="Configure University & CAP Steps"
                            onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </ActionIconButton>
                          <ActionIconButton
                            tone={u.active ? 'powerActive' : 'powerInactive'}
                            title={u.active ? 'Deactivate University' : 'Activate University'}
                            onClick={() => updateUniversity(u.id, { active: !u.active })}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </ActionIconButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                      <th className="py-3.5 px-5">University</th>
                      <th className="py-3.5 px-4">Accreditation &amp; City</th>
                      <th className="py-3.5 px-4 text-right">Institutes / Branches</th>
                      <th className="py-3.5 px-4 text-right">Total Intake</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredUniversities.map((u) => {
                      const colCount = state.colleges.filter((c) => c.universityId === u.id).length;
                      const uniCourses = state.courses.filter((c) => c.universityId === u.id);
                      const uniSeats = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
                      return (
                        <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <InstitutionLogo code={u.code} color={u.brandColor} kind="university" size="sm" />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                                  className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                                >
                                  {u.name}
                                </button>
                                <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                                  {u.code} · {u.aisheCode ?? u.id}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-mono font-bold text-[#15803D]">NAAC {u.naacGrade ?? 'A'}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">{u.city} · Est. {u.established}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-[#334155]">
                            {colCount} Inst. · {uniCourses.length} Br.
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap font-semibold text-[#0F294A]">
                            {uniSeats.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusText status={u.approvalStatus === 'Pending' ? 'Pending' : u.active ? 'Active' : 'Rejected'} />
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <ActionIconButton
                                tone="navy"
                                title="View University Details"
                                onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </ActionIconButton>
                              <ActionIconButton
                                tone="edit"
                                title="Configure University & CAP Steps"
                                onClick={() => onOpenDetail?.({ type: 'university', universityId: u.id })}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </ActionIconButton>
                              {u.approvalStatus === 'Pending' && canApproveMasterChanges && (
                                <ActionIconButton
                                  tone="approve"
                                  title="Approve University"
                                  onClick={() => updateUniversity(u.id, { approvalStatus: 'Approved', active: true })}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </ActionIconButton>
                              )}
                              <ActionIconButton
                                tone={u.active ? 'powerActive' : 'powerInactive'}
                                title={u.active ? 'Deactivate University' : 'Activate University'}
                                onClick={() => updateUniversity(u.id, { active: !u.active })}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </ActionIconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Colleges, Schools & Skill Institutes Directory */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[#0F294A]">
                Colleges, Schools &amp; Training Institutes ({filteredColleges.length})
              </div>
              <span className="text-xs text-[#64748B] hidden sm:inline">
                Open any institute for full SC/ST/OBC/EWS seat matrix, cutoffs &amp; CAP steps
              </span>
            </div>

            {filteredColleges.length === 0 ? (
              <div className="p-10 text-center text-xs text-[#64748B]">
                No institutes match your current search or filter criteria.
              </div>
            ) : masterViewMode === 'grid' ? (
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredColleges.map((c) => {
                  const parentUni = state.universities.find((u) => u.id === c.universityId);
                  const colCourses = state.courses.filter((crs) => crs.collegeId === c.id);
                  const colTotalSeats = colCourses.reduce((s, crs) => s + crs.totalSeats, 0);
                  const colFilledSeats = colCourses.reduce((s, crs) => s + crs.filledSeats, 0);
                  const colStepsCount = (c.admissionSteps ?? []).length;
                  const openCutoff = c.categoryCutoffs?.open;
                  const logoKind =
                    c.institutionType === 'Junior College / School'
                      ? 'school'
                      : c.institutionType === 'Skill & Vocational Institute'
                        ? 'skill'
                        : 'college';
                  return (
                    <div key={c.id} className="rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4 hover:border-[#CBD5E1] transition-colors">
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <InstitutionLogo code={c.code} color={c.brandColor} kind={logoKind} size="md" />
                          <div className="min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                              className="text-sm font-bold text-[#0F172A] hover:text-[#C2571A] hover:underline leading-snug text-left cursor-pointer"
                            >
                              {c.name}
                            </button>
                            <div className="text-xs text-[#64748B] font-mono mt-0.5 truncate">
                              {c.code} · {parentUni?.code} · {c.district}
                            </div>
                            <div className="text-[11px] font-medium text-[#C2571A] mt-0.5">
                              {c.institutionType ?? c.category} · NAAC {c.naacGrade ?? 'A'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2.5 border-t border-[#F1F5F9] font-mono tabular-nums">
                          <div>
                            <span className="font-bold text-[#0F294A]">{colCourses.length}</span>{' '}
                            <span className="font-sans text-[#64748B]">Branches</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#0F294A]">{colStepsCount}</span>{' '}
                            <span className="font-sans text-[#64748B]">Steps</span>
                          </div>
                          <div>
                            <span className="font-bold text-[#15803D]">{Math.max(0, colTotalSeats - colFilledSeats)}/{colTotalSeats}</span>{' '}
                            <span className="font-sans text-[#64748B]">Open</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                        <div className="flex items-center gap-2 text-xs">
                          <StatusText status={c.approvalStatus === 'Pending' ? 'Pending' : c.active ? 'Active' : 'Rejected'} />
                          {typeof openCutoff === 'number' && (
                            <>
                              <span className="text-[#CBD5E1]">·</span>
                              <span className="font-mono text-[11px] text-[#475569]">Cutoff {openCutoff}%</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ActionIconButton
                            tone="navy"
                            title="View Institute Detail Page"
                            onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </ActionIconButton>
                          <ActionIconButton
                            tone="edit"
                            title="Configure Branches, Intake & Cutoffs"
                            onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </ActionIconButton>
                          {c.approvalStatus === 'Pending' && canApproveMasterChanges && (
                            <ActionIconButton
                              tone="approve"
                              title="Approve Institute"
                              onClick={() => updateCollege(c.id, { approvalStatus: 'Approved', active: true })}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </ActionIconButton>
                          )}
                          <ActionIconButton
                            tone={c.active ? 'powerActive' : 'powerInactive'}
                            title={c.active ? 'Deactivate Institute' : 'Activate Institute'}
                            onClick={() => updateCollege(c.id, { active: !c.active })}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </ActionIconButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                      <th className="py-3.5 px-5">Institute</th>
                      <th className="py-3.5 px-4">Type &amp; University</th>
                      <th className="py-3.5 px-4 text-right">Branches / Steps</th>
                      <th className="py-3.5 px-4 text-right">Intake &amp; Open Cutoff</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredColleges.map((c) => {
                      const parentUni = state.universities.find((u) => u.id === c.universityId);
                      const colCourses = state.courses.filter((crs) => crs.collegeId === c.id);
                      const colTotalSeats = colCourses.reduce((s, crs) => s + crs.totalSeats, 0);
                      const colFilledSeats = colCourses.reduce((s, crs) => s + crs.filledSeats, 0);
                      const colStepsCount = (c.admissionSteps ?? []).length;
                      const openCutoff = c.categoryCutoffs?.open;
                      const logoKind =
                        c.institutionType === 'Junior College / School'
                          ? 'school'
                          : c.institutionType === 'Skill & Vocational Institute'
                            ? 'skill'
                            : 'college';
                      return (
                        <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <InstitutionLogo code={c.code} color={c.brandColor} kind={logoKind} size="sm" />
                              <div className="min-w-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                                  className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                                >
                                  {c.name}
                                </button>
                                <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                                  {c.code} · {c.aisheCode ?? 'INST'} · {c.district}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-medium text-[#0F172A]">{c.institutionType ?? c.category}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              {parentUni?.code ?? 'UNI'} · NAAC {c.naacGrade ?? 'A'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap text-[#334155]">
                            {colCourses.length} Br. · {colStepsCount} Steps
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                            <div className="font-semibold text-[#0F294A]">
                              {Math.max(0, colTotalSeats - colFilledSeats)} / {colTotalSeats} Open
                            </div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              {typeof openCutoff === 'number' ? `Open Cutoff ${openCutoff}%` : 'Merit Based'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusText status={c.approvalStatus === 'Pending' ? 'Pending' : c.active ? 'Active' : 'Rejected'} />
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <ActionIconButton
                                tone="navy"
                                title="View Institute Details"
                                onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </ActionIconButton>
                              <ActionIconButton
                                tone="edit"
                                title="Configure Branches, Category Seats & Cutoffs"
                                onClick={() => onOpenDetail?.({ type: 'college', collegeId: c.id })}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </ActionIconButton>
                              {c.approvalStatus === 'Pending' && canApproveMasterChanges && (
                                <ActionIconButton
                                  tone="approve"
                                  title="Approve Institute"
                                  onClick={() => updateCollege(c.id, { approvalStatus: 'Approved', active: true })}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                </ActionIconButton>
                              )}
                              <ActionIconButton
                                tone={c.active ? 'powerActive' : 'powerInactive'}
                                title={c.active ? 'Deactivate Institute' : 'Activate Institute'}
                                onClick={() => updateCollege(c.id, { active: !c.active })}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </ActionIconButton>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ACADEMIC SESSIONS, COURSES, DEPARTMENTS, SUBJECTS & SEAT CAPACITIES (SRS 4.2 & 4.3) */}
      {subTab === 'sessions_courses' && (
        <div className="space-y-5">
          {/* Clean Sessions Bar */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#C2571A]" />
                <h3 className="text-sm font-bold text-[#0F294A]">Academic Sessions ({state.sessions.length})</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCourseDrawerPanel((p) => (p === 'session' ? 'none' : 'session'))}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Session</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCourseDrawerPanel((p) => (p === 'course' ? 'none' : 'course'))}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Programme</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {state.sessions.map((ses) => (
                <div key={ses.id} className="rounded-md border border-[#E2E8F0] p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[#0F172A]">{ses.label}</div>
                      <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                        {ses.startDate} → {ses.endDate}
                      </div>
                    </div>
                    <StatusText status={ses.active ? 'Active' : 'Pending'} />
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {!ses.active && (
                      <button
                        type="button"
                        onClick={() => upsertAcademicSession({ ...ses, active: true })}
                        className="px-2.5 py-1 rounded text-[11px] font-semibold border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                      >
                        Set Active
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => upsertAcademicSession({ ...ses, applicationOpen: !ses.applicationOpen })}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                        ses.applicationOpen
                          ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                          : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                      }`}
                    >
                      Apps: {ses.applicationOpen ? 'Open' : 'Closed'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        upsertAcademicSession({ ...ses, correctionWindowOpen: !ses.correctionWindowOpen })
                      }
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                        ses.correctionWindowOpen
                          ? 'bg-[#EEF4FA] text-[#0F294A] border-[#CBD5E1]'
                          : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]'
                      }`}
                    >
                      Correction: {ses.correctionWindowOpen ? 'Open' : 'Closed'}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {courseDrawerPanel === 'session' && (
              <form onSubmit={handleSaveSession} className="pt-4 border-t border-[#E2E8F0] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#0F294A]">Create Academic Session</span>
                  <button
                    type="button"
                    onClick={() => setCourseDrawerPanel('none')}
                    className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    aria-label="Close session form"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={newSesId}
                    onChange={(e) => setNewSesId(e.target.value)}
                    placeholder="SES-2027-28"
                    className="min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                    required
                  />
                  <input
                    type="text"
                    value={newSesLabel}
                    onChange={(e) => setNewSesLabel(e.target.value)}
                    placeholder="Academic Session 2027–28"
                    className="min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                  <input
                    type="date"
                    value={newSesStart}
                    onChange={(e) => setNewSesStart(e.target.value)}
                    className="min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                  <input
                    type="date"
                    value={newSesEnd}
                    onChange={(e) => setNewSesEnd(e.target.value)}
                    className="min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCourseDrawerPanel('none')}
                    className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded cursor-pointer"
                  >
                    Save Session
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Collapsible New Programme Panel */}
          {courseDrawerPanel === 'course' && (
            <form onSubmit={handleAddCourse} className="rounded-lg border border-[#C2571A]/35 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-[#C2571A]" />
                  <span>Add Approved Programme &amp; Seat Intake</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setCourseDrawerPanel('none')}
                  aria-label="Close programme form"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Host Institute *</label>
                  <select
                    value={newCourseCol}
                    onChange={(e) => setNewCourseCol(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    {state.colleges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Programme Level *</label>
                  <select
                    value={newCourseLevel}
                    onChange={(e) => setNewCourseLevel(e.target.value as Course['level'])}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="UG">UG (Undergraduate)</option>
                    <option value="PG">PG (Postgraduate)</option>
                    <option value="Diploma">Diploma / PG Diploma</option>
                    <option value="Integrated">Integrated (5-Year)</option>
                    <option value="PhD">PhD / Doctoral</option>
                    <option value="Jr. College / HSC">Jr. College / HSC</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Programme Title *</label>
                  <input
                    type="text"
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    placeholder="e.g. B.Sc. Data Science (Hons)"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Department</label>
                  <input
                    type="text"
                    value={newCourseDept}
                    onChange={(e) => setNewCourseDept(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Years</label>
                    <input
                      type="number"
                      min="1"
                      max="6"
                      value={newCourseDuration}
                      onChange={(e) => setNewCourseDuration(e.target.value)}
                      className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Seats</label>
                    <input
                      type="number"
                      min="10"
                      max="1000"
                      value={newCourseSeats}
                      onChange={(e) => setNewCourseSeats(e.target.value)}
                      className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Fee (INR)</label>
                    <input
                      type="number"
                      min="500"
                      value={newCourseAdmFee}
                      onChange={(e) => setNewCourseAdmFee(e.target.value)}
                      className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2 py-1.5 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Core Subjects (Comma-Separated)</label>
                  <input
                    type="text"
                    value={newCourseSubjects}
                    onChange={(e) => setNewCourseSubjects(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block font-semibold mb-1">Subject Combinations (Separate tracks with ;)</label>
                  <input
                    type="text"
                    value={newCourseCombos}
                    onChange={(e) => setNewCourseCombos(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCourseDrawerPanel('none')}
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded hover:bg-[#9E4312] cursor-pointer"
                >
                  Save Programme
                </button>
              </div>
            </form>
          )}

          {/* Clean Programme & Seat Matrix Listing */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-bold text-[#0F294A]">
                Programmes &amp; Seat Matrix ({filteredCourses.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={courseSearch}
                    onChange={(e) => {
                      setCourseSearch(e.target.value);
                      setCoursePage(1);
                    }}
                    placeholder="Search branch, code, college..."
                    className="w-full min-h-[34px] pl-8 pr-3 py-1 text-xs rounded border border-[#CBD5E1] bg-white"
                  />
                </div>
                <select
                  value={courseLevelFilter}
                  onChange={(e) => {
                    setCourseLevelFilter(e.target.value);
                    setCoursePage(1);
                  }}
                  aria-label="Filter by programme level"
                  className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs"
                >
                  <option value="ALL">All Levels</option>
                  <option value="UG">UG</option>
                  <option value="PG">PG</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Integrated">Integrated</option>
                  <option value="PhD">PhD</option>
                  <option value="Jr. College / HSC">Jr. College / HSC</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th className="py-3.5 px-5">Programme</th>
                    <th className="py-3.5 px-4">Host Institute</th>
                    <th className="py-3.5 px-4">Level</th>
                    <th className="py-3.5 px-4 text-right">Seats (Filled / Intake)</th>
                    <th className="py-3.5 px-4 text-right">Adm. Fee</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {pagedCourses.map((crs) => {
                    const col = state.colleges.find((c) => c.id === crs.collegeId);
                    const uni = state.universities.find((u) => u.id === crs.universityId);
                    return (
                      <tr key={crs.id} className="hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-3.5 px-5">
                          <button
                            type="button"
                            onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                            className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                          >
                            {crs.name}
                          </button>
                          <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                            {crs.code} · Dept. of {crs.department}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          {col ? (
                            <button
                              type="button"
                              onClick={() => onOpenDetail?.({ type: 'college', collegeId: col.id })}
                              className="text-[#0F294A] font-medium hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                            >
                              {col.name}
                            </button>
                          ) : (
                            <span className="text-[#0F172A] font-medium">Host College</span>
                          )}
                          <div className="text-[11px] text-[#64748B] mt-0.5">{uni?.code ?? 'UNI'}</div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[#334155]">
                          {crs.level} · {crs.durationYears}y
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <span className="font-semibold text-[#0F172A]">
                              {crs.filledSeats} / {crs.totalSeats}
                            </span>
                            <button
                              type="button"
                              title="Decrease seats by 10"
                              onClick={() =>
                                updateCourse(crs.id, { totalSeats: Math.max(crs.filledSeats, crs.totalSeats - 10) })
                              }
                              className="h-6 px-1.5 text-[10px] border border-[#CBD5E1] rounded bg-white hover:bg-[#F1F5F9] cursor-pointer"
                            >
                              -10
                            </button>
                            <button
                              type="button"
                              title="Increase seats by 10"
                              onClick={() => updateCourse(crs.id, { totalSeats: crs.totalSeats + 10 })}
                              className="h-6 px-1.5 text-[10px] border border-[#CBD5E1] rounded bg-white hover:bg-[#EEF4FA] text-[#0F294A] font-semibold cursor-pointer"
                            >
                              +10
                            </button>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          INR {crs.admissionFee.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <ActionIconButton
                              tone="navy"
                              title="View Programme Details"
                              onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </ActionIconButton>
                            {col && (
                              <ActionIconButton
                                tone="edit"
                                title="Configure Branch Seats & Cutoffs in Institute"
                                onClick={() => onOpenDetail?.({ type: 'college', collegeId: col.id })}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </ActionIconButton>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={safeCoursePage}
              totalItems={filteredCourses.length}
              pageSize={tablePageSize}
              onPageChange={setCoursePage}
              itemLabel="programmes"
            />
          </div>
        </div>
      )}

      {/* TAB 3: VERSIONED ELIGIBILITY RULES & LIVE VALIDATOR (SRS 4.3) */}
      {subTab === 'rules' && (
        <div className="space-y-5">
          {/* Clean Action & Filter Bar */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingRuleId(undefined);
                  setRuleDrawerPanel((p) => (p === 'editor' ? 'none' : 'editor'));
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Eligibility Rule</span>
              </button>
              <button
                type="button"
                onClick={() => setRuleDrawerPanel((p) => (p === 'validator' ? 'none' : 'validator'))}
                className={`min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                  ruleDrawerPanel === 'validator'
                    ? 'bg-[#FFF7ED] border-[#C2571A]/40 text-[#C2571A]'
                    : 'bg-white border-[#CBD5E1] text-[#0F294A] hover:bg-[#EEF4FA]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Live Rule Validator</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={ruleUniFilter}
                onChange={(e) => setRuleUniFilter(e.target.value)}
                aria-label="Filter rules by university"
                className="min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
              >
                <option value="ALL">All Universities</option>
                {state.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code} · {u.name}
                  </option>
                ))}
              </select>
              <select
                value={ruleSessionFilter}
                onChange={(e) => setRuleSessionFilter(e.target.value)}
                aria-label="Filter rules by session"
                className="min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
              >
                <option value="ALL">All Sessions</option>
                {state.sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Collapsible Create / Publish New Rule Version Form */}
          {ruleDrawerPanel === 'editor' && (
            <form
              onSubmit={(e) => {
                handleSaveEligibilityRule(e);
                setRuleDrawerPanel('none');
              }}
              className="rounded-lg border border-[#0F294A]/30 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <History className="w-4 h-4 text-[#C2571A]" />
                  <span>
                    {editingRuleId
                      ? `Publish New Version for ${editingRuleId} (Archives Current Version)`
                      : 'Configure University & Session Eligibility Rule'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setEditingRuleId(undefined);
                    setRuleDrawerPanel('none');
                  }}
                  aria-label="Close rule editor"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Programme / Course *</label>
                  <select
                    value={ruleCourseId}
                    onChange={(e) => setRuleCourseId(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    {state.courses.map((c) => {
                      const u = state.universities.find((uni) => uni.id === c.universityId);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({u?.code ?? c.universityId})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Academic Session *</label>
                  <select
                    value={ruleSessionId}
                    onChange={(e) => setRuleSessionId(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    {state.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Effective Date *</label>
                  <input
                    type="date"
                    value={ruleEffectiveDate}
                    onChange={(e) => setRuleEffectiveDate(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Qualifying Examination *</label>
                  <input
                    type="text"
                    value={ruleQualExam}
                    onChange={(e) => setRuleQualExam(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Min Gen %</label>
                    <input
                      type="number"
                      min="33"
                      max="100"
                      value={ruleMinGen}
                      onChange={(e) => setRuleMinGen(e.target.value)}
                      className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Min Res %</label>
                    <input
                      type="number"
                      min="33"
                      max="100"
                      value={ruleMinRes}
                      onChange={(e) => setRuleMinRes(e.target.value)}
                      className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Required Prerequisite Subjects</label>
                  <input
                    type="text"
                    value={ruleReqSubjects}
                    onChange={(e) => setRuleReqSubjects(e.target.value)}
                    placeholder="e.g. Physics, Mathematics"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Permitted Streams *</label>
                  <input
                    type="text"
                    value={ruleStreams}
                    onChange={(e) => setRuleStreams(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Merit Formula</label>
                  <input
                    type="text"
                    value={ruleMeritFormula}
                    onChange={(e) => setRuleMeritFormula(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Audit Change Note</label>
                  <input
                    type="text"
                    value={ruleChangeNote}
                    onChange={(e) => setRuleChangeNote(e.target.value)}
                    placeholder="Resolution / revision reason..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block font-semibold mb-1">Other Ordinance Rules</label>
                  <input
                    type="text"
                    value={ruleOtherRules}
                    onChange={(e) => setRuleOtherRules(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRuleId(undefined);
                    setRuleDrawerPanel('none');
                  }}
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                >
                  {editingRuleId ? 'Publish Next Version' : 'Publish Rule'}
                </button>
              </div>
            </form>
          )}

          {/* Collapsible Live Rule Validator */}
          {ruleDrawerPanel === 'validator' && (
            <div className="rounded-lg border border-[#C2571A]/30 bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#C2571A]" />
                  <span>Live Student Eligibility Validator</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setRuleDrawerPanel('none')}
                  aria-label="Close validator"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="col-span-2 sm:col-span-3">
                    <label className="block font-semibold mb-1">Target Programme</label>
                    <select
                      value={simCourseId}
                      onChange={(e) => setSimCourseId(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    >
                      {state.courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} [{c.level}]
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Session</label>
                    <select
                      value={simSessionId}
                      onChange={(e) => setSimSessionId(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2 py-1.5"
                    >
                      {state.sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.id}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Category</label>
                    <select
                      value={simCategory}
                      onChange={(e) => setSimCategory(e.target.value as StudentProfile['category'])}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2 py-1.5"
                    >
                      <option value="General">General</option>
                      <option value="OBC">OBC</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                      <option value="EWS">EWS</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Marks (%)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={simMarks}
                      onChange={(e) => setSimMarks(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Stream</label>
                    <input
                      type="text"
                      value={simStream}
                      onChange={(e) => setSimStream(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block font-semibold mb-1">Qualifying Exam</label>
                    <input
                      type="text"
                      value={simQualExam}
                      onChange={(e) => setSimQualExam(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <label className="block font-semibold mb-1">Subjects Studied</label>
                    <input
                      type="text"
                      value={simSubjects}
                      onChange={(e) => setSimSubjects(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    />
                  </div>
                </div>

                <div
                  className={`lg:col-span-5 rounded-md border p-4 text-xs space-y-2 ${
                    simEvaluation.eligible
                      ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                      : 'border-[#FECACA] bg-[#FEF2F2]'
                  }`}
                >
                  <div
                    className={`font-bold flex items-center gap-1.5 ${
                      simEvaluation.eligible ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {simEvaluation.eligible ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{simEvaluation.summary}</span>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    {simEvaluation.checks.map((chk, i) => (
                      <li
                        key={i}
                        className={`text-[11px] ${chk.passed ? 'text-[#166534]' : 'text-[#991B1B] font-medium'}`}
                      >
                        {chk.passed ? '✓' : '✕'} <strong>{chk.label}:</strong> {chk.detail}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Clean Versioned Eligibility Rules Registry */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-sm font-bold text-[#0F294A]">
              Eligibility Rules Registry ({filteredRules.length})
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th className="py-3.5 px-5">Programme &amp; Scope</th>
                    <th className="py-3.5 px-4">Version &amp; Effective</th>
                    <th className="py-3.5 px-4">Qualifying Exam &amp; Subjects</th>
                    <th className="py-3.5 px-4 text-right">Min % (Gen / Res)</th>
                    <th className="py-3.5 px-4">Permitted Streams</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filteredRules.map((r) => {
                    const crs = state.courses.find((c) => c.id === r.courseId);
                    const uni = state.universities.find((u) => u.id === (r.universityId ?? crs?.universityId));
                    const historyCount = r.history?.length ?? 0;
                    const isExpanded = expandedHistoryRuleId === r.id;
                    return (
                      <React.Fragment key={r.id}>
                        <tr className="hover:bg-[#F8FAFC] transition-colors">
                          <td className="py-3.5 px-5">
                            {crs ? (
                              <button
                                type="button"
                                onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                                className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                              >
                                {crs.name}
                              </button>
                            ) : (
                              <div className="font-semibold text-[#0F172A]">{r.courseId}</div>
                            )}
                            <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                              {uni?.code ?? 'UNI'} · {r.sessionId ?? 'SES-2026-27'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono whitespace-nowrap">
                            <div className="font-semibold text-[#0F294A]">{r.version}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">{r.effectiveDate}</div>
                          </td>
                          <td className="py-3.5 px-4 text-[#334155]">
                            <div className="font-medium">{r.qualifyingExam ?? '12th Senior Secondary'}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              {r.requiredSubjects && r.requiredSubjects.length > 0
                                ? r.requiredSubjects.join(', ')
                                : 'No mandatory subject'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap font-semibold text-[#0F294A]">
                            {r.minMarksGeneral}% / {r.minMarksReserved}%
                          </td>
                          <td className="py-3.5 px-4 text-[#475569] max-w-[220px] truncate" title={r.requiredStreams.join(', ')}>
                            {r.requiredStreams.join(', ')}
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <ActionIconButton
                                tone="edit"
                                title="Edit / Publish New Rule Version"
                                onClick={() => loadRuleIntoEditor(r)}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </ActionIconButton>
                              <ActionIconButton
                                tone={isExpanded ? 'navy' : 'neutral'}
                                title={`View Version Audit History (${historyCount} archived)`}
                                onClick={() => setExpandedHistoryRuleId(isExpanded ? null : r.id)}
                              >
                                <History className="w-3.5 h-3.5" />
                              </ActionIconButton>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#F8FAFC]">
                            <td colSpan={6} className="px-6 py-4">
                              <div className="text-[11px] font-bold text-[#0F294A] mb-2">
                                Version History — {r.id} ({historyCount} archived)
                              </div>
                              {historyCount === 0 ? (
                                <p className="text-xs text-[#64748B]">
                                  No superseded versions yet. Click the Edit icon to publish an updated ordinance.
                                </p>
                              ) : (
                                <div className="space-y-1.5">
                                  {(r.history ?? []).map((h, hi) => (
                                    <div
                                      key={hi}
                                      className="rounded border border-[#E2E8F0] bg-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                    >
                                      <div>
                                        <span className="font-mono font-bold text-[#0F294A]">{h.version}</span>{' '}
                                        <span className="text-[#64748B]">({h.effectiveDate})</span> ·{' '}
                                        <span className="font-mono">
                                          Min {h.minMarksGeneral}%/{h.minMarksReserved}%
                                        </span>
                                      </div>
                                      <div className="text-[#475569]">
                                        {h.changeNote} — <em>{h.updatedBy}</em>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONTROLLED MASTER-DATA UPDATE & APPROVAL WORKFLOWS (SRS 4.2) */}
      {subTab === 'approvals' && (
        <div className="space-y-5">
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-[#0F294A]">
                Master-Data Approval Queue ({state.masterChangeRequests.length})
              </div>
              <div className="text-xs text-[#64748B] mt-0.5">
                {pendingApprovalsCount} pending statutory review · All approvals are logged to the immutable audit trail.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowChangeReqForm((prev) => !prev)}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Change Request</span>
            </button>
          </div>

          {showChangeReqForm && (
            <form
              onSubmit={(e) => {
                handleSubmitMasterRequest(e);
                setShowChangeReqForm(false);
              }}
              className="rounded-lg border border-[#0F294A]/30 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0]">
                <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-[#C2571A]" />
                  <span>Submit Controlled Master-Data Change Request</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowChangeReqForm(false)}
                  aria-label="Close change request form"
                  className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Master Entity</label>
                  <select
                    value={mcrEntityType}
                    onChange={(e) => setMcrEntityType(e.target.value as MasterChangeRequest['entityType'])}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="Course">Course / Seat Intake</option>
                    <option value="College">College Master</option>
                    <option value="University">University Master</option>
                    <option value="Session">Academic Session</option>
                    <option value="EligibilityRule">Eligibility Rule</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Change Type</label>
                  <select
                    value={mcrActionType}
                    onChange={(e) => setMcrActionType(e.target.value as MasterChangeRequest['actionType'])}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="Update">Update</option>
                    <option value="Create">Create</option>
                    <option value="StatusChange">Status Change</option>
                  </select>
                </div>
                {mcrEntityType === 'Course' && mcrActionType === 'Update' && (
                  <>
                    <div>
                      <label className="block font-semibold mb-1">Target Programme</label>
                      <select
                        value={mcrTargetCourseId}
                        onChange={(e) => setMcrTargetCourseId(e.target.value)}
                        className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2 py-1.5"
                      >
                        {state.courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.totalSeats} seats)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Seat +Delta</label>
                      <input
                        type="number"
                        min="0"
                        max="200"
                        value={mcrSeatDelta}
                        onChange={(e) => setMcrSeatDelta(e.target.value)}
                        className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                      />
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Change Request Title *</label>
                  <input
                    type="text"
                    value={mcrTitle}
                    onChange={(e) => setMcrTitle(e.target.value)}
                    placeholder="e.g. Expand B.Com. Sanctioned Intake by 15 Seats"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Official Justification &amp; Gazette Reference *</label>
                  <input
                    type="text"
                    value={mcrSummary}
                    onChange={(e) => setMcrSummary(e.target.value)}
                    placeholder="Committee approval or statutory order reference..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowChangeReqForm(false)}
                  className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                >
                  Submit Request
                </button>
              </div>
            </form>
          )}

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden divide-y divide-[#E2E8F0]">
            {state.masterChangeRequests.map((req) => (
              <div key={req.id} className="p-5 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-[#64748B]">
                      {req.id} · {req.entityType} ({req.actionType}) · {formatDateDDMMYYYY(req.requestedAt)}
                    </div>
                    <div className="text-sm font-bold text-[#0F172A] mt-0.5">{req.title}</div>
                  </div>
                  <StatusText status={req.status} />
                </div>
                <p className="text-[#334155] leading-relaxed">{req.summary}</p>
                <div className="text-[11px] text-[#64748B]">
                  Submitted by <strong>{req.requestedBy}</strong> ({ROLE_LABELS[req.requestedRole]?.en ?? req.requestedRole})
                  {req.appliedDelta?.seatIncrease ? (
                    <span className="ml-2 font-mono font-semibold text-[#0F294A]">
                      · Auto-applies +{req.appliedDelta.seatIncrease} seats on approval
                    </span>
                  ) : null}
                </div>

                {req.status === 'Pending' && canApproveMasterChanges ? (
                  <div className="pt-3 border-t border-[#F1F5F9] flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={reviewRemarksMap[req.id] ?? ''}
                      onChange={(e) =>
                        setReviewRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                      }
                      placeholder="Approving officer remarks / gazette ref..."
                      className="flex-1 min-h-[36px] rounded border border-[#CBD5E1] px-3 py-1.5 text-xs"
                    />
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          reviewMasterChangeRequest(req.id, 'Approved', reviewRemarksMap[req.id] ?? '')
                        }
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          reviewMasterChangeRequest(req.id, 'Rejected', reviewRemarksMap[req.id] ?? '')
                        }
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] rounded hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ) : req.reviewedBy ? (
                  <div className="rounded bg-[#F8FAFC] border border-[#E2E8F0] px-3.5 py-2 text-[11px] text-[#475569]">
                    <strong>{req.status}</strong> by {req.reviewedBy} on {formatDateDDMMYYYY(req.reviewedAt)} — {req.reviewRemarks}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: USERS & 10-ROLE RBAC */}
      {subTab === 'users' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-bold text-[#0F294A]">
                Portal Accounts &amp; Role Access ({filteredUsers.length})
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => {
                      setUserSearch(e.target.value);
                      setUserPage(1);
                    }}
                    placeholder="Search user name, ID, email..."
                    className="w-full min-h-[34px] pl-8 pr-3 py-1 text-xs rounded border border-[#CBD5E1] bg-white"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => {
                    setUserRoleFilter(e.target.value);
                    setUserPage(1);
                  }}
                  aria-label="Filter users by role"
                  className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs"
                >
                  <option value="ALL">All Roles</option>
                  {Object.entries(ROLE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th className="py-3.5 px-5">User Account</th>
                    <th className="py-3.5 px-4">Assigned Role</th>
                    <th className="py-3.5 px-4">Tenant Scope</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {pagedUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3.5 px-5">
                        <button
                          type="button"
                          onClick={() =>
                            u.studentId
                              ? onOpenDetail?.({ type: 'student', studentId: u.studentId })
                              : setInspectUser(u)
                          }
                          className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                        >
                          {u.name}
                        </button>
                        <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                          {u.id} · {u.email}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0F294A] whitespace-nowrap">
                        {ROLE_LABELS[u.role].en}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#475569] whitespace-nowrap">
                        {u.collegeId ?? u.universityId ?? u.studentId ?? 'State-Wide'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusText status={u.active ? 'Active' : 'Rejected'} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <ActionIconButton
                            tone="navy"
                            title={u.studentId ? 'View Student Profile & Documents' : 'View Account & Role Details'}
                            onClick={() =>
                              u.studentId
                                ? onOpenDetail?.({ type: 'student', studentId: u.studentId })
                                : setInspectUser(u)
                            }
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </ActionIconButton>
                          {u.collegeId && (
                            <ActionIconButton
                              tone="edit"
                              title="Open Mapped Institute"
                              onClick={() => onOpenDetail?.({ type: 'college', collegeId: u.collegeId! })}
                            >
                              <Building2 className="w-3.5 h-3.5" />
                            </ActionIconButton>
                          )}
                          {!u.collegeId && u.universityId && (
                            <ActionIconButton
                              tone="edit"
                              title="Open Mapped University"
                              onClick={() => onOpenDetail?.({ type: 'university', universityId: u.universityId! })}
                            >
                              <Building2 className="w-3.5 h-3.5" />
                            </ActionIconButton>
                          )}
                          {currentUser?.role === 'super_admin' && u.id !== currentUser.id && (
                            <ActionIconButton
                              tone={u.active ? 'powerActive' : 'powerInactive'}
                              title={u.active ? 'Deactivate User Account' : 'Activate User Account'}
                              onClick={() => toggleUserStatus(u.id)}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </ActionIconButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-[#64748B]">
                        No accounts match your search or role filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <PaginationBar
              currentPage={safeUserPage}
              totalItems={filteredUsers.length}
              pageSize={tablePageSize}
              onPageChange={setUserPage}
              itemLabel="accounts"
            />
          </div>

          {/* User Account Detail Modal (with Dual Close Controls) */}
          {inspectUser && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#091B33]/60 px-4 py-6"
              role="dialog"
              aria-modal="true"
              aria-label="User account details"
              onClick={() => setInspectUser(null)}
            >
              <div
                className="w-full max-w-lg rounded-xl border border-[#CBD5E1] bg-white shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-4 bg-[#0F294A] text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <User className="w-4 h-4 text-[#FDBA74] shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold truncate">{inspectUser.name}</h3>
                      <div className="text-[11px] font-mono text-[#CBD5E1]">
                        {inspectUser.id} · {ROLE_LABELS[inspectUser.role].en}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectUser(null)}
                    aria-label="Close user details"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-md bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Email Address</div>
                      <div className="font-mono font-semibold text-[#0F172A] mt-0.5 break-all">{inspectUser.email}</div>
                    </div>
                    <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Account Status</div>
                      <div className="mt-1">
                        <StatusText status={inspectUser.active ? 'Active' : 'Rejected'} />
                      </div>
                    </div>
                    <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Assigned Role</div>
                      <div className="font-semibold text-[#0F294A] mt-0.5">{ROLE_LABELS[inspectUser.role].en}</div>
                    </div>
                    <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3">
                      <div className="text-[11px] text-[#64748B]">Tenant Scope</div>
                      <div className="font-mono font-semibold text-[#0F294A] mt-0.5">
                        {inspectUser.collegeId ?? inspectUser.universityId ?? inspectUser.studentId ?? 'State-Wide'}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#0F294A]">Recent Activity in Audit Trail</div>
                    <div className="rounded-md border border-[#E2E8F0] divide-y divide-[#F1F5F9] max-h-40 overflow-y-auto">
                      {state.auditLogs
                        .filter((l) => l.actorName === inspectUser.name)
                        .slice(0, 5)
                        .map((log) => (
                          <div key={log.id} className="px-3 py-2 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono font-semibold text-[#0F294A]">{log.action}</span>
                              <span className="text-[#64748B] ml-1.5">{log.details}</span>
                            </div>
                            <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                              {formatDateDDMMYYYY(log.timestamp)}
                            </span>
                          </div>
                        ))}
                      {state.auditLogs.filter((l) => l.actorName === inspectUser.name).length === 0 && (
                        <div className="px-3 py-4 text-center text-[#64748B]">No recent audit events recorded.</div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  {currentUser?.role === 'super_admin' && inspectUser.id !== currentUser.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        toggleUserStatus(inspectUser.id);
                        setInspectUser((prev) => (prev ? { ...prev, active: !prev.active } : null));
                      }}
                      className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                    >
                      {inspectUser.active ? 'Deactivate Account' : 'Activate Account'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#64748B]">Active session account</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectUser(null)}
                    className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ANNUAL SEAT INTAKE REVISIONS & FEE STRUCTURE VERSIONING */}
      {subTab === 'annual_revisions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            {/* 1. Dynamic Annual Seat Intake Revisions */}
            <div className="rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Dynamic Annual Seat Intake Revision (Category Matrix)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Revise sanctioned seats per branch & reservation category (Open, OBC, SC, ST, EWS) for a specific academic year with regulatory reference.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reviseAnnualSeatIntake({
                    sessionId: revSessionId,
                    courseId: revCourseId,
                    categorySeats: {
                      open: Math.max(0, Number(revOpen) || 0),
                      obc: Math.max(0, Number(revObc) || 0),
                      sc: Math.max(0, Number(revSc) || 0),
                      st: Math.max(0, Number(revSt) || 0),
                      ews: Math.max(0, Number(revEws) || 0),
                    },
                    regulatoryRef: revApprovalRef.trim() || 'STATE/SEAT-REV',
                    remarks: revRemarks.trim() || 'Annual seat revision.',
                  });
                }}
                className="p-5 space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Academic Year</label>
                    <select
                      value={revSessionId}
                      onChange={(e) => setRevSessionId(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 font-mono font-semibold text-[#0F294A]"
                    >
                      {ACADEMIC_YEAR_OPTIONS.filter((o) => o.id !== 'ALL').map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Programme / Branch</label>
                    <select
                      value={revCourseId}
                      onChange={(e) => setRevCourseId(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-2"
                    >
                      {state.courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {[
                    { label: 'Open', val: revOpen, set: setRevOpen },
                    { label: 'OBC', val: revObc, set: setRevObc },
                    { label: 'SC', val: revSc, set: setRevSc },
                    { label: 'ST', val: revSt, set: setRevSt },
                    { label: 'EWS', val: revEws, set: setRevEws },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="block font-semibold text-[#475569] mb-1 text-center">{f.label}</label>
                      <input
                        type="number"
                        min={0}
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-center font-mono font-bold text-[#0F294A]"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded bg-[#EEF4FA] border border-[#0F294A]/15 font-mono">
                  <span className="text-[#475569]">Revised Sanctioned Intake Total</span>
                  <span className="font-bold text-[#0F294A] text-sm">
                    {(Number(revOpen) || 0) + (Number(revObc) || 0) + (Number(revSc) || 0) + (Number(revSt) || 0) + (Number(revEws) || 0)} Seats
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Regulatory Approval Ref</label>
                    <input
                      type="text"
                      value={revApprovalRef}
                      onChange={(e) => setRevApprovalRef(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-3 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Revision Remarks</label>
                    <input
                      type="text"
                      value={revRemarks}
                      onChange={(e) => setRevRemarks(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-3 py-1.5"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[38px] py-2 font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Save Annual Seat Intake Revision
                </button>
              </form>

              <div className="border-t border-[#E2E8F0] px-5 py-3 bg-[#F8FAFC] text-[11px] font-bold text-[#0F294A] uppercase tracking-wide">
                Recent Seat Intake Revisions ({(state.seatRevisions ?? []).length})
              </div>
              <div className="divide-y divide-[#E2E8F0] max-h-60 overflow-y-auto">
                {(state.seatRevisions ?? []).slice(0, 8).map((sr) => {
                  const crs = state.courses.find((c) => c.id === sr.courseId);
                  return (
                    <div key={sr.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#0F172A] truncate">
                          {crs?.name ?? sr.courseId} · AY {formatSessionShort(sr.sessionId)}
                        </div>
                        <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                          {sr.regulatoryRef} · Open {sr.categorySeats.open} / OBC {sr.categorySeats.obc} / SC {sr.categorySeats.sc} / ST {sr.categorySeats.st} / EWS {sr.categorySeats.ews}
                        </div>
                      </div>
                      <div className="text-right font-mono shrink-0">
                        <div className="font-bold text-[#15803D]">
                          {sr.totalSeats} Seats ({sr.version})
                        </div>
                        <div className="text-[10px] text-[#64748B]">{formatDateDDMMYYYY(sr.effectiveDate)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2. Annual Fee Structure Versioning */}
            <div className="rounded-lg border border-[#CBD5E1] bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Annual Fee Structure Versioning (Rate-Lock Governance)
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Past payments stay permanently locked to their original year&apos;s version; new admissions and annual promotions use the updated schedule.
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  reviseAnnualFeeSchedule({
                    sessionId: feeSessionId,
                    courseId: feeCourseId,
                    applicationFee: Math.max(0, Number(feeAppInput) || 0),
                    tuitionFee: Math.max(0, Number(feeTuitionInput) || 0),
                    admissionFee: Math.max(0, Number(feeAdmissionInput) || 0),
                    examFee: Math.max(0, Number(feeExamInput) || 0),
                    developmentFee: Math.max(0, Number(feeDevInput) || 0),
                    changeNote: feeChangeNote.trim() || 'Annual fee revision.',
                  });
                }}
                className="p-5 space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Academic Year</label>
                    <select
                      value={feeSessionId}
                      onChange={(e) => setFeeSessionId(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 font-mono font-semibold text-[#0F294A]"
                    >
                      {ACADEMIC_YEAR_OPTIONS.filter((o) => o.id !== 'ALL').map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.shortLabel}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0F172A] mb-1">Programme / Branch</label>
                    <select
                      value={feeCourseId}
                      onChange={(e) => setFeeCourseId(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-2"
                    >
                      {state.courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { label: 'App Fee', val: feeAppInput, set: setFeeAppInput },
                    { label: 'Tuition', val: feeTuitionInput, set: setFeeTuitionInput },
                    { label: 'Admission', val: feeAdmissionInput, set: setFeeAdmissionInput },
                    { label: 'Exam Fee', val: feeExamInput, set: setFeeExamInput },
                    { label: 'Dev. Fee', val: feeDevInput, set: setFeeDevInput },
                  ].map((f) => (
                    <div key={f.label}>
                      <label className="block font-semibold text-[#475569] mb-1">{f.label} (₹)</label>
                      <input
                        type="number"
                        min={0}
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 font-mono font-bold text-[#0F294A]"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-semibold text-[#0F172A] mb-1">Revision Change Note / Resolution Ref</label>
                  <input
                    type="text"
                    value={feeChangeNote}
                    onChange={(e) => setFeeChangeNote(e.target.value)}
                    className="w-full rounded border border-[#CBD5E1] px-3 py-1.5"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[38px] py-2 font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                >
                  Publish Versioned Annual Fee Schedule
                </button>
              </form>

              <div className="border-t border-[#E2E8F0] px-5 py-3 bg-[#F8FAFC] text-[11px] font-bold text-[#0F294A] uppercase tracking-wide">
                Year-Wise Fee Schedule Versions · AY {formatSessionShort(feeSessionId)}
              </div>
              <div className="divide-y divide-[#E2E8F0] max-h-60 overflow-y-auto">
                {(state.feeSchedules ?? [])
                  .filter((fs) => fs.sessionId === feeSessionId)
                  .slice(0, 8)
                  .map((fs) => {
                    const crs = state.courses.find((c) => c.id === fs.courseId);
                    return (
                      <div key={fs.id} className="px-5 py-3 text-xs flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0F172A] truncate">
                            {crs?.name ?? fs.courseId}{' '}
                            <span className="font-mono text-[#0F294A]">({fs.version})</span>
                          </div>
                          <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                            Tuition ₹{fs.tuitionFee.toLocaleString('en-IN')} · Adm ₹{fs.admissionFee.toLocaleString('en-IN')} · Exam ₹{fs.examFee.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0 text-[10px] text-[#64748B]">
                          <div>{formatDateDDMMYYYY(fs.effectiveDate)}</div>
                          <div className="text-[#15803D] font-semibold">Rate Locked</div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const NoticesPublisherView: React.FC = () => {
  const { state, currentUser, publishNotice, selectedSessionId, setSelectedSessionId } = usePortal();
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState<NoticeCircular['category']>('Admission');
  const [noticeSessionId, setNoticeSessionId] = useState(
    selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId
  );
  const [targetAudience, setTargetAudience] = useState<NonNullable<NoticeCircular['targetAudience']>>('All');
  const [priority, setPriority] = useState<NonNullable<NoticeCircular['priority']>>('Important');
  const [dueDate, setDueDate] = useState('');
  const [summary, setSummary] = useState('');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | 'All' | 'Students' | 'Colleges' | 'Exam Cell'>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 6;

  useEffect(() => {
    if (selectedSessionId !== 'ALL') setNoticeSessionId(selectedSessionId);
    setPage(1);
  }, [selectedSessionId]);

  const filteredNotices = useMemo(() => {
    return state.notices.filter((n) => {
      if (selectedSessionId !== 'ALL' && (n.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (audienceFilter !== 'ALL' && (n.targetAudience ?? 'All') !== audienceFilter) return false;
      return true;
    });
  }, [state.notices, selectedSessionId, audienceFilter]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredNotices.length / pageSize)));
  const pagedNotices = useMemo(
    () => filteredNotices.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredNotices, safePage]
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    publishNotice({
      title: title.trim(),
      titleHi: titleHi.trim() || undefined,
      scope: currentUser?.collegeId ? 'College' : currentUser?.universityId ? 'University' : 'State Department',
      universityId: currentUser?.universityId,
      collegeId: currentUser?.collegeId,
      category,
      sessionId: noticeSessionId,
      targetAudience,
      priority,
      dueDate: dueDate || undefined,
      summary: summary.trim(),
    });
    setTitle('');
    setTitleHi('');
    setDueDate('');
    setSummary('');
    setPage(1);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handlePublish} className="lg:col-span-5 rounded-lg border border-[#E2E8F0] bg-white p-6 space-y-3 h-fit">
        <h2 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-[#C2571A]" />
          <span>Publish Academic Year Notice / Circular</span>
        </h2>
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Academic Year *</label>
              <select
                value={noticeSessionId}
                onChange={(e) => setNoticeSessionId(e.target.value)}
                className="w-full rounded border border-[#CBD5E1] bg-[#EEF4FA] px-2.5 py-2 font-mono font-semibold text-[#0F294A]"
              >
                {ACADEMIC_YEAR_OPTIONS.filter((o) => o.id !== 'ALL').map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Target Audience *</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as NonNullable<NoticeCircular['targetAudience']>)}
                className="w-full rounded border border-[#CBD5E1] bg-white px-2.5 py-2"
              >
                <option value="All">All Stakeholders</option>
                <option value="Students">Students</option>
                <option value="Colleges">Colleges & Institutes</option>
                <option value="Exam Cell">Exam Cell</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Notice Headline (English) *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Second Round Seat Allotment & Fee Deadline"
              className="w-full rounded border border-[#CBD5E1] px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Notice Headline (Hindi — Optional)</label>
            <input
              type="text"
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              placeholder="द्वितीय चरण सीट आवंटन समय-सारणी"
              className="w-full rounded border border-[#CBD5E1] px-3 py-2"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NoticeCircular['category'])}
                className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-2"
              >
                <option value="Admission">Admission</option>
                <option value="Merit List">Merit List</option>
                <option value="Examination">Examination</option>
                <option value="Promotion">Promotion</option>
                <option value="Finance">Finance</option>
                <option value="General">General</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as NonNullable<NoticeCircular['priority']>)}
                className="w-full rounded border border-[#CBD5E1] bg-white px-2 py-2"
              >
                <option value="Urgent">Urgent</option>
                <option value="Important">Important</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Deadline</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Circular Details *</label>
            <textarea
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Provide official instructions, deadlines, and portal actions..."
              className="w-full rounded border border-[#CBD5E1] px-3 py-2"
              required
            />
          </div>
          <button type="submit" className="w-full py-2.5 text-xs font-semibold text-white bg-[#0F294A] hover:bg-[#163A66] rounded-md cursor-pointer">
            Broadcast to {targetAudience} Dashboards (AY {formatSessionShort(noticeSessionId)})
          </button>
        </div>
      </form>

      <div className="lg:col-span-7 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#0F294A]">
            Published Circulars ({filteredNotices.length})
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedSessionId}
              onChange={(e) => setSelectedSessionId(e.target.value)}
              aria-label="Filter circulars by Academic Year"
              className="rounded border border-[#CBD5E1] bg-[#EEF4FA] px-2.5 py-1.5 text-xs font-mono font-semibold text-[#0F294A]"
            >
              {ACADEMIC_YEAR_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.shortLabel}
                </option>
              ))}
            </select>
            <select
              value={audienceFilter}
              onChange={(e) => {
                setAudienceFilter(e.target.value as typeof audienceFilter);
                setPage(1);
              }}
              aria-label="Filter circulars by Audience"
              className="rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Audiences</option>
              <option value="All">General (All)</option>
              <option value="Students">Students</option>
              <option value="Colleges">Colleges</option>
              <option value="Exam Cell">Exam Cell</option>
            </select>
          </div>
        </div>
        <div className="divide-y divide-[#E2E8F0] px-6 flex-1">
          {pagedNotices.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#64748B]">
              No notices published for this Academic Year and audience filter.
            </div>
          ) : (
            pagedNotices.map((n) => (
              <div key={n.id} className="py-3.5 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <span className="text-[#64748B]">
                    {n.id} · <strong className="text-[#0F294A]">AY {formatSessionShort(n.sessionId ?? 'SES-2026-27')}</strong> ·{' '}
                    {n.category} · Audience: <strong className="text-[#C2571A]">{n.targetAudience ?? 'All'}</strong>
                  </span>
                  <span className="text-[#64748B] tabular-nums">{formatDateDDMMYYYY(n.publishedAt)}</span>
                </div>
                <div className="text-sm font-semibold text-[#0F172A] flex items-center gap-2">
                  <span>{n.title}</span>
                  {n.priority === 'Urgent' && (
                    <span className="text-[10px] font-mono font-bold uppercase text-[#B91C1C]">[URGENT]</span>
                  )}
                </div>
                <p className="text-xs text-[#475569]">{n.summary}</p>
                {n.dueDate && (
                  <div className="text-[11px] font-mono font-semibold text-[#92400E]">
                    Deadline: {formatDateDDMMYYYY(n.dueDate)}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
        <PaginationBar
          currentPage={safePage}
          totalItems={filteredNotices.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="circulars"
        />
      </div>
    </div>
  );
};

export const AuditTrailView: React.FC = () => {
  const { state } = usePortal();
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const modules = useMemo(() => ['ALL', ...Array.from(new Set(state.auditLogs.map((a) => a.module)))], [state.auditLogs]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.auditLogs.filter((a) => {
      if (moduleFilter !== 'ALL' && a.module !== moduleFilter) return false;
      if (!q) return true;
      return (
        a.actorName.toLowerCase().includes(q) ||
        a.action.toLowerCase().includes(q) ||
        a.entityId.toLowerCase().includes(q) ||
        a.details.toLowerCase().includes(q)
      );
    });
  }, [state.auditLogs, moduleFilter, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const pagedRows = useMemo(
    () => rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    [rows, safePage, pageSize]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A] flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#C2571A]" />
            <span>Immutable Security & Activity Audit Trail</span>
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Timestamped log of authentication events, eligibility decisions, merit releases, payment idempotency, and registration approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search actor, entity, action..."
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
          </div>
          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
          >
            {modules.map((m) => (
              <option key={m} value={m}>{m === 'ALL' ? 'All Modules' : m}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `chancellor_audit_trail_${new Date().toISOString().slice(0, 10)}.csv`,
                ['Audit ID', 'Timestamp', 'Actor', 'Role', 'Module', 'Action', 'Entity ID', 'Details'],
                rows.map((r) => [r.id, r.timestamp, r.actorName, r.actorRole, r.module, r.action, r.entityId, r.details])
              )
            }
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Audit CSV</span>
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                <th className="py-3 px-4">Timestamp (UTC)</th>
                <th className="py-3 px-4">Actor & Role</th>
                <th className="py-3 px-4">Module / Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedRows.map((log) => (
                <tr key={log.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4 font-mono tabular-nums text-[#64748B] whitespace-nowrap">
                    {log.timestamp.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-[#0F172A]">{log.actorName}</div>
                    <div className="text-[11px] text-[#64748B]">{ROLE_LABELS[log.actorRole]?.en ?? log.actorRole}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-[#0F294A]">{log.module}</div>
                    <div className="font-mono text-[11px] text-[#C2571A]">{log.action}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono text-[#0F172A] whitespace-nowrap">{log.entityId}</td>
                  <td className="py-2.5 px-4 text-[#334155]">{log.details}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-[#64748B]">
                    No audit records match your current search or module filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={safePage}
          totalItems={rows.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={setPageSize}
          onPageChange={setPage}
          itemLabel="audit logs"
        />
      </div>
    </div>
  );
};
