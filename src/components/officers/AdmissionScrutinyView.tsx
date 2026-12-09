import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sparkles,
  Search,
  Award,
  CheckSquare,
  XCircle,
  Eye,
  Check,
  AlertTriangle,
  RefreshCw,
  User,
  ExternalLink,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Download,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { runAdmissionScrutinyDecision } from '../../services/decisionsApi';
import {
  ApiErrorAlert,
  DecisionChoiceBlock,
  DecisionNoulRow,
  DecisionRubricBlock,
  StatusText,
} from '../StatusText';
import { PaginationBar } from '../PaginationBar';
import { KeyDetailHighlights } from '../KeyDetailHighlights';
import { DocumentPreviewModal } from '../DocumentPreviewModal';
import { DetailRoute } from '../InnerDetailPages';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat';
import { StudentAvatar } from '../StudentAvatar';
import { ACADEMIC_YEAR_OPTIONS, formatSessionShort } from '../../data/annualLifecycleSeed';

interface AdmissionScrutinyViewProps {
  defaultTab?: 'scrutiny' | 'merit';
  onOpenDetail?: (route: DetailRoute) => void;
}

const REJECTION_REASON_PRESETS = [
  'Blurry or unreadable scan — please upload a sharp copy.',
  'Cropped page or missing board / issuing authority seal.',
  'Candidate name or marks do not match the application form.',
  'Expired or invalid certificate — upload current valid document.',
  'Incorrect document uploaded for this checklist item.',
];

export const AdmissionScrutinyView: React.FC<AdmissionScrutinyViewProps> = ({
  defaultTab = 'scrutiny',
  onOpenDetail,
}) => {
  const {
    state,
    currentUser,
    verifyApplicationDocument,
    verifyAllApplicationDocuments,
    updateApplicationScrutiny,
    bulkUpdateApplicationScrutiny,
    saveAdmissionDecisionReport,
    generateMeritList,
    publishMeritList,
    notify,
    selectedSessionId,
    setSelectedSessionId,
    getCourseSeatsForSession,
  } = usePortal();

  const [tab, setTab] = useState<'scrutiny' | 'merit'>(defaultTab);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [queuePage, setQueuePage] = useState(1);
  const queuePageSize = 10;

  // Slide-over Side Detail Drawer state
  const [drawerAppId, setDrawerAppId] = useState<string | null>(null);
  const [drawerMeritId, setDrawerMeritId] = useState<string | null>(null);
  const [meritDrawerSearch, setMeritDrawerSearch] = useState('');

  const [selectedBulkIds, setSelectedBulkIds] = useState<Set<string>>(new Set());
  const [remarks, setRemarks] = useState('');
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Per-Document Verification Checklist State inside Drawer
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [previewDocIdx, setPreviewDocIdx] = useState<number | null>(null);

  // Merit Generator Controls
  const [meritCourseId, setMeritCourseId] = useState('');
  const [meritType, setMeritType] = useState<'Provisional' | 'Final'>('Provisional');
  const [meritSearch, setMeritSearch] = useState('');

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  // Close active slide-over drawer with Escape (unless preview modal is open on top)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && previewDocIdx === null) {
        if (drawerAppId) setDrawerAppId(null);
        else if (drawerMeritId) setDrawerMeritId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerAppId, drawerMeritId, previewDocIdx]);

  // Reset transient selection/drawer state when Academic Year changes
  useEffect(() => {
    setDrawerAppId(null);
    setDrawerMeritId(null);
    setSelectedBulkIds(new Set());
    setQueuePage(1);
  }, [selectedSessionId]);

  // Strict Multi-Tenant + Academic Year Scope Enforcement
  const scopedApplications = useMemo(() => {
    return state.applications.filter((app) => {
      if (selectedSessionId !== 'ALL' && app.sessionId !== selectedSessionId) return false;
      const uniId = app.allottedUniversityId ?? app.preferences[0]?.universityId;
      const colId = app.allottedCollegeId ?? app.preferences[0]?.collegeId;
      if (currentUser?.collegeId && colId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && uniId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.applications, currentUser, selectedSessionId]);

  const studentById = useMemo(
    () => new Map(state.students.map((s) => [s.id, s])),
    [state.students]
  );

  const courseById = useMemo(
    () => new Map(state.courses.map((c) => [c.id, c])),
    [state.courses]
  );

  const collegeById = useMemo(
    () => new Map(state.colleges.map((c) => [c.id, c])),
    [state.colleges]
  );

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedApplications.filter((a) => {
      if (statusFilter === 'docs_attention') {
        const hasRejected = a.documents.some((d) => d.verified === 'Rejected');
        const hasReuploaded = a.documents.some((d) => Boolean(d.reuploadedAt) && d.verified === 'Pending');
        if (!hasRejected && !hasReuploaded && a.status !== 'correction_required') return false;
      } else if (statusFilter !== 'all' && a.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const stu = studentById.get(a.studentId);
      const cid = a.allottedCourseId ?? a.preferences[0]?.courseId;
      const crs = cid ? courseById.get(cid) : undefined;
      return (
        a.id.toLowerCase().includes(q) ||
        a.studentName.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q) ||
        (stu?.apaarId?.toLowerCase().includes(q) ?? false) ||
        (crs?.name.toLowerCase().includes(q) ?? false) ||
        (crs?.code.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedApplications, search, statusFilter, studentById, courseById]);

  const safeQueuePage = Math.min(queuePage, Math.max(1, Math.ceil(filteredApps.length / queuePageSize)));
  const pagedApps = useMemo(
    () => filteredApps.slice((safeQueuePage - 1) * queuePageSize, safeQueuePage * queuePageSize),
    [filteredApps, safeQueuePage]
  );

  // KPI metrics for Scrutiny Queue
  const scrutinyStats = useMemo(() => {
    const total = scopedApplications.length;
    const underScrutiny = scopedApplications.filter((a) => a.status === 'under_scrutiny').length;
    const docsAttention = scopedApplications.filter(
      (a) =>
        a.status === 'correction_required' ||
        a.documents.some((d) => d.verified === 'Rejected') ||
        a.documents.some((d) => Boolean(d.reuploadedAt) && d.verified === 'Pending')
    ).length;
    const approvedOrAhead = scopedApplications.filter((a) =>
      ['eligible', 'merit_selected', 'admission_confirmed', 'registered'].includes(a.status)
    ).length;
    return { total, underScrutiny, docsAttention, approvedOrAhead };
  }, [scopedApplications]);

  // Active Application inside Slide-Over Drawer
  const drawerApp = useMemo(
    () => (drawerAppId ? scopedApplications.find((a) => a.id === drawerAppId) ?? null : null),
    [scopedApplications, drawerAppId]
  );

  const drawerIndex = useMemo(
    () => (drawerApp ? filteredApps.findIndex((a) => a.id === drawerApp.id) : -1),
    [filteredApps, drawerApp]
  );

  useEffect(() => {
    setRemarks(drawerApp?.scrutinyRemarks ?? '');
    setRejectingDocId(null);
    setRejectReason('');
    setPreviewDocIdx(null);
    setApiError(null);
  }, [drawerApp?.id]);

  const activeCourse = useMemo(() => {
    if (!drawerApp) return null;
    const cid = drawerApp.allottedCourseId ?? drawerApp.preferences[0]?.courseId;
    return cid ? courseById.get(cid) ?? null : null;
  }, [drawerApp, courseById]);

  const activeRule = useMemo(() => {
    if (!activeCourse) return null;
    const found = state.eligibilityRules.find((r) => r.courseId === activeCourse.id);
    if (found) return found;
    return {
      id: `RULE-${activeCourse.code}`,
      courseId: activeCourse.id,
      sessionId: drawerApp?.sessionId ?? 'SES-2026-27',
      version: 'v1.0',
      effectiveDate: '2026-06-01',
      minMarksGeneral: activeCourse.categoryCutoffs?.open ?? 50,
      minMarksReserved: activeCourse.categoryCutoffs?.sc ?? 45,
      requiredStreams: ['Science', 'Commerce', 'Arts'],
      mandatoryDocuments: ['10th Marksheet', '12th Marksheet', 'Photograph', 'Signature'],
      meritFormula: 'Qualifying Percentage Marks (100% weightage)',
    };
  }, [activeCourse, state.eligibilityRules, drawerApp?.sessionId]);

  const docSummary = useMemo(() => {
    if (!drawerApp) {
      return { total: 0, verified: 0, pending: 0, rejected: 0, pct: 0, missingMandatory: [] as string[] };
    }
    const total = drawerApp.documents.length;
    const verified = drawerApp.documents.filter((d) => d.verified === 'Verified').length;
    const pending = drawerApp.documents.filter((d) => d.verified === 'Pending').length;
    const rejected = drawerApp.documents.filter((d) => d.verified === 'Rejected').length;
    const pct = total > 0 ? Math.round((verified / total) * 100) : 0;
    const missingMandatory = (activeRule?.mandatoryDocuments ?? []).filter(
      (req) => !drawerApp.documents.some((d) => d.docType.toLowerCase() === req.toLowerCase())
    );
    return { total, verified, pending, rejected, pct, missingMandatory };
  }, [drawerApp, activeRule]);

  const scopedCourses = useMemo(() => {
    return state.courses.filter((c) => {
      if (currentUser?.collegeId && c.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && c.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.courses, currentUser]);

  const scopedMeritLists = useMemo(() => {
    const q = meritSearch.trim().toLowerCase();
    return state.meritLists.filter((m) => {
      if (selectedSessionId !== 'ALL' && m.sessionId !== selectedSessionId) return false;
      if (currentUser?.collegeId && m.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && m.universityId !== currentUser.universityId) return false;
      if (!q) return true;
      const crs = courseById.get(m.courseId);
      const col = collegeById.get(m.collegeId);
      return (
        m.id.toLowerCase().includes(q) ||
        m.listType.toLowerCase().includes(q) ||
        (crs?.name.toLowerCase().includes(q) ?? false) ||
        (col?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [state.meritLists, currentUser, selectedSessionId, meritSearch, courseById, collegeById]);

  const drawerMerit = useMemo(
    () => (drawerMeritId ? state.meritLists.find((m) => m.id === drawerMeritId) ?? null : null),
    [state.meritLists, drawerMeritId]
  );

  useEffect(() => {
    if (scopedCourses.length > 0 && !scopedCourses.some((c) => c.id === meritCourseId)) {
      setMeritCourseId(scopedCourses[0].id);
    }
  }, [scopedCourses, meritCourseId]);

  const toggleBulkSelect = (appId: string) => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(appId)) next.delete(appId);
      else next.add(appId);
      return next;
    });
  };

  const allOnPageSelected = pagedApps.length > 0 && pagedApps.every((a) => selectedBulkIds.has(a.id));

  const toggleAllOnPage = () => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) {
        pagedApps.forEach((a) => next.delete(a.id));
      } else {
        pagedApps.forEach((a) => next.add(a.id));
      }
      return next;
    });
  };

  const handleConfirmRejectDoc = (docId: string) => {
    if (!drawerApp) return;
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      notify('Please select or enter a specific rejection reason before notifying the student.', 'warning');
      return;
    }
    verifyApplicationDocument(drawerApp.id, docId, 'Rejected', trimmed);
    setRejectingDocId(null);
    setRejectReason('');
  };

  const handleRunDecisionCheck = async () => {
    if (!drawerApp || !activeRule || !activeCourse) {
      notify('Course eligibility rule metadata is unavailable for this application.', 'warning');
      return;
    }
    setApiError(null);
    setEvaluatingId(drawerApp.id);
    try {
      const student = studentById.get(drawerApp.studentId);
      const sampleWithData = drawerApp.documents.find((d) => Boolean(d.previewBase64));
      const report = await runAdmissionScrutinyDecision({
        application: drawerApp,
        rule: { ...activeRule, courseName: activeCourse.name },
        student,
        documentSample: sampleWithData?.previewBase64
          ? { base64: sampleWithData.previewBase64, mimeType: sampleWithData.mimeType }
          : undefined,
      });
      saveAdmissionDecisionReport(drawerApp.id, report);
      notify(`Calibrated eligibility & document evaluation completed for ${drawerApp.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleExportMeritCsv = (mlId: string) => {
    const ml = state.meritLists.find((m) => m.id === mlId);
    if (!ml) return;
    const header = ['Rank', 'Application No', 'Student ID', 'Student Name', 'Category', 'Marks %', 'Merit Score', 'Allocation'];
    const rows = ml.entries.map((e) => [
      String(e.rank),
      e.applicationId,
      e.studentId,
      `"${e.studentName.replace(/"/g, '""')}"`,
      e.category,
      e.percentageMarks.toFixed(1),
      e.meritScore.toFixed(2),
      e.allocationStatus,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ml.id}_${ml.listType.toLowerCase()}_merit.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stepDrawerApp = (direction: -1 | 1) => {
    if (drawerIndex < 0) return;
    const nextIdx = drawerIndex + direction;
    if (nextIdx >= 0 && nextIdx < filteredApps.length) {
      setDrawerAppId(filteredApps[nextIdx].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">Admission Scrutiny, Document Checklist & Merit Engine</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Tenant Scope:{' '}
            <span className="font-mono font-semibold text-[#0F294A]">
              {currentUser?.collegeId ?? currentUser?.universityId ?? 'State-Wide'}
            </span>{' '}
            · Click the quick-inspect icon for side scrutiny or open the full detail page
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-md bg-[#EEF2F6] overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('scrutiny')}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'scrutiny' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569] hover:text-[#0F294A]'
            }`}
          >
            Scrutiny & Checklist ({scopedApplications.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('merit')}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'merit' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569] hover:text-[#0F294A]'
            }`}
          >
            Merit Lists & Seats ({scopedMeritLists.length})
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: CLEAN FULL-WIDTH SCRUTINY QUEUE TABLE                          */}
      {/* ===================================================================== */}
      {tab === 'scrutiny' && (
        <div className="space-y-5">
          {/* Interactive KPI Filter Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setQueuePage(1);
              }}
              className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
                statusFilter === 'all' ? 'border-[#0F294A] ring-1 ring-[#0F294A]/20' : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Total Applications</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#0F294A] mt-1">{scrutinyStats.total}</div>
              <div className="text-[11px] text-[#64748B] mt-0.5">All scoped intake records</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('under_scrutiny');
                setQueuePage(1);
              }}
              className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
                statusFilter === 'under_scrutiny'
                  ? 'border-[#C2571A] ring-1 ring-[#C2571A]/20'
                  : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Under Scrutiny</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#C2571A] mt-1">
                {scrutinyStats.underScrutiny}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Awaiting officer review</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('docs_attention');
                setQueuePage(1);
              }}
              className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
                statusFilter === 'docs_attention'
                  ? 'border-[#B91C1C] ring-1 ring-[#B91C1C]/20'
                  : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Docs Action / Re-upload</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#B91C1C] mt-1">
                {scrutinyStats.docsAttention}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Rejected or newly re-uploaded</div>
            </button>

            <button
              type="button"
              onClick={() => {
                setStatusFilter('eligible');
                setQueuePage(1);
              }}
              className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
                statusFilter === 'eligible'
                  ? 'border-[#15803D] ring-1 ring-[#15803D]/20'
                  : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Eligible & Confirmed</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#15803D] mt-1">
                {scrutinyStats.approvedOrAhead}
              </div>
              <div className="text-[11px] text-[#64748B] mt-0.5">Cleared for merit & admission</div>
            </button>
          </div>

          {/* Bulk Action Bar (Visible only when rows selected) */}
          {selectedBulkIds.size > 0 && (
            <div className="rounded-lg border border-[#0F294A]/30 bg-[#EEF4FA] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="font-semibold text-[#0F294A] inline-flex items-center gap-2">
                <CheckSquare className="w-4 h-4" />
                <span>{selectedBulkIds.size} application{selectedBulkIds.size > 1 ? 's' : ''} selected for bulk action</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateApplicationScrutiny(
                      Array.from(selectedBulkIds),
                      'eligible',
                      'Bulk verified eligible by admission scrutiny committee.'
                    );
                    setSelectedBulkIds(new Set());
                  }}
                  className="px-3 py-1.5 font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                >
                  Approve Eligible
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateApplicationScrutiny(
                      Array.from(selectedBulkIds),
                      'correction_required',
                      'Bulk flagged for document correction window.'
                    );
                    setSelectedBulkIds(new Set());
                  }}
                  className="px-3 py-1.5 font-semibold text-white bg-[#B45309] rounded hover:bg-[#92400E] cursor-pointer"
                >
                  Flag Correction
                </button>
                <button
                  type="button"
                  onClick={() => {
                    bulkUpdateApplicationScrutiny(
                      Array.from(selectedBulkIds),
                      'rejected',
                      'Bulk rejected — eligibility criteria not met.'
                    );
                    setSelectedBulkIds(new Set());
                  }}
                  className="px-3 py-1.5 font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-white rounded hover:bg-[#FEF2F2] cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBulkIds(new Set())}
                  className="px-2.5 py-1.5 font-semibold text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Main Full-Width Scrutiny Table Card */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            {/* Table Toolbar */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setQueuePage(1);
                  }}
                  placeholder="Search Application ID, Student Name, APAAR ID or Course..."
                  className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  aria-label="Filter applications by Academic Year"
                  className="rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 text-xs font-mono font-semibold text-[#0F294A]"
                >
                  {ACADEMIC_YEAR_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setQueuePage(1);
                  }}
                  aria-label="Filter applications by status"
                  className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
                >
                  <option value="all">All Statuses ({scopedApplications.length})</option>
                  <option value="under_scrutiny">Under Scrutiny</option>
                  <option value="docs_attention">Docs Rejected / Re-uploaded</option>
                  <option value="correction_required">Correction Required</option>
                  <option value="eligible">Eligible</option>
                  <option value="merit_selected">Merit Selected</option>
                  <option value="admission_confirmed">Admission Confirmed</option>
                  <option value="registered">Registered</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            {/* Responsive Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleAllOnPage}
                        aria-label="Select all applications on this page"
                        className="rounded border-[#94A3B8] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 font-semibold">Application & Date</th>
                    <th className="py-3 px-4 font-semibold">Candidate & APAAR</th>
                    <th className="py-3 px-4 font-semibold">Programme & Marks</th>
                    <th className="py-3 px-4 font-semibold">Document Checklist</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {pagedApps.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-xs text-[#64748B]">
                        No applications match your current search or status filter.
                      </td>
                    </tr>
                  ) : (
                    pagedApps.map((app) => {
                      const student = studentById.get(app.studentId);
                      const cid = app.allottedCourseId ?? app.preferences[0]?.courseId;
                      const course = cid ? courseById.get(cid) : undefined;
                      const totalDocs = app.documents.length;
                      const verifiedDocs = app.documents.filter((d) => d.verified === 'Verified').length;
                      const rejectedDocs = app.documents.filter((d) => d.verified === 'Rejected').length;
                      const reuploadedDocs = app.documents.filter(
                        (d) => Boolean(d.reuploadedAt) && d.verified === 'Pending'
                      ).length;
                      const pct = totalDocs > 0 ? Math.round((verifiedDocs / totalDocs) * 100) : 0;
                      const isDrawerActive = drawerAppId === app.id;

                      return (
                        <tr
                          key={app.id}
                          onClick={() => setDrawerAppId(app.id)}
                          className={`transition-colors cursor-pointer ${
                            isDrawerActive ? 'bg-[#EEF4FA]/70' : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedBulkIds.has(app.id)}
                              onChange={() => toggleBulkSelect(app.id)}
                              aria-label={`Select ${app.id}`}
                              className="rounded border-[#94A3B8] cursor-pointer"
                            />
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-[#0F294A]">{app.id}</div>
                            <div className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-[#64748B] mt-0.5">
                              <Calendar className="w-3 h-3 text-[#94A3B8]" />
                              <span>{formatDateDDMMYYYY(app.submittedAt)}</span>
                              <span className="text-[#94A3B8]">·</span>
                              <span className="text-[#0F294A] font-semibold">{formatSessionShort(app.sessionId)}</span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <StudentAvatar student={student} fallbackName={app.studentName} size="sm" />
                              <div className="min-w-0">
                                <div className="font-semibold text-[#0F172A] truncate">{app.studentName}</div>
                                <div className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                                  {student?.apaarId ? `APAAR ${student.apaarId}` : app.studentId} · {app.category}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#0F172A] max-w-[220px] truncate" title={course?.name}>
                              {course?.name ?? 'Programme'}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-[#475569] mt-0.5">
                              <strong className="text-[#0F294A]">{app.percentageMarks.toFixed(1)}%</strong> ({app.stream}) · Fee {app.paymentStatus}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 min-w-[165px]">
                            <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                              <span className="font-semibold text-[#0F294A]">
                                {verifiedDocs}/{totalDocs} Verified
                              </span>
                              {rejectedDocs > 0 ? (
                                <span className="font-semibold text-[#B91C1C]">{rejectedDocs} Rejected</span>
                              ) : reuploadedDocs > 0 ? (
                                <span className="font-semibold text-[#0F766E] inline-flex items-center gap-0.5">
                                  <RefreshCw className="w-2.5 h-2.5" /> Re-uploaded
                                </span>
                              ) : (
                                <span className="text-[#64748B]">{pct}%</span>
                              )}
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                              <div
                                className={`h-full transition-all ${
                                  rejectedDocs > 0 ? 'bg-[#B91C1C]' : pct === 100 ? 'bg-[#15803D]' : 'bg-[#0F294A]'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusText status={app.status} />
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDrawerAppId(app.id)}
                                title="Quick Scrutiny & Document Checklist (Side Drawer)"
                                aria-label={`Quick scrutinize ${app.id}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/30 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenDetail?.({ type: 'application', applicationId: app.id })}
                                title="Open Full Application Detail Page"
                                aria-label={`Open full detail page for ${app.id}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                              >
                                <FileText className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenDetail?.({
                                    type: 'student',
                                    studentId: app.studentId,
                                    focusAppId: app.id,
                                  })
                                }
                                title="View Student Profile & Photos"
                                aria-label={`View student profile for ${app.studentName}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                              >
                                <User className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={safeQueuePage}
              totalItems={filteredApps.length}
              pageSize={queuePageSize}
              onPageChange={setQueuePage}
              itemLabel="applications"
            />
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: MERIT LISTS & SEAT MATRIX                                      */}
      {/* ===================================================================== */}
      {tab === 'merit' && (
        <div className="space-y-5">
          {/* Merit Generator Bar */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Programme / Course</label>
                <select
                  value={meritCourseId}
                  onChange={(e) => setMeritCourseId(e.target.value)}
                  className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs min-w-[240px]"
                >
                  {scopedCourses.length === 0 ? (
                    <option value="">No programmes in current scope</option>
                  ) : (
                    scopedCourses.map((c) => {
                      const seatInfo = getCourseSeatsForSession(
                        c.id,
                        selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId
                      );
                      const openSeats = Math.max(0, seatInfo.totalSeats - c.filledSeats);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} ({openSeats} open / {seatInfo.totalSeats} seats)
                        </option>
                      );
                    })
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Merit List Stage</label>
                <select
                  value={meritType}
                  onChange={(e) => setMeritType(e.target.value as 'Provisional' | 'Final')}
                  className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                >
                  <option value="Provisional">Provisional Merit List</option>
                  <option value="Final">Final Merit List</option>
                </select>
              </div>
              <button
                type="button"
                disabled={!meritCourseId}
                onClick={() => {
                  const created = generateMeritList(meritCourseId, meritType);
                  if (created) setDrawerMeritId(created.id);
                }}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] disabled:opacity-45 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Generate Merit List</span>
              </button>
            </div>
            <div className="text-xs text-[#64748B]">
              Applies versioned course formula, tie-break rules & category seat matrix.
            </div>
          </div>

          {/* Clean Merit Lists Directory Table */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F294A]">Generated & Published Merit Lists</h3>
                <p className="text-xs text-[#64748B]">
                  Preview candidate rankings in the side drawer or open the full Merit List detail page.
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={meritSearch}
                  onChange={(e) => setMeritSearch(e.target.value)}
                  placeholder="Search merit ID, course, institute..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#0F294A]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                    <th className="py-3 px-4 font-semibold">Merit List Ref</th>
                    <th className="py-3 px-4 font-semibold">Programme & Institute</th>
                    <th className="py-3 px-4 font-semibold">Published Date</th>
                    <th className="py-3 px-4 font-semibold text-right">Cutoffs (Gen / Res)</th>
                    <th className="py-3 px-4 font-semibold text-right">Ranked Pool</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {scopedMeritLists.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-xs text-[#64748B]">
                        No merit lists generated yet in your scope. Select a programme above and click Generate Merit List.
                      </td>
                    </tr>
                  ) : (
                    scopedMeritLists.map((ml) => {
                      const crs = courseById.get(ml.courseId);
                      const col = collegeById.get(ml.collegeId);
                      const selectedCount = ml.entries.filter((e) => e.allocationStatus !== 'Waitlisted').length;
                      const waitlistedCount = ml.entries.length - selectedCount;
                      return (
                        <tr
                          key={ml.id}
                          onClick={() => {
                            setDrawerMeritId(ml.id);
                            setMeritDrawerSearch('');
                          }}
                          className={`transition-colors cursor-pointer ${
                            drawerMeritId === ml.id ? 'bg-[#EEF4FA]/70' : 'hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-mono font-bold text-[#0F294A]">{ml.id}</div>
                            <div className="text-[11px] text-[#C2571A] font-semibold mt-0.5">{ml.listType} Stage</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0F172A]">{crs?.name ?? ml.courseId}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">{col?.name ?? ml.collegeId}</div>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-[#475569]">
                            {ml.publishedAt ? formatDateDDMMYYYY(ml.publishedAt) : 'Draft (Pending)'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <span className="font-bold text-[#0F294A]">{ml.cutoffGeneral.toFixed(1)}%</span>
                            <span className="text-[#94A3B8]"> / </span>
                            <span className="text-[#475569]">{ml.cutoffReserved.toFixed(1)}%</span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <div className="font-bold text-[#0F294A]">{ml.entries.length} Total</div>
                            <div className="text-[11px] text-[#64748B]">
                              {selectedCount} Sel · {waitlistedCount} Wait
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <StatusText status={ml.status} />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerMeritId(ml.id);
                                  setMeritDrawerSearch('');
                                }}
                                title="Quick Preview Merit List (Side Drawer)"
                                aria-label={`Quick preview ${ml.id}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/30 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenDetail?.({ type: 'merit', meritListId: ml.id })}
                                title="Open Full Merit List Detail Page"
                                aria-label={`Open full detail page for ${ml.id}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] transition-colors cursor-pointer"
                              >
                                <FileText className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleExportMeritCsv(ml.id)}
                                title="Download Merit List CSV"
                                aria-label={`Download CSV for ${ml.id}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] transition-colors cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              {ml.status === 'Draft' && (
                                <button
                                  type="button"
                                  onClick={() => publishMeritList(ml.id)}
                                  title="Approve & Publish Merit List"
                                  aria-label={`Publish ${ml.id}`}
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-[#15803D] text-white hover:bg-[#166534] transition-colors cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-OVER SIDE DETAIL DRAWER: APPLICATION SCRUTINY & DOC CHECKLIST   */}
      {/* ===================================================================== */}
      {drawerApp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px]">
          {/* Clickable backdrop to dismiss */}
          <div className="flex-1" onClick={() => setDrawerAppId(null)} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Scrutiny Drawer for ${drawerApp.id}`}
            className="w-full max-w-2xl h-full bg-white border-l border-[#CBD5E1] shadow-2xl flex flex-col"
          >
            {/* Sticky Drawer Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <StudentAvatar
                  student={studentById.get(drawerApp.studentId)}
                  fallbackName={drawerApp.studentName}
                  size="md"
                  shape="rounded"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F294A]">{drawerApp.id}</span>
                    <StatusText status={drawerApp.status} />
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                      · {formatDateDDMMYYYY(drawerApp.submittedAt)} · AY {formatSessionShort(drawerApp.sessionId)}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] mt-1 truncate">
                    <strong className="text-[#0F172A]">{drawerApp.studentName}</strong> ({drawerApp.category}) ·{' '}
                    {activeCourse?.name ?? 'Programme'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Prev / Next Queue Navigation */}
                <button
                  type="button"
                  disabled={drawerIndex <= 0}
                  onClick={() => stepDrawerApp(-1)}
                  title="Previous Application"
                  aria-label="Previous Application"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={drawerIndex < 0 || drawerIndex >= filteredApps.length - 1}
                  onClick={() => stepDrawerApp(1)}
                  title="Next Application"
                  aria-label="Next Application"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const id = drawerApp.id;
                    setDrawerAppId(null);
                    onOpenDetail?.({ type: 'application', applicationId: id });
                  }}
                  title="Open Full Detail Page"
                  className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Full Page</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const sid = drawerApp.studentId;
                    const aid = drawerApp.id;
                    setDrawerAppId(null);
                    onOpenDetail?.({ type: 'student', studentId: sid, focusAppId: aid });
                  }}
                  title="Open Student Profile & Photos"
                  aria-label="Open Student Profile"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <User className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDrawerAppId(null)}
                  title="Close Side Drawer"
                  aria-label="Close Side Drawer"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#EEF2F6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Highlight Strip (dd-mm-yyyy formatted) */}
              <KeyDetailHighlights
                compact
                dateLabel="Submitted & Scrutiny Cutoff"
                dateValue={`Submitted: ${formatDateDDMMYYYY(drawerApp.submittedAt)}`}
                deadlineValue="18-12-2026"
                subjectLabel={`Subjects (${drawerApp.stream})`}
                subjects={drawerApp.subjectsStudied}
                feeItems={[
                  { label: 'Application Fee', amount: drawerApp.applicationFee, status: drawerApp.paymentStatus },
                  ...(activeCourse ? [{ label: 'Admission Fee', amount: activeCourse.admissionFee }] : []),
                ]}
                meritLabel={`Rule ${activeRule?.version ?? 'v1.0'} Threshold`}
                meritValue={`${drawerApp.percentageMarks.toFixed(1)}% vs ${
                  drawerApp.category === 'General'
                    ? (activeRule?.minMarksGeneral ?? 45)
                    : (activeRule?.minMarksReserved ?? 40)
                }% min`}
              />

              {/* Document Verification Checklist Section */}
              <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
                <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide">
                      Document Verification Checklist ({docSummary.verified}/{docSummary.total})
                    </h4>
                    <div className="text-[11px] text-[#64748B] mt-0.5">
                      Verified: <strong className="text-[#15803D]">{docSummary.verified}</strong> · Pending:{' '}
                      <strong className="text-[#B45309]">{docSummary.pending}</strong> · Rejected:{' '}
                      <strong className="text-[#B91C1C]">{docSummary.rejected}</strong>
                    </div>
                  </div>
                  {docSummary.pending > 0 && (
                    <button
                      type="button"
                      onClick={() => verifyAllApplicationDocuments(drawerApp.id)}
                      className="min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verify All Pending ({docSummary.pending})</span>
                    </button>
                  )}
                </div>

                {docSummary.missingMandatory.length > 0 && (
                  <div className="px-4 py-2.5 bg-[#FFFBEB] border-b border-[#FDE68A] text-xs text-[#92400E] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-[#C2571A]" />
                    <span>
                      <strong>Missing Mandatory:</strong> {docSummary.missingMandatory.join(', ')}
                    </span>
                  </div>
                )}

                <div className="divide-y divide-[#E2E8F0]">
                  {drawerApp.documents.map((doc, docIdx) => {
                    const isRejecting = rejectingDocId === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className={`p-3.5 space-y-2.5 ${
                          doc.verified === 'Rejected'
                            ? 'bg-[#FEF2F2]/40'
                            : doc.verified === 'Verified'
                              ? 'bg-white'
                              : 'bg-[#FFFBEB]/25'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#0F294A]">{doc.docType}</span>
                              <StatusText status={doc.verified} />
                              {doc.reuploadedAt && doc.verified === 'Pending' && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F766E]">
                                  <RefreshCw className="w-3 h-3" /> Re-uploaded {formatDateDDMMYYYY(doc.reuploadedAt)}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                              {doc.fileName} · {doc.sizeKb} KB · Uploaded {formatDateDDMMYYYY(doc.uploadedAt)}
                            </div>
                            {doc.reviewedBy && doc.reviewedAt && (
                              <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
                                Reviewed by {doc.reviewedBy} · {formatDateTimeDDMMYYYY(doc.reviewedAt)}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewDocIdx(docIdx)}
                              title="Preview Document"
                              aria-label={`Preview ${doc.docType}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {doc.verified !== 'Verified' && (
                              <button
                                type="button"
                                onClick={() => {
                                  verifyApplicationDocument(drawerApp.id, doc.id, 'Verified');
                                  if (rejectingDocId === doc.id) {
                                    setRejectingDocId(null);
                                    setRejectReason('');
                                  }
                                }}
                                title="Accept & Verify Document"
                                aria-label={`Accept ${doc.docType}`}
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-[#15803D] text-white hover:bg-[#166534] cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingDocId(isRejecting ? null : doc.id);
                                setRejectReason(doc.verified === 'Rejected' && doc.remarks ? doc.remarks : '');
                              }}
                              title="Reject Document with Reason"
                              aria-label={`Reject ${doc.docType}`}
                              className={`w-8 h-8 inline-flex items-center justify-center rounded-md border cursor-pointer ${
                                isRejecting
                                  ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                                  : 'border-[#FCA5A5] bg-white text-[#B91C1C] hover:bg-[#FEF2F2]'
                              }`}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {doc.remarks && (
                          <div className="rounded border border-[#FECACA] bg-white px-2.5 py-1.5 text-[11px] text-[#991B1B]">
                            <strong>Officer Note:</strong> {doc.remarks}
                          </div>
                        )}

                        {isRejecting && (
                          <div className="rounded-md border border-[#FCA5A5] bg-white p-3 space-y-2.5 text-xs">
                            <div className="font-bold text-[#991B1B]">
                              Reject &ldquo;{doc.docType}&rdquo; & Notify {drawerApp.studentName}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {REJECTION_REASON_PRESETS.map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => setRejectReason(preset)}
                                  className={`px-2 py-1 text-[11px] rounded border text-left cursor-pointer ${
                                    rejectReason === preset
                                      ? 'border-[#B91C1C] bg-[#FEF2F2] text-[#991B1B] font-semibold'
                                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                                  }`}
                                >
                                  {preset}
                                </button>
                              ))}
                            </div>
                            <textarea
                              rows={2}
                              value={rejectReason}
                              onChange={(e) => setRejectReason(e.target.value)}
                              placeholder="Enter specific reason for rejecting this document..."
                              className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#0F172A]"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingDocId(null);
                                  setRejectReason('');
                                }}
                                className="px-3 py-1 text-xs font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmRejectDoc(doc.id)}
                                className="px-3 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] cursor-pointer"
                              >
                                Confirm Reject & Notify Student
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Calibrated Scrutiny Check Card */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide">
                      Calibrated Scrutiny Check
                    </h4>
                    <p className="text-[11px] text-[#64748B]">
                      Evaluate marks, stream compatibility & mandatory checklist completeness.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={evaluatingId === drawerApp.id}
                    onClick={handleRunDecisionCheck}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-50 cursor-pointer"
                  >
                    {evaluatingId === drawerApp.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>{evaluatingId === drawerApp.id ? 'Evaluating...' : 'Run Scrutiny Check'}</span>
                  </button>
                </div>

                {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}

                {drawerApp.decisionReport && (
                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <DecisionNoulRow
                        label="Academic Eligibility Met"
                        answer={drawerApp.decisionReport.answers.academic_eligibility_met}
                      />
                      <DecisionNoulRow
                        label="Documents Complete & Valid"
                        answer={drawerApp.decisionReport.answers.documents_complete_and_valid}
                      />
                    </div>
                    <DecisionChoiceBlock
                      label="Recommended Officer Disposition"
                      answer={drawerApp.decisionReport.answers.recommended_disposition}
                    />
                    <DecisionRubricBlock
                      label="Application Readiness Rubric"
                      answer={drawerApp.decisionReport.answers.readiness_rubric}
                      scaleMax={drawerApp.decisionReport.rubricScaleMax}
                    />
                    <div className="text-[10px] font-mono text-[#64748B]">
                      Evaluated: {formatDateTimeDDMMYYYY(drawerApp.decisionReport.evaluatedAt)}
                    </div>
                  </div>
                )}
              </div>

              {/* Scrutiny Remarks */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#0F294A]">Officer Scrutiny Remarks</label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Enter official scrutiny note or correction instructions..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                />
                {docSummary.rejected > 0 && (
                  <p className="text-[11px] text-[#B91C1C]">
                    Resolve or re-verify the {docSummary.rejected} rejected document{docSummary.rejected > 1 ? 's' : ''} before approving Eligible.
                  </p>
                )}
              </div>
            </div>

            {/* Sticky Drawer Footer with Action Buttons + Close */}
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={docSummary.rejected > 0}
                  onClick={() =>
                    updateApplicationScrutiny(
                      drawerApp.id,
                      'eligible',
                      remarks.trim() || 'All documents verified and academic eligibility confirmed.'
                    )
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] disabled:opacity-45 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Eligible</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateApplicationScrutiny(
                      drawerApp.id,
                      'correction_required',
                      remarks.trim() || 'Correction window opened for supporting document re-upload.'
                    )
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-md hover:bg-[#92400E] cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Flag Correction</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateApplicationScrutiny(
                      drawerApp.id,
                      'rejected',
                      remarks.trim() || 'Rejected — eligibility criteria not satisfied.'
                    )
                  }
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDrawerAppId(null)}
                className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#334155] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF2F6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-OVER SIDE DETAIL DRAWER: MERIT LIST QUICK PREVIEW               */}
      {/* ===================================================================== */}
      {drawerMerit && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px]">
          <div className="flex-1" onClick={() => setDrawerMeritId(null)} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Merit List Preview ${drawerMerit.id}`}
            className="w-full max-w-2xl h-full bg-white border-l border-[#CBD5E1] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#0F294A]">{drawerMerit.id}</span>
                  <StatusText status={drawerMerit.status} />
                  <span className="text-[11px] font-semibold text-[#C2571A]">{drawerMerit.listType} Stage</span>
                </div>
                <div className="text-xs text-[#475569] mt-1 truncate">
                  <strong className="text-[#0F172A]">{courseById.get(drawerMerit.courseId)?.name}</strong> ·{' '}
                  {collegeById.get(drawerMerit.collegeId)?.name}
                </div>
                <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                  {drawerMerit.publishedAt
                    ? `Published: ${formatDateTimeDDMMYYYY(drawerMerit.publishedAt)}`
                    : 'Draft — Ready for approval & publishing'}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const id = drawerMerit.id;
                    setDrawerMeritId(null);
                    onOpenDetail?.({ type: 'merit', meritListId: id });
                  }}
                  title="Open Full Merit List Detail Page"
                  className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Full Page</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerMeritId(null)}
                  title="Close Merit Drawer"
                  aria-label="Close Merit Drawer"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F172A] hover:bg-[#EEF2F6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#64748B]">Candidates</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
                    {drawerMerit.entries.length}
                  </div>
                </div>
                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#64748B]">General Cutoff</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
                    {drawerMerit.cutoffGeneral.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                  <div className="text-[10px] font-semibold uppercase text-[#64748B]">Reserved Cutoff</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#15803D] mt-0.5">
                    {drawerMerit.cutoffReserved.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={meritDrawerSearch}
                  onChange={(e) => setMeritDrawerSearch(e.target.value)}
                  placeholder="Filter candidates by name, app ID, or category..."
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-md border border-[#CBD5E1] bg-white focus:outline-none focus:border-[#0F294A]"
                />
              </div>

              <div className="rounded-lg border border-[#E2E8F0] overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                      <th className="py-2.5 px-3 font-semibold">Rank</th>
                      <th className="py-2.5 px-3 font-semibold">Candidate</th>
                      <th className="py-2.5 px-3 font-semibold">Cat.</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Score</th>
                      <th className="py-2.5 px-3 font-semibold">Status</th>
                      <th className="py-2.5 px-3 font-semibold text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {drawerMerit.entries
                      .filter((e) => {
                        const q = meritDrawerSearch.trim().toLowerCase();
                        if (!q) return true;
                        return (
                          e.studentName.toLowerCase().includes(q) ||
                          e.applicationId.toLowerCase().includes(q) ||
                          e.category.toLowerCase().includes(q)
                        );
                      })
                      .map((entry) => (
                        <tr key={entry.applicationId} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 px-3 font-mono font-bold text-[#0F294A]">#{entry.rank}</td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#0F172A]">{entry.studentName}</div>
                            <div className="text-[10px] font-mono text-[#64748B]">{entry.applicationId}</div>
                          </td>
                          <td className="py-2.5 px-3 text-[#475569]">{entry.category}</td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-[#0F294A]">
                            {entry.meritScore.toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3">
                            <StatusText status={entry.allocationStatus} />
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerMeritId(null);
                                  onOpenDetail?.({ type: 'application', applicationId: entry.applicationId });
                                }}
                                title="Open Application Detail"
                                aria-label={`View application ${entry.applicationId}`}
                                className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDrawerMeritId(null);
                                  onOpenDetail?.({
                                    type: 'student',
                                    studentId: entry.studentId,
                                    focusAppId: entry.applicationId,
                                  });
                                }}
                                title="Open Student Profile"
                                aria-label={`View student ${entry.studentName}`}
                                className="w-7 h-7 inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                              >
                                <User className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                {drawerMerit.status === 'Draft' && (
                  <button
                    type="button"
                    onClick={() => publishMeritList(drawerMerit.id)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve & Publish List</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleExportMeritCsv(drawerMerit.id)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setDrawerMeritId(null)}
                className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#334155] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF2F6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rich Visual Document & Photo Previewer Modal */}
      {previewDocIdx !== null && drawerApp && (
        <DocumentPreviewModal
          items={drawerApp.documents.map((doc) => ({
            doc,
            applicationId: drawerApp.id,
            courseName: activeCourse?.name,
          }))}
          initialIndex={previewDocIdx}
          student={studentById.get(drawerApp.studentId)}
          application={drawerApp}
          canVerify
          onVerifyDoc={verifyApplicationDocument}
          onClose={() => setPreviewDocIdx(null)}
        />
      )}
    </div>
  );
};
