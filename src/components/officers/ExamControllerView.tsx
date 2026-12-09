import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  Sparkles,
  CheckCircle2,
  FileCheck2,
  Printer,
  Search,
  User,
  ExternalLink,
  Eye,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Award,
  PauseCircle,
  CheckSquare,
  Calendar,
  ArrowUpRight,
  GraduationCap,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { runExamEligibilityDecision } from '../../services/decisionsApi';
import {
  ApiErrorAlert,
  DecisionChoiceBlock,
  DecisionNoulRow,
  DecisionRubricBlock,
  StatusText,
} from '../StatusText';
import { PaginationBar } from '../PaginationBar';
import { KeyDetailHighlights } from '../KeyDetailHighlights';
import { AdmitCardModal, MarksheetModal } from '../student/PrintableSlips';
import { DetailRoute } from '../InnerDetailPages';
import { ExamApplication } from '../../types/portal';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat';
import { StudentAvatar } from '../StudentAvatar';
import {
  ACADEMIC_YEAR_OPTIONS,
  formatSessionShort,
  getNextSemesterLabel,
  getNextSessionId,
} from '../../data/annualLifecycleSeed';

interface ExamControllerViewProps {
  onOpenDetail?: (route: DetailRoute) => void;
}

const DEFAULT_EXAM_DATES = '14-12-2026 to 22-12-2026';

export const ExamControllerView: React.FC<ExamControllerViewProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    updateExamApplication,
    bulkIssueAdmitCards,
    saveExamDecisionReport,
    promoteStudent,
    bulkPromoteStudents,
    selectedSessionId,
    setSelectedSessionId,
    getCourseFeeForSession,
    notify,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<'exams' | 'promotions'>('exams');
  const [selectedPromoteIds, setSelectedPromoteIds] = useState<Set<string>>(new Set());
  const [previewMarksheet, setPreviewMarksheet] = useState<ExamApplication | null>(null);

  const [drawerExamId, setDrawerExamId] = useState<string | null>(null);
  const [selectedBulkIds, setSelectedBulkIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'All' | 'Submitted' | 'Admit Card Issued' | 'Result Published' | 'Held' | 'Revaluation'
  >('All');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Slide-over drawer editable fields
  const [examCentreInput, setExamCentreInput] = useState('');
  const [examDateInput, setExamDateInput] = useState(DEFAULT_EXAM_DATES);
  const [remarksInput, setRemarksInput] = useState('');

  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [previewAdmit, setPreviewAdmit] = useState<ExamApplication | null>(null);

  useEffect(() => {
    setDrawerExamId(null);
    setSelectedBulkIds(new Set());
    setSelectedPromoteIds(new Set());
    setPage(1);
  }, [selectedSessionId]);

  // Strict Multi-Tenant + Academic Year Scope Enforcement (both university & college)
  const scopedExams = useMemo(() => {
    return state.examApplications.filter((e) => {
      if (selectedSessionId !== 'ALL' && (e.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (currentUser?.collegeId && e.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && e.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.examApplications, currentUser, selectedSessionId]);

  const promotableExams = useMemo(() => {
    return scopedExams.filter(
      (e) =>
        e.status === 'Result Published' &&
        e.publishedScore?.resultStatus === 'Pass' &&
        !e.promotedToSessionId
    );
  }, [scopedExams]);

  const scopedProgressions = useMemo(() => {
    return (state.progressions ?? []).filter((p) => {
      if (
        selectedSessionId !== 'ALL' &&
        p.fromSessionId !== selectedSessionId &&
        p.toSessionId !== selectedSessionId
      ) {
        return false;
      }
      if (currentUser?.collegeId && p.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && p.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.progressions, currentUser, selectedSessionId]);

  const courseById = useMemo(() => new Map(state.courses.map((c) => [c.id, c])), [state.courses]);
  const collegeById = useMemo(() => new Map(state.colleges.map((c) => [c.id, c])), [state.colleges]);
  const studentById = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);

  const stats = useMemo(() => {
    const total = scopedExams.length;
    const submitted = scopedExams.filter((e) => e.status === 'Submitted' || e.status === 'Approved').length;
    const admitIssued = scopedExams.filter((e) => e.status === 'Admit Card Issued').length;
    const revaluation = scopedExams.filter((e) => Boolean(e.revaluationRequest)).length;
    const pendingReval = scopedExams.filter((e) => e.revaluationRequest?.status === 'Pending').length;
    const held = scopedExams.filter((e) => e.status === 'Held').length;
    return { total, submitted, admitIssued, revaluation, pendingReval, held };
  }, [scopedExams]);

  const filteredExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedExams.filter((ex) => {
      if (statusFilter === 'Revaluation') {
        if (!ex.revaluationRequest) return false;
      } else if (statusFilter !== 'All' && ex.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const crs = courseById.get(ex.courseId);
      const stu = studentById.get(ex.studentId);
      return (
        ex.id.toLowerCase().includes(q) ||
        ex.studentName.toLowerCase().includes(q) ||
        ex.registrationNumber.toLowerCase().includes(q) ||
        (ex.admitCardNumber?.toLowerCase().includes(q) ?? false) ||
        (stu?.apaarId?.toLowerCase().includes(q) ?? false) ||
        (crs?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedExams, search, statusFilter, courseById, studentById]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredExams.length / pageSize)));
  const pagedExams = useMemo(
    () => filteredExams.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredExams, safePage]
  );

  const drawerExam = useMemo(
    () => (drawerExamId ? scopedExams.find((e) => e.id === drawerExamId) ?? null : null),
    [scopedExams, drawerExamId]
  );

  const drawerIndex = useMemo(
    () => (drawerExam ? filteredExams.findIndex((e) => e.id === drawerExam.id) : -1),
    [filteredExams, drawerExam]
  );

  const drawerCourse = useMemo(
    () => (drawerExam ? courseById.get(drawerExam.courseId) ?? null : null),
    [drawerExam, courseById]
  );

  // Sync drawer inputs whenever active exam changes
  useEffect(() => {
    if (!drawerExam) return;
    const col = collegeById.get(drawerExam.collegeId);
    setExamCentreInput(drawerExam.examCentre ?? `Block-A Examination Hall, ${col?.name ?? 'University Campus'}`);
    setExamDateInput(drawerExam.examDateRange ?? DEFAULT_EXAM_DATES);
    setRemarksInput(drawerExam.remarks ?? '');
    setApiError(null);
  }, [drawerExam?.id, collegeById]);

  // Escape closes drawer (when Admit Card / Marksheet modal isn't open)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewAdmit && !previewMarksheet && drawerExamId) {
        setDrawerExamId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerExamId, previewAdmit, previewMarksheet]);

  const eligibleOnPage = pagedExams.filter((e) => !e.admitCardNumber && e.feeStatus === 'Verified');
  const allEligibleSelected =
    eligibleOnPage.length > 0 && eligibleOnPage.every((e) => selectedBulkIds.has(e.id));

  const toggleAllEligibleOnPage = () => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (allEligibleSelected) {
        eligibleOnPage.forEach((e) => next.delete(e.id));
      } else {
        eligibleOnPage.forEach((e) => next.add(e.id));
      }
      return next;
    });
  };

  const toggleBulkId = (id: string) => {
    setSelectedBulkIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRunExamDecision = async () => {
    if (!drawerExam || !drawerCourse) {
      notify('Programme metadata is missing for this examination form.', 'warning');
      return;
    }
    setApiError(null);
    setEvaluatingId(drawerExam.id);
    try {
      const report = await runExamEligibilityDecision({
        examRecord: { ...drawerExam, courseName: drawerCourse.name },
        mode: drawerExam.revaluationRequest ? 'revaluation' : 'exam_form',
      });
      saveExamDecisionReport(drawerExam.id, report);
      notify(`Calibrated examination eligibility check completed for ${drawerExam.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleIssueAdmitCard = (ex: ExamApplication, customCentre?: string, customDates?: string, customRemarks?: string) => {
    const uni = state.universities.find((u) => u.id === ex.universityId);
    const col = collegeById.get(ex.collegeId);
    const admitNo = ex.admitCardNumber ?? `ADM-${uni?.code ?? 'UNI'}-26W-${Math.floor(10000 + Math.random() * 89999)}`;
    updateExamApplication(
      ex.id,
      {
        status: 'Admit Card Issued',
        admitCardNumber: admitNo,
        examCentre: customCentre?.trim() || ex.examCentre || `Block-A Examination Hall, ${col?.name ?? 'University Campus'}`,
        examDateRange: customDates?.trim() || ex.examDateRange || DEFAULT_EXAM_DATES,
        remarks: customRemarks?.trim() || ex.remarks,
      },
      'ADMIT_CARD_ISSUED',
      `Approved exam form ${ex.id} and issued Admit Card ${admitNo}.`
    );
  };

  const handleHoldExam = (ex: ExamApplication, note?: string) => {
    updateExamApplication(
      ex.id,
      {
        status: 'Held',
        remarks:
          note?.trim() ||
          (ex.attendancePercent < 75
            ? `Held due to attendance shortage (${ex.attendancePercent}% < 75% ordinance minimum).`
            : `Held pending verification by Controller of Examinations.`),
      },
      'EXAM_FORM_HELD',
      `Placed exam form ${ex.id} on Hold.`
    );
  };

  const handlePublishResult = (ex: ExamApplication) => {
    updateExamApplication(
      ex.id,
      {
        status: 'Result Published',
        publishedScore: ex.publishedScore ?? {
          totalMarks: 336,
          maxMarks: 400,
          sgpa: 8.4,
          grade: 'A',
          resultStatus: 'Pass',
        },
      },
      'RESULT_PUBLISHED',
      `Published semester examination result for ${ex.studentName} (${ex.registrationNumber}).`
    );
  };

  const handleRevaluationAction = (
    ex: ExamApplication,
    nextStatus: 'Approved for Re-check' | 'Marks Updated' | 'No Change'
  ) => {
    if (!ex.revaluationRequest) return;
    const updatedScore =
      nextStatus === 'Marks Updated' && ex.publishedScore
        ? {
            ...ex.publishedScore,
            totalMarks: Math.min(ex.publishedScore.maxMarks, ex.publishedScore.totalMarks + 18),
            sgpa: Math.min(10, Number((ex.publishedScore.sgpa + 0.35).toFixed(2))),
            grade: 'O',
          }
        : ex.publishedScore;

    updateExamApplication(
      ex.id,
      {
        revaluationRequest: { ...ex.revaluationRequest, status: nextStatus },
        publishedScore: updatedScore,
        remarks: remarksInput.trim() || ex.remarks,
      },
      nextStatus === 'Marks Updated'
        ? 'REVALUATION_MARKS_UPDATED'
        : nextStatus === 'Approved for Re-check'
          ? 'REVALUATION_APPROVED'
          : 'REVALUATION_NO_CHANGE',
      `Updated revaluation on ${ex.id} (${ex.revaluationRequest.subject}) to "${nextStatus}".`
    );
  };

  const stepDrawerExam = (dir: -1 | 1) => {
    if (drawerIndex < 0) return;
    const nextIdx = drawerIndex + dir;
    if (nextIdx >= 0 && nextIdx < filteredExams.length) {
      setDrawerExamId(filteredExams[nextIdx].id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">
            Controller of Examinations — Forms, Admit Cards, Results & Promotions
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Validate attendance, issue admit cards, publish results, process revaluations, and promote passed students across academic years
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            aria-label="Filter examinations by Academic Year"
            className="rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 text-xs font-mono font-semibold text-[#0F294A]"
          >
            {ACADEMIC_YEAR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.shortLabel}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 rounded-md bg-[#EEF2F6]">
            <button
              type="button"
              onClick={() => setActiveTab('exams')}
              className={`min-h-[34px] px-3 py-1 text-xs font-semibold rounded cursor-pointer whitespace-nowrap ${
                activeTab === 'exams' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              Exam Forms ({scopedExams.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('promotions')}
              className={`min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded cursor-pointer whitespace-nowrap ${
                activeTab === 'promotions' ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 text-[#15803D]" />
              <span>Progression & Promotion ({promotableExams.length})</span>
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'exams' && (
        <>

      {/* Clickable KPI Filter Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => {
            setStatusFilter('All');
            setPage(1);
          }}
          className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
            statusFilter === 'All' ? 'border-[#0F294A] ring-1 ring-[#0F294A]/20' : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Total Exam Forms</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F294A] mt-1">{stats.total}</div>
          <div className="text-[11px] text-[#64748B] mt-0.5">
            {stats.held > 0 ? `${stats.held} currently on Hold` : 'Current university scope'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('Submitted');
            setPage(1);
          }}
          className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
            statusFilter === 'Submitted'
              ? 'border-[#C2571A] ring-1 ring-[#C2571A]/20'
              : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Pending Admit Card</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#C2571A] mt-1">{stats.submitted}</div>
          <div className="text-[11px] text-[#64748B] mt-0.5">Awaiting verification & centre</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('Admit Card Issued');
            setPage(1);
          }}
          className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
            statusFilter === 'Admit Card Issued'
              ? 'border-[#15803D] ring-1 ring-[#15803D]/20'
              : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Admit Cards Issued</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#15803D] mt-1">{stats.admitIssued}</div>
          <div className="text-[11px] text-[#64748B] mt-0.5">Ready for exam & result entry</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusFilter('Revaluation');
            setPage(1);
          }}
          className={`text-left rounded-lg border p-4 bg-white transition-colors cursor-pointer ${
            statusFilter === 'Revaluation'
              ? 'border-[#B45309] ring-1 ring-[#B45309]/20'
              : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Revaluation Requests</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#B45309] mt-1">{stats.revaluation}</div>
          <div className="text-[11px] text-[#64748B] mt-0.5">
            {stats.pendingReval} pending marks re-check
          </div>
        </button>
      </div>

      {/* Bulk Action Bar */}
      {selectedBulkIds.size > 0 && (
        <div className="rounded-lg border border-[#0F294A]/30 bg-[#EEF4FA] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="font-semibold text-[#0F294A] inline-flex items-center gap-2">
            <CheckSquare className="w-4 h-4" />
            <span>
              {selectedBulkIds.size} exam form{selectedBulkIds.size > 1 ? 's' : ''} selected for Admit Card issuance
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                bulkIssueAdmitCards(Array.from(selectedBulkIds));
                setSelectedBulkIds(new Set());
              }}
              className="px-3.5 py-1.5 font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Issue Admit Cards ({selectedBulkIds.size})</span>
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

      {/* Full-Width Examination & Revaluation Table */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Exam ID, Reg No., Student, APAAR or Admit No..."
              className="w-full rounded-md border border-[#CBD5E1] bg-white pl-9 pr-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(1);
              }}
              aria-label="Filter exam forms by status"
              className="rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A]"
            >
              <option value="All">All Statuses ({scopedExams.length})</option>
              <option value="Submitted">Submitted (Pending Admit)</option>
              <option value="Admit Card Issued">Admit Card Issued</option>
              <option value="Result Published">Result Published</option>
              <option value="Held">Held (Attendance/Fee)</option>
              <option value="Revaluation">Revaluation Requests</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={allEligibleSelected}
                    disabled={eligibleOnPage.length === 0}
                    onChange={toggleAllEligibleOnPage}
                    aria-label="Select unissued fee-verified exam forms on page"
                    className="rounded border-[#94A3B8] disabled:opacity-35 cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4 font-semibold">Exam Form & Schedule</th>
                <th className="py-3 px-4 font-semibold">Candidate & Reg No.</th>
                <th className="py-3 px-4 font-semibold">Programme & Papers</th>
                <th className="py-3 px-4 font-semibold">Attendance & Fee</th>
                <th className="py-3 px-4 font-semibold">Admit / Revaluation</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedExams.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 px-4 text-center text-xs text-[#64748B]">
                    No examination forms match your current search or filter.
                  </td>
                </tr>
              ) : (
                pagedExams.map((ex) => {
                  const crs = courseById.get(ex.courseId);
                  const canBulkIssue = !ex.admitCardNumber && ex.feeStatus === 'Verified';
                  const attOk = ex.attendancePercent >= 75;
                  const isActive = drawerExamId === ex.id;

                  return (
                    <tr
                      key={ex.id}
                      onClick={() => setDrawerExamId(ex.id)}
                      className={`transition-colors cursor-pointer ${
                        isActive ? 'bg-[#EEF4FA]/70' : 'hover:bg-[#F8FAFC]'
                      }`}
                    >
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          disabled={!canBulkIssue}
                          checked={selectedBulkIds.has(ex.id)}
                          onChange={() => toggleBulkId(ex.id)}
                          aria-label={`Select exam form ${ex.id}`}
                          className="rounded border-[#94A3B8] disabled:opacity-30 cursor-pointer"
                        />
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-[#0F294A]">{ex.id}</div>
                        <div className="inline-flex items-center gap-1 text-[11px] font-mono text-[#64748B] mt-0.5">
                          <Calendar className="w-3 h-3 text-[#94A3B8]" />
                          <span>{ex.examDateRange ?? ex.examSession}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar student={studentById.get(ex.studentId)} fallbackName={ex.studentName} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0F172A] truncate">{ex.studentName}</div>
                            <div className="text-[11px] font-mono text-[#64748B] mt-0.5 truncate">
                              {ex.registrationNumber} · AY {formatSessionShort(ex.sessionId ?? 'SES-2026-27')}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#0F172A] max-w-[200px] truncate" title={crs?.name}>
                          {crs?.name ?? ex.courseId}
                        </div>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {ex.semester} · {ex.subjects.length} Papers
                        </div>
                      </td>

                      <td className="py-3.5 px-4 min-w-[140px]">
                        <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                          <span className={`font-bold ${attOk ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                            {ex.attendancePercent}% Att
                          </span>
                          <span
                            className={`text-[10px] font-semibold ${
                              ex.feeStatus === 'Verified' ? 'text-[#15803D]' : 'text-[#B45309]'
                            }`}
                          >
                            Fee: {ex.feeStatus}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                          <div
                            className={`h-full ${attOk ? 'bg-[#15803D]' : 'bg-[#B91C1C]'}`}
                            style={{ width: `${Math.min(100, ex.attendancePercent)}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[11px] font-semibold text-[#0F294A]">
                          {ex.admitCardNumber ?? 'Admit Pending'}
                        </div>
                        {ex.revaluationRequest && (
                          <div className="text-[11px] font-semibold text-[#C2571A] mt-0.5">
                            Reval: {ex.revaluationRequest.status} ({formatDateDDMMYYYY(ex.revaluationRequest.requestedAt)})
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusText status={ex.status} />
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDrawerExamId(ex.id)}
                            title="Quick Exam & Revaluation Actions (Side Drawer)"
                            aria-label={`Quick inspect ${ex.id}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/30 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenDetail?.({ type: 'exam', examId: ex.id })}
                            title="Open Full Exam Detail Page"
                            aria-label={`Open full detail page for ${ex.id}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] transition-colors cursor-pointer"
                          >
                            <FileText className="w-4 h-4" />
                          </button>

                          {ex.admitCardNumber ? (
                            <button
                              type="button"
                              onClick={() => setPreviewAdmit(ex)}
                              title="Preview & Print Admit Card"
                              aria-label={`Preview admit card for ${ex.id}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#C2571A]/40 bg-[#FFF7ED] text-[#C2571A] hover:bg-[#C2571A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleIssueAdmitCard(ex)}
                              title="Approve & Issue Admit Card"
                              aria-label={`Issue admit card for ${ex.id}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-[#15803D] text-white hover:bg-[#166534] transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          {ex.status === 'Result Published' && ex.publishedScore && (
                            <button
                              type="button"
                              onClick={() => setPreviewMarksheet(ex)}
                              title="View & Print Official Marksheet"
                              aria-label={`View marksheet for ${ex.id}`}
                              className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#15803D]/35 bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
                            >
                              <Award className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onOpenDetail?.({ type: 'student', studentId: ex.studentId })}
                            title="View Student Profile & Photos"
                            aria-label={`View student profile for ${ex.studentName}`}
                            className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] transition-colors cursor-pointer"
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
          currentPage={safePage}
          totalItems={filteredExams.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="exam forms"
        />
      </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: STUDENT PROGRESSION & ANNUAL PROMOTION CONSOLE                 */}
      {/* ===================================================================== */}
      {activeTab === 'promotions' && (
        <div className="space-y-5">
          {/* Eligible Passed Students Ready for Promotion */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Passed Students Eligible for Next Semester / Academic Year Promotion ({promotableExams.length})
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Promoting retains full historical exam records, enrols the candidate in the next academic session, and generates the updated year-wise fee demand.
                </p>
              </div>
              {selectedPromoteIds.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    bulkPromoteStudents(Array.from(selectedPromoteIds));
                    setSelectedPromoteIds(new Set());
                  }}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Bulk Promote Selected ({selectedPromoteIds.size})</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        disabled={promotableExams.length === 0}
                        checked={
                          promotableExams.length > 0 &&
                          promotableExams.every((e) => selectedPromoteIds.has(e.id))
                        }
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedPromoteIds(new Set(promotableExams.map((x) => x.id)));
                          } else {
                            setSelectedPromoteIds(new Set());
                          }
                        }}
                        aria-label="Select all eligible students for promotion"
                        className="rounded border-[#94A3B8] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4 font-semibold">Candidate & Reg No.</th>
                    <th className="py-3 px-4 font-semibold">Current Standing</th>
                    <th className="py-3 px-4 font-semibold">Result / SGPA</th>
                    <th className="py-3 px-4 font-semibold">Target Progression</th>
                    <th className="py-3 px-4 font-semibold text-right">Next-Year Fee Demand</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {promotableExams.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-xs text-[#64748B]">
                        No unpromoted passed exam results in this academic year filter. Publish semester results or switch to AY 2025–26 / All Years to view historical promotions.
                      </td>
                    </tr>
                  ) : (
                    promotableExams.map((ex) => {
                      const crs = courseById.get(ex.courseId);
                      const fromSes = ex.sessionId ?? 'SES-2025-26';
                      const nextSes = getNextSessionId(fromSes);
                      const nextSem = getNextSemesterLabel(ex.semester);
                      const targetFee = getCourseFeeForSession(ex.courseId, nextSes);
                      const demand = targetFee.tuitionFee + targetFee.developmentFee;
                      return (
                        <tr key={ex.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3.5 px-4">
                            <input
                              type="checkbox"
                              checked={selectedPromoteIds.has(ex.id)}
                              onChange={() =>
                                setSelectedPromoteIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(ex.id)) next.delete(ex.id);
                                  else next.add(ex.id);
                                  return next;
                                })
                              }
                              aria-label={`Select ${ex.studentName} for promotion`}
                              className="rounded border-[#94A3B8] cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <StudentAvatar student={studentById.get(ex.studentId)} fallbackName={ex.studentName} size="sm" />
                              <div>
                                <div className="font-semibold text-[#0F172A]">{ex.studentName}</div>
                                <div className="font-mono text-[11px] text-[#64748B]">{ex.registrationNumber}</div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-[#0F172A]">{crs?.name ?? ex.courseId}</div>
                            <div className="font-mono text-[11px] text-[#64748B]">
                              {ex.semester} · AY {formatSessionShort(fromSes)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums">
                            <span className="font-bold text-[#15803D]">
                              SGPA {ex.publishedScore?.sgpa.toFixed(2)} ({ex.publishedScore?.grade})
                            </span>
                            <div className="text-[11px] text-[#64748B]">
                              {ex.publishedScore?.totalMarks}/{ex.publishedScore?.maxMarks} · Pass
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#0F294A]">{nextSem}</div>
                            <div className="font-mono text-[11px] text-[#C2571A] font-semibold">
                              → AY {formatSessionShort(nextSes)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                            <div className="font-bold text-[#0F294A]">INR {demand.toLocaleString('en-IN')}</div>
                            <div className="text-[10px] text-[#64748B]">{targetFee.version}</div>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewMarksheet(ex)}
                                title="View Official Marksheet"
                                className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                              >
                                <Award className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => promoteStudent(ex.id)}
                                className="min-h-[32px] inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                                <span>Promote</span>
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
          </div>

          {/* Historical Progression & Promotion Register */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Annual Student Progression Ledger ({scopedProgressions.length})
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Audit-locked record of year-over-year student promotions with historical session retention and fee demand settlement.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                    <th className="py-3 px-4 font-semibold">Progression ID & Date</th>
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Progression Path</th>
                    <th className="py-3 px-4 font-semibold text-right">SGPA</th>
                    <th className="py-3 px-4 font-semibold text-right">Next-Year Fee</th>
                    <th className="py-3 px-4 font-semibold">Fee Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {scopedProgressions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#64748B]">
                        No student progression records in the selected academic year.
                      </td>
                    </tr>
                  ) : (
                    scopedProgressions.map((pr) => (
                      <tr key={pr.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono">
                          <div className="font-bold text-[#0F294A]">{pr.id}</div>
                          <div className="text-[11px] text-[#64748B]">{formatDateDDMMYYYY(pr.promotedAt)}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <StudentAvatar student={studentById.get(pr.studentId)} fallbackName={pr.studentName} size="xs" />
                            <div>
                              <div className="font-semibold text-[#0F172A]">{pr.studentName}</div>
                              <div className="text-[11px] text-[#64748B]">{courseById.get(pr.courseId)?.name ?? pr.courseId}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F294A]">
                            {pr.fromSemester} → {pr.toSemester}
                          </div>
                          <div className="font-mono text-[11px] text-[#64748B]">
                            AY {formatSessionShort(pr.fromSessionId)} → AY {formatSessionShort(pr.toSessionId)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                          {pr.sgpa.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <div className="font-bold text-[#0F172A]">
                            INR {pr.feeDemandAmount.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-[#64748B]">{pr.feeVersion ?? 'Standard'}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusText status={pr.feePaymentStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-OVER SIDE DETAIL DRAWER: EXAM FORM, ADMIT CARD & REVALUATION    */}
      {/* ===================================================================== */}
      {drawerExam && drawerCourse && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/45 backdrop-blur-[1px]">
          <div className="flex-1" onClick={() => setDrawerExamId(null)} aria-hidden="true" />

          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Examination Drawer for ${drawerExam.id}`}
            className="w-full max-w-2xl h-full bg-white border-l border-[#CBD5E1] shadow-2xl flex flex-col"
          >
            {/* Sticky Header */}
            <div className="px-5 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <StudentAvatar
                  student={studentById.get(drawerExam.studentId)}
                  fallbackName={drawerExam.studentName}
                  size="md"
                  shape="rounded"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F294A]">{drawerExam.id}</span>
                    <StatusText status={drawerExam.status} />
                    <span className="text-[11px] font-mono text-[#64748B]">
                      · {drawerExam.semester} · AY {formatSessionShort(drawerExam.sessionId ?? 'SES-2026-27')}
                    </span>
                  </div>
                  <div className="text-xs text-[#475569] mt-1 truncate">
                    <strong className="text-[#0F172A]">{drawerExam.studentName}</strong> · Reg:{' '}
                    <span className="font-mono font-semibold text-[#0F294A]">{drawerExam.registrationNumber}</span> ·{' '}
                    {drawerCourse.name}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={drawerIndex <= 0}
                  onClick={() => stepDrawerExam(-1)}
                  title="Previous Exam Form"
                  aria-label="Previous Exam Form"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={drawerIndex < 0 || drawerIndex >= filteredExams.length - 1}
                  onClick={() => stepDrawerExam(1)}
                  title="Next Exam Form"
                  aria-label="Next Exam Form"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const id = drawerExam.id;
                    setDrawerExamId(null);
                    onOpenDetail?.({ type: 'exam', examId: id });
                  }}
                  title="Open Full Exam Detail Page"
                  className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Full Page</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const sid = drawerExam.studentId;
                    setDrawerExamId(null);
                    onOpenDetail?.({ type: 'student', studentId: sid });
                  }}
                  title="Open Student Profile"
                  aria-label="Open Student Profile"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <User className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setDrawerExamId(null)}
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
              <KeyDetailHighlights
                compact
                dateLabel="Exam Schedule & Admit Card"
                dateValue={drawerExam.examDateRange ?? DEFAULT_EXAM_DATES}
                deadlineValue={drawerExam.admitCardNumber ? `Admit No: ${drawerExam.admitCardNumber}` : 'Admit Card Not Yet Issued'}
                subjectLabel="Registered Exam Papers"
                subjects={drawerExam.subjects}
                feeItems={[{ label: 'Examination Fee', amount: drawerCourse.examFee, status: drawerExam.feeStatus }]}
                meritLabel="Attendance Standing (75% Min)"
                meritValue={`${drawerExam.attendancePercent}% (${drawerExam.attendancePercent >= 75 ? 'Eligible' : 'Shortage'})`}
              />

              {/* Attendance & Published Score Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2">
                  <div className="flex items-center justify-between font-bold text-[#0F294A]">
                    <span>Attendance Standing</span>
                    <span className={`font-mono ${drawerExam.attendancePercent >= 75 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                      {drawerExam.attendancePercent}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className={`h-full ${drawerExam.attendancePercent >= 75 ? 'bg-[#15803D]' : 'bg-[#B91C1C]'}`}
                      style={{ width: `${Math.min(100, drawerExam.attendancePercent)}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-[#475569]">
                    {drawerExam.attendancePercent >= 75
                      ? 'Meets mandatory 75% ordinance requirement.'
                      : 'Below 75% threshold — condonation or Hold recommended.'}
                  </div>
                </div>

                <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-1.5">
                  <div className="font-bold text-[#0F294A] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#C2571A]" />
                    <span>Semester Result Standing</span>
                  </div>
                  {drawerExam.publishedScore ? (
                    <div className="grid grid-cols-3 gap-2 pt-1 font-mono">
                      <div>
                        <div className="text-[10px] text-[#64748B]">Marks</div>
                        <div className="font-bold text-[#0F172A]">
                          {drawerExam.publishedScore.totalMarks}/{drawerExam.publishedScore.maxMarks}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#64748B]">SGPA</div>
                        <div className="font-bold text-[#15803D]">{drawerExam.publishedScore.sgpa}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#64748B]">Grade</div>
                        <div className="font-bold text-[#0F294A]">{drawerExam.publishedScore.grade}</div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#64748B]">Result not published yet for this session.</p>
                  )}
                </div>
              </div>

              {/* Revaluation Request Action Panel */}
              {drawerExam.revaluationRequest && (
                <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[#92400E]">
                        Revaluation Request — {drawerExam.revaluationRequest.subject}
                      </div>
                      <div className="text-[11px] font-mono text-[#B45309] mt-0.5">
                        Filed on: {formatDateDDMMYYYY(drawerExam.revaluationRequest.requestedAt)}
                      </div>
                    </div>
                    <StatusText status={drawerExam.revaluationRequest.status} />
                  </div>
                  <p className="text-[#78350F] leading-relaxed">{drawerExam.revaluationRequest.reason}</p>

                  {drawerExam.revaluationRequest.status !== 'Marks Updated' &&
                    drawerExam.revaluationRequest.status !== 'No Change' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {drawerExam.revaluationRequest.status === 'Pending' && (
                          <button
                            type="button"
                            onClick={() => handleRevaluationAction(drawerExam, 'Approved for Re-check')}
                            className="px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#0F294A] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                          >
                            Approve for Re-check
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRevaluationAction(drawerExam, 'Marks Updated')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded hover:bg-[#9E4312] cursor-pointer"
                        >
                          Approve & Update Marks
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRevaluationAction(drawerExam, 'No Change')}
                          className="px-3 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          Close (No Change)
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Exam Centre & Schedule Assignment */}
              <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-3 text-xs">
                <div className="font-bold text-[#0F294A]">Centre Allocation, Schedule & Controller Remarks</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">Examination Centre</label>
                    <input
                      type="text"
                      value={examCentreInput}
                      onChange={(e) => setExamCentreInput(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#0F172A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                      Exam Dates (dd-mm-yyyy)
                    </label>
                    <input
                      type="text"
                      value={examDateInput}
                      onChange={(e) => setExamDateInput(e.target.value)}
                      className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono text-[#0F172A]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Controller Remarks / Condonation Note
                  </label>
                  <textarea
                    rows={2}
                    value={remarksInput}
                    onChange={(e) => setRemarksInput(e.target.value)}
                    placeholder="Add attendance condonation, hold reason, or revaluation remarks..."
                    className="w-full rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs text-[#0F172A]"
                  />
                </div>
              </div>

              {/* Calibrated Exam & Revaluation Eligibility Check */}
              <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#0F294A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C2571A]" />
                      <span>Calibrated Exam & Revaluation Eligibility Check</span>
                    </div>
                    <p className="text-[11px] text-[#64748B] mt-0.5">
                      Evaluates attendance standing, fee clearance, revaluation merit, and compliance risk.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={evaluatingId === drawerExam.id}
                    onClick={handleRunExamDecision}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-55 cursor-pointer"
                  >
                    {evaluatingId === drawerExam.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <span>Run Exam Check</span>
                    )}
                  </button>
                </div>

                {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}

                {drawerExam.decisionReport && (
                  <div className="pt-2 border-t border-[#CBD5E1] bg-white rounded p-3 space-y-1.5">
                    <DecisionNoulRow
                      label="Standard Exam Eligibility Standing Met"
                      answer={drawerExam.decisionReport.answers.eligibility_standing_met}
                    />
                    <DecisionNoulRow
                      label="Revaluation / Marks Correction Warranted"
                      answer={drawerExam.decisionReport.answers.revaluation_warranted}
                    />
                    <DecisionChoiceBlock
                      label="Recommended Controller Disposition"
                      answer={drawerExam.decisionReport.answers.exam_disposition}
                    />
                    <DecisionRubricBlock
                      label="Compliance Exception Risk Rubric"
                      answer={drawerExam.decisionReport.answers.exception_risk_rubric}
                      scaleMax={drawerExam.decisionReport.rubricScaleMax}
                      invertTone
                    />
                    <div className="text-[10px] font-mono text-[#64748B] pt-1">
                      Evaluated: {formatDateTimeDDMMYYYY(drawerExam.decisionReport.evaluatedAt)}
                    </div>
                  </div>
                )}
              </div>

              {drawerExam.attendancePercent < 75 && !drawerExam.admitCardNumber && (
                <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Candidate attendance is <strong>{drawerExam.attendancePercent}%</strong> (below 75%). Add a
                    condonation remark before issuing the Admit Card, or place the form on Hold.
                  </span>
                </div>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {!drawerExam.admitCardNumber && (
                  <button
                    type="button"
                    onClick={() => handleIssueAdmitCard(drawerExam, examCentreInput, examDateInput, remarksInput)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Issue Admit Card</span>
                  </button>
                )}
                {drawerExam.admitCardNumber && (
                  <button
                    type="button"
                    onClick={() => setPreviewAdmit(drawerExam)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Preview Admit Card</span>
                  </button>
                )}
                {drawerExam.status !== 'Result Published' && (
                  <button
                    type="button"
                    onClick={() => handlePublishResult(drawerExam)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Publish Result</span>
                  </button>
                )}
                {drawerExam.publishedScore && (
                  <button
                    type="button"
                    onClick={() => setPreviewMarksheet(drawerExam)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Official Marksheet</span>
                  </button>
                )}
                {drawerExam.status === 'Result Published' &&
                  drawerExam.publishedScore?.resultStatus === 'Pass' &&
                  !state.progressions.some(
                    (p) => p.studentId === drawerExam.studentId && p.fromSessionId === (drawerExam.sessionId ?? 'SES-2026-27')
                  ) && (
                    <button
                      type="button"
                      onClick={() => promoteStudent(drawerExam.id)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Promote Student</span>
                    </button>
                  )}
                {drawerExam.status !== 'Held' && drawerExam.status !== 'Result Published' && (
                  <button
                    type="button"
                    onClick={() => handleHoldExam(drawerExam, remarksInput)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                    <span>Hold Form</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setDrawerExamId(null)}
                className="min-h-[36px] px-4 py-1.5 text-xs font-semibold text-[#334155] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF2F6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {previewAdmit && (
        <AdmitCardModal
          examApp={previewAdmit}
          student={studentById.get(previewAdmit.studentId)}
          university={state.universities.find((u) => u.id === previewAdmit.universityId)}
          college={collegeById.get(previewAdmit.collegeId)}
          course={courseById.get(previewAdmit.courseId)}
          onClose={() => setPreviewAdmit(null)}
        />
      )}

      {previewMarksheet && (
        <MarksheetModal
          examApp={previewMarksheet}
          student={studentById.get(previewMarksheet.studentId)}
          university={state.universities.find((u) => u.id === previewMarksheet.universityId)}
          college={collegeById.get(previewMarksheet.collegeId)}
          course={courseById.get(previewMarksheet.courseId)}
          onClose={() => setPreviewMarksheet(null)}
        />
      )}
    </div>
  );
};
