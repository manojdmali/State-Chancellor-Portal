import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  User,
  FileText,
  ClipboardCheck,
  IndianRupee,
  LifeBuoy,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Mail,
  Phone,
  MapPin,
  Award,
  Building2,
  BookOpen,
  Printer,
  ShieldCheck,
  Clock,
  PenTool,
  ExternalLink,
  Search,
  Send,
  RefreshCw,
  Sparkles,
  Loader2,
  Download,
  Check,
  ShieldAlert,
  PauseCircle,
  FileCheck2,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import {
  ApplicationStatus,
  ExamApplication,
  PortalState,
  RoleId,
  UploadedDocument,
} from '../types/portal';
import {
  ApiErrorAlert,
  DecisionChoiceBlock,
  DecisionNoulRow,
  DecisionRubricBlock,
  StatusText,
} from './StatusText';
import { KeyDetailHighlights } from './KeyDetailHighlights';
import { PaginationBar } from './PaginationBar';
import { ApaarIdentityCard, CategorySeatCutoffStrip } from './InstitutionCrestAndApaar';
import { InstituteDetailPage, UniversityDetailPage } from './InstituteDetailPages';
import { DocumentPreviewItem, DocumentPreviewModal } from './DocumentPreviewModal';
import { AdmitCardModal, MarksheetModal, ReceiptModal, RegistrationSlipModal } from './student/PrintableSlips';
import { StudentAvatar } from './StudentAvatar';
import {
  runAdmissionScrutinyDecision,
  runExamEligibilityDecision,
  runGrievanceTriageDecision,
} from '../services/decisionsApi';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dateFormat';
import { formatSessionShort } from '../data/annualLifecycleSeed';

export type DetailRoute =
  | { type: 'student'; studentId: string; focusAppId?: string }
  | { type: 'application'; applicationId: string }
  | { type: 'merit'; meritListId: string }
  | { type: 'university'; universityId: string }
  | { type: 'college'; collegeId: string }
  | { type: 'course'; courseId: string }
  | { type: 'registration'; registrationId: string }
  | { type: 'exam'; examId: string }
  | { type: 'payment'; paymentId: string }
  | { type: 'grievance'; grievanceId: string };

const DOC_VERIFIER_ROLES: RoleId[] = [
  'admission_officer',
  'college_admin',
  'university_admin',
  'registrar',
  'department_admin',
  'super_admin',
];

const QUICK_REJECT_REASONS = [
  'Blurry or low-resolution scan — upload a sharp copy.',
  'Cropped edges or missing issuing authority seal.',
  'Candidate name or marks mismatch with application form.',
  'Expired or invalid certificate — upload latest copy.',
];

export function getDetailRouteLabel(route: DetailRoute, state: PortalState): string {
  switch (route.type) {
    case 'student': {
      const stu = state.students.find((s) => s.id === route.studentId);
      return stu ? `Student: ${stu.fullName}` : `Student ${route.studentId}`;
    }
    case 'application':
      return `Application ${route.applicationId}`;
    case 'merit': {
      const ml = state.meritLists.find((m) => m.id === route.meritListId);
      return ml ? `${ml.listType} Merit: ${ml.id}` : `Merit List ${route.meritListId}`;
    }
    case 'university': {
      const u = state.universities.find((uni) => uni.id === route.universityId);
      return u ? `University: ${u.code}` : `University ${route.universityId}`;
    }
    case 'college': {
      const c = state.colleges.find((col) => col.id === route.collegeId);
      return c ? `Institute: ${c.code}` : `Institute ${route.collegeId}`;
    }
    case 'course': {
      const crs = state.courses.find((c) => c.id === route.courseId);
      return crs ? `Programme: ${crs.code}` : `Programme ${route.courseId}`;
    }
    case 'registration': {
      const reg = state.registrations.find(
        (r) => r.id === route.registrationId || r.registrationNumber === route.registrationId
      );
      return reg ? `Registration ${reg.registrationNumber}` : `Registration ${route.registrationId}`;
    }
    case 'exam':
      return `Exam ${route.examId}`;
    case 'payment':
      return `Payment ${route.paymentId}`;
    case 'grievance':
      return `Ticket ${route.grievanceId}`;
  }
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

// Visual mini-thumbnail for a photo, signature, or certificate card
const DocumentThumbnail: React.FC<{
  doc: UploadedDocument;
  studentName: string;
  studentId: string;
  percentage?: number;
}> = ({ doc, studentName, studentId, percentage }) => {
  if (doc.previewBase64 && doc.mimeType.startsWith('image/')) {
    return (
      <img
        src={`data:${doc.mimeType};base64,${doc.previewBase64}`}
        alt={`${doc.docType} thumbnail`}
        className="w-full h-32 object-cover rounded border border-[#CBD5E1] bg-white"
      />
    );
  }

  if (doc.docType === 'Photograph') {
    return (
      <div className="w-full h-32 rounded border border-[#CBD5E1] bg-[#EEF4FA] flex items-center justify-center relative overflow-hidden">
        <StudentAvatar
          fallbackName={studentName}
          size="xl"
          shape="rounded"
          className="!w-24 !h-28"
        />
        <span className="absolute bottom-1.5 right-1.5 text-[9px] font-mono bg-[#0F294A]/90 text-white px-1.5 py-0.5 rounded">
          PHOTO
        </span>
      </div>
    );
  }

  if (doc.docType === 'Signature') {
    return (
      <div className="w-full h-32 rounded border border-dashed border-[#94A3B8] bg-[#FFFDF8] flex flex-col items-center justify-center px-3 relative">
        <svg viewBox="0 0 240 60" className="w-full h-14" aria-hidden="true">
          <line x1="12" y1="48" x2="228" y2="48" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
          <text
            x="120"
            y="36"
            textAnchor="middle"
            fill="#0F294A"
            fontSize="20"
            fontStyle="italic"
            fontFamily="Georgia, serif"
          >
            {studentName}
          </text>
          <path d="M48 44 Q120 54 192 40" stroke="#1E3A5F" strokeWidth="1.2" fill="none" />
        </svg>
        <span className="text-[10px] font-mono text-[#64748B] mt-1">Specimen Signature</span>
      </div>
    );
  }

  return (
    <div className="w-full h-32 rounded border border-[#CBD5E1] bg-[#FFFDF9] p-3 flex flex-col justify-between relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[9px] font-bold uppercase tracking-wider text-[#C2571A]">
          {doc.docType.includes('Marksheet') ? 'Board Marks Statement' : 'Official Certificate'}
        </div>
        <FileText className="w-4 h-4 text-[#0F294A] shrink-0" />
      </div>
      <div className="space-y-1">
        <div className="text-[11px] font-bold text-[#0F294A] truncate">{studentName}</div>
        <div className="h-1.5 w-3/4 rounded bg-[#E2E8F0]" />
        <div className="h-1.5 w-1/2 rounded bg-[#E2E8F0]" />
      </div>
      <div className="flex items-center justify-between text-[10px] font-mono text-[#475569] border-t border-[#E2E8F0] pt-1.5">
        <span>{studentId}</span>
        {typeof percentage === 'number' && doc.docType.includes('Marksheet') ? (
          <span className="font-bold text-[#15803D]">{percentage.toFixed(1)}%</span>
        ) : (
          <span>{doc.sizeKb} KB</span>
        )}
      </div>
    </div>
  );
};

interface InnerDetailPageRouterProps {
  route: DetailRoute;
  stack: DetailRoute[];
  rootLabel: string;
  onNavigateDetail: (next: DetailRoute) => void;
  onBack: () => void;
  onJumpStack: (index: number) => void;
  onCloseAll: () => void;
}

export const InnerDetailPageRouter: React.FC<InnerDetailPageRouterProps> = ({
  route,
  stack,
  rootLabel,
  onNavigateDetail,
  onBack,
  onJumpStack,
  onCloseAll,
}) => {
  const { state } = usePortal();

  return (
    <div className="space-y-5">
      {/* Persistent Travel & Breadcrumb Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <nav aria-label="Detail page trail" className="flex flex-wrap items-center gap-1 text-xs min-w-0">
            <button
              type="button"
              onClick={onCloseAll}
              className="text-[#475569] hover:text-[#0F294A] hover:underline font-medium cursor-pointer"
            >
              {rootLabel}
            </button>
            {stack.map((item, idx) => {
              const isLast = idx === stack.length - 1;
              const label = getDetailRouteLabel(item, state);
              return (
                <React.Fragment key={`${item.type}-${idx}`}>
                  <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  {isLast ? (
                    <span className="font-bold text-[#0F294A] truncate max-w-[220px] sm:max-w-xs">{label}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onJumpStack(idx)}
                      className="text-[#475569] hover:text-[#0F294A] hover:underline font-medium truncate max-w-[180px] cursor-pointer"
                    >
                      {label}
                    </button>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={onCloseAll}
          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F294A] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] cursor-pointer shrink-0"
        >
          <span>Return to {rootLabel}</span>
        </button>
      </div>

      {/* Active Inner Detail Page */}
      {route.type === 'student' && (
        <StudentProfileDetailPage
          studentId={route.studentId}
          focusAppId={route.focusAppId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'application' && (
        <ApplicationDetailPage
          key={route.applicationId}
          applicationId={route.applicationId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'merit' && (
        <MeritListDetailPage
          key={route.meritListId}
          meritListId={route.meritListId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'university' && (
        <UniversityDetailPage
          key={route.universityId}
          universityId={route.universityId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'college' && (
        <InstituteDetailPage
          key={route.collegeId}
          collegeId={route.collegeId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'course' && (
        <CourseDetailPage courseId={route.courseId} onNavigateDetail={onNavigateDetail} />
      )}
      {route.type === 'registration' && (
        <RegistrationDetailPage
          registrationId={route.registrationId}
          onNavigateDetail={onNavigateDetail}
        />
      )}
      {route.type === 'exam' && (
        <ExamDetailPage examId={route.examId} onNavigateDetail={onNavigateDetail} />
      )}
      {route.type === 'payment' && (
        <PaymentDetailPage paymentId={route.paymentId} onNavigateDetail={onNavigateDetail} />
      )}
      {route.type === 'grievance' && (
        <GrievanceDetailPage grievanceId={route.grievanceId} onNavigateDetail={onNavigateDetail} />
      )}
    </div>
  );
};

/* ============================================================================
 * 1. ADMIN STUDENT PROFILE DOSSIER (Clickable Photos, Documents & Cross-Links)
 * ============================================================================ */
const StudentProfileDetailPage: React.FC<{
  studentId: string;
  focusAppId?: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ studentId, focusAppId, onNavigateDetail }) => {
  const { state, currentUser, verifyApplicationDocument, verifyAllApplicationDocuments, syncStudentApaarDigiLocker } = usePortal();
  const [activeTab, setActiveTab] = useState<
    'documents' | 'applications' | 'registrations' | 'exams' | 'payments' | 'grievances'
  >('documents');
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [rejectTarget, setRejectTarget] = useState<{ appId: string; docId: string; docType: string } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const student = state.students.find((s) => s.id === studentId);
  const studentApps = useMemo(
    () => state.applications.filter((a) => a.studentId === studentId),
    [state.applications, studentId]
  );
  const studentRegs = useMemo(
    () => state.registrations.filter((r) => r.studentId === studentId),
    [state.registrations, studentId]
  );
  const studentExams = useMemo(
    () => state.examApplications.filter((e) => e.studentId === studentId),
    [state.examApplications, studentId]
  );
  const studentPayments = useMemo(
    () => state.payments.filter((p) => p.studentId === studentId),
    [state.payments, studentId]
  );
  const studentRefunds = useMemo(
    () => state.refunds.filter((r) => r.studentId === studentId),
    [state.refunds, studentId]
  );
  const studentGrievances = useMemo(
    () => state.grievances.filter((g) => g.studentId === studentId),
    [state.grievances, studentId]
  );

  // Flatten all uploaded photos & documents across student's applications
  const allDocuments = useMemo<DocumentPreviewItem[]>(() => {
    const orderedApps = focusAppId
      ? [...studentApps].sort((a, b) => (a.id === focusAppId ? -1 : b.id === focusAppId ? 1 : 0))
      : studentApps;

    const list: DocumentPreviewItem[] = [];
    for (const app of orderedApps) {
      const course = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
      for (const doc of app.documents) {
        list.push({
          doc,
          applicationId: app.id,
          courseName: course?.name,
        });
      }
    }
    return list;
  }, [studentApps, state.courses, focusAppId]);

  const photoIdx = allDocuments.findIndex((item) => item.doc.docType === 'Photograph');
  const signatureIdx = allDocuments.findIndex((item) => item.doc.docType === 'Signature');
  const canVerify = Boolean(currentUser && DOC_VERIFIER_ROLES.includes(currentUser.role));

  if (!student) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Student record <span className="font-mono font-semibold text-[#0F294A]">{studentId}</span> was not found in the active registry.
      </div>
    );
  }

  const verifiedFeeTotal = studentPayments
    .filter((p) => p.status === 'Verified')
    .reduce((sum, p) => sum + p.amount, 0);
  const pendingFeeTotal = studentPayments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + p.amount, 0);

  const verifiedDocsCount = allDocuments.filter((i) => i.doc.verified === 'Verified').length;
  const rejectedDocsCount = allDocuments.filter((i) => i.doc.verified === 'Rejected').length;
  const pendingDocsCount = allDocuments.filter((i) => i.doc.verified === 'Pending').length;

  const latestApp = studentApps[0];
  const primaryCourse = latestApp
    ? state.courses.find((c) => c.id === (latestApp.allottedCourseId ?? latestApp.preferences[0]?.courseId))
    : undefined;
  const primaryUni = latestApp
    ? state.universities.find((u) => u.id === (latestApp.allottedUniversityId ?? latestApp.preferences[0]?.universityId))
    : undefined;

  const handleConfirmReject = () => {
    if (!rejectTarget || !rejectReason.trim()) return;
    verifyApplicationDocument(rejectTarget.appId, rejectTarget.docId, 'Rejected', rejectReason.trim());
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="space-y-5">
      {/* Top Student Profile Dossier Banner with Clickable Portrait & Specimen Signature */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          {/* Left: Clickable Passport Portrait + Identity */}
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <button
              type="button"
              onClick={() => photoIdx >= 0 && setPreviewIdx(photoIdx)}
              disabled={photoIdx < 0}
              title={photoIdx >= 0 ? 'Click to preview Passport Photograph' : 'Candidate Portrait'}
              className="group relative w-28 h-32 rounded-lg border-2 border-[#0F294A] bg-[#EEF4FA] overflow-hidden shrink-0 cursor-pointer disabled:cursor-default focus:outline-none focus:ring-2 focus:ring-[#C2571A]"
            >
              <StudentAvatar
                student={student}
                applications={studentApps}
                size="passport"
                shape="passport"
                className="!w-full !h-full !border-0 !rounded-none"
              />
              {photoIdx >= 0 && (
                <div className="absolute inset-x-0 bottom-0 bg-[#0F294A]/90 group-hover:bg-[#C2571A] text-white text-[10px] font-semibold py-1 px-1.5 flex items-center justify-center gap-1 transition-colors">
                  <Eye className="w-3 h-3" />
                  <span>View Photo</span>
                </div>
              )}
            </button>

            <div className="space-y-2 min-w-0">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#C2571A]">
                  Student Academic Dossier · {student.id}
                  {student.currentSessionId ? ` · AY ${formatSessionShort(student.currentSessionId)}` : ''}
                  {student.cohortType ? ` · ${student.cohortType}` : ''}
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight mt-0.5">
                  {student.fullName}
                </h1>
                <p className="text-xs text-[#475569] mt-0.5">
                  Guardian / Father: <strong className="text-[#0F172A]">{student.fatherName}</strong> · {student.gender} ·{' '}
                  Category: <strong className="text-[#0F294A]">{student.category}</strong> · DOB:{' '}
                  <span className="font-mono">{formatDateDDMMYYYY(student.dob)}</span>
                  {student.currentYearOrSemester ? ` · ${student.currentYearOrSemester}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#334155]">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="w-3.5 h-3.5 text-[#0F294A]" />
                  {student.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#0F294A]" />
                  {student.email}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#0F294A]" />
                  {student.district} — {student.address}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#475569] pt-1">
                <span className="px-2 py-0.5 rounded bg-[#EEF4FA] border border-[#0F294A]/20 text-[#0F294A]">
                  APAAR ID: <strong>{student.apaarId ?? 'Pending'}</strong>
                </span>
                <span>
                  ABC ID: <strong className="text-[#0F294A]">{student.abcId}</strong> ({student.abcCreditsEarned ?? 0} Cr)
                </span>
                <span>·</span>
                <span>
                  Aadhaar: <strong className="text-[#0F172A]">XXXX-XXXX-{student.aadhaarLast4}</strong>
                </span>
                <span>·</span>
                <span>
                  {student.qualifyingExam} ({student.boardOrUniversity}, {student.passingYear})
                </span>
              </div>
            </div>
          </div>

          {/* Right: Clickable Specimen Signature Card + Quick Metrics */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 lg:w-64">
            <button
              type="button"
              onClick={() => signatureIdx >= 0 && setPreviewIdx(signatureIdx)}
              disabled={signatureIdx < 0}
              className="group w-full text-left rounded-md border border-dashed border-[#94A3B8] hover:border-[#0F294A] bg-[#FFFDF8] p-2.5 cursor-pointer disabled:cursor-default transition-colors"
            >
              <div className="flex items-center justify-between text-[10px] font-semibold text-[#475569] mb-1">
                <span className="inline-flex items-center gap-1 text-[#0F294A]">
                  <PenTool className="w-3 h-3 text-[#C2571A]" />
                  <span>Specimen Signature</span>
                </span>
                {signatureIdx >= 0 && (
                  <span className="text-[#0F294A] group-hover:text-[#C2571A] inline-flex items-center gap-0.5">
                    <Eye className="w-3 h-3" />
                    Preview
                  </span>
                )}
              </div>
              <div className="h-11 flex items-center justify-center">
                {signatureIdx >= 0 && allDocuments[signatureIdx].doc.previewBase64 ? (
                  <img
                    src={`data:${allDocuments[signatureIdx].doc.mimeType};base64,${allDocuments[signatureIdx].doc.previewBase64}`}
                    alt="Student signature"
                    className="max-h-10 object-contain"
                  />
                ) : (
                  <span className="italic font-serif text-lg text-[#0F294A]">{student.fullName}</span>
                )}
              </div>
            </button>

            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                <div className="text-[10px] text-[#64748B]">Qualifying %</div>
                <div className="font-mono text-base font-bold text-[#0F294A] tabular-nums">
                  {student.percentageMarks.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                <div className="text-[10px] text-[#64748B]">Documents</div>
                <div className="font-mono text-base font-bold text-[#15803D] tabular-nums">
                  {verifiedDocsCount}/{allDocuments.length}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Highlighted Important Details Strip */}
        <KeyDetailHighlights
          dateLabel="Academic Record & Latest Activity"
          dateValue={
            latestApp
              ? `Last Submitted: ${formatDateDDMMYYYY(latestApp.submittedAt)}`
              : `Passing Year: ${student.passingYear}`
          }
          deadlineValue={
            rejectedDocsCount > 0
              ? `${rejectedDocsCount} Rejected Doc${rejectedDocsCount > 1 ? 's' : ''} Pending Re-upload`
              : pendingDocsCount > 0
                ? `${pendingDocsCount} Document${pendingDocsCount > 1 ? 's' : ''} Awaiting Review`
                : 'All Attached Documents Verified'
          }
          subjectLabel={`Subjects Studied (${student.stream})`}
          subjects={student.subjectsStudied}
          feeItems={[
            { label: 'Verified Fees Paid', amount: verifiedFeeTotal, status: 'Verified' },
            ...(pendingFeeTotal > 0 ? [{ label: 'Pending Dues', amount: pendingFeeTotal, status: 'Pending' }] : []),
          ]}
          meritLabel={primaryUni ? `Primary Institution (${primaryUni.code})` : 'Academic Standing'}
          meritValue={
            primaryCourse
              ? `${primaryCourse.code} · ${latestApp?.meritRank ? `Rank #${latestApp.meritRank}` : `${student.percentageMarks}%`}`
              : `${student.stream} · ${student.percentageMarks}%`
          }
        />

        {/* Quick Alert Banner if Any Document is Rejected */}
        {rejectedDocsCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>{rejectedDocsCount} document{rejectedDocsCount > 1 ? 's' : ''} rejected</strong> on this
                student&apos;s dossier. Click any card below to inspect or re-verify.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              className="text-xs font-bold underline cursor-pointer"
            >
              Inspect Documents
            </button>
          </div>
        )}
      </div>

      {/* 12-Digit APAAR ID · Academic Bank of Credits (ABC) & DigiLocker Academic Passport */}
      <ApaarIdentityCard
        student={student}
        editable={canVerify}
        onSyncApaar={canVerify ? (customId) => syncStudentApaarDigiLocker(student.id, customId) : undefined}
      />

      {/* Cross-Module Section Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E2E8F0] pb-2">
        {(
          [
            ['documents', `Photos & Documents (${allDocuments.length})`],
            ['applications', `Applications (${studentApps.length})`],
            ['registrations', `Registrations (${studentRegs.length})`],
            ['exams', `Examinations (${studentExams.length})`],
            ['payments', `Payments & Refunds (${studentPayments.length})`],
            ['grievances', `Grievances (${studentGrievances.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
              activeTab === key
                ? 'bg-[#0F294A] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#334155] hover:bg-[#EEF4FA]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: CLICKABLE PHOTOS & ATTACHED DOCUMENTS GALLERY */}
      {activeTab === 'documents' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#0F294A]">
                Attached Photos, Signatures & Supporting Certificates
              </h2>
              <p className="text-xs text-[#64748B]">
                Click any photo or document card to open the full-resolution document previewer with zoom and verification controls.
              </p>
            </div>
            {canVerify && latestApp && pendingDocsCount > 0 && (
              <button
                type="button"
                onClick={() => verifyAllApplicationDocuments(latestApp.id)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verify Pending Docs ({latestApp.id})</span>
              </button>
            )}
          </div>

          {rejectTarget && (
            <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2]/70 p-4 space-y-2.5 text-xs">
              <div className="font-bold text-[#991B1B]">
                Reject &ldquo;{rejectTarget.docType}&rdquo; ({rejectTarget.appId}) & Notify {student.fullName}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REJECT_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRejectReason(preset)}
                    className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                      rejectReason === preset
                        ? 'border-[#B91C1C] bg-white text-[#991B1B] font-semibold'
                        : 'border-[#E2E8F0] bg-white text-[#334155]'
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
                placeholder="Provide clear re-upload instructions for the student..."
                className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRejectTarget(null);
                    setRejectReason('');
                  }}
                  className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!rejectReason.trim()}
                  onClick={handleConfirmReject}
                  className="min-h-[34px] px-3.5 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] disabled:opacity-45 cursor-pointer"
                >
                  Confirm Reject & Notify Student
                </button>
              </div>
            </div>
          )}

          {allDocuments.length === 0 ? (
            <div className="text-center py-8 text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-md">
              No uploaded photos or documents found on this student&apos;s applications yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allDocuments.map((item, idx) => {
                const { doc } = item;
                const borderClass =
                  doc.verified === 'Rejected'
                    ? 'border-[#FCA5A5] bg-[#FEF2F2]/40'
                    : doc.verified === 'Verified'
                      ? 'border-[#BBF7D0] bg-white'
                      : 'border-[#FDE68A] bg-[#FFFBEB]/30';
                return (
                  <div
                    key={`${item.applicationId}-${doc.id}`}
                    className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 transition-colors hover:border-[#0F294A] ${borderClass}`}
                  >
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setPreviewIdx(idx)}
                        className="w-full text-left group relative cursor-pointer focus:outline-none"
                      >
                        <DocumentThumbnail
                          doc={doc}
                          studentName={student.fullName}
                          studentId={student.id}
                          percentage={student.percentageMarks}
                        />
                        <div className="absolute inset-0 rounded bg-[#0F294A]/0 group-hover:bg-[#0F294A]/20 flex items-center justify-center transition-colors">
                          <span className="opacity-0 group-hover:opacity-100 bg-[#0F294A] text-white text-[11px] font-semibold px-2.5 py-1 rounded inline-flex items-center gap-1 transition-opacity">
                            <Eye className="w-3.5 h-3.5" />
                            Click to Preview
                          </span>
                        </div>
                      </button>

                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0F294A] truncate">{doc.docType}</div>
                          <div className="text-[11px] font-mono text-[#64748B] truncate">
                            {doc.fileName} · {doc.sizeKb} KB
                          </div>
                        </div>
                        <StatusText status={doc.verified} />
                      </div>

                      <div className="text-[11px] text-[#475569] flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'application', applicationId: item.applicationId })}
                          className="font-mono text-[#0F294A] hover:underline cursor-pointer"
                        >
                          {item.applicationId}
                        </button>
                        <span className="font-mono text-[#64748B]">{formatDateDDMMYYYY(doc.uploadedAt)}</span>
                      </div>

                      {doc.remarks && (
                        <div
                          className={`text-[11px] rounded px-2.5 py-1.5 border ${
                            doc.verified === 'Rejected'
                              ? 'border-[#FECACA] bg-white text-[#991B1B]'
                              : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#334155]'
                          }`}
                        >
                          {doc.remarks}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E2E8F0]">
                      <button
                        type="button"
                        onClick={() => setPreviewIdx(idx)}
                        className="min-h-[34px] flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      {canVerify && doc.verified !== 'Verified' && (
                        <button
                          type="button"
                          onClick={() => verifyApplicationDocument(item.applicationId, doc.id, 'Verified')}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Accept</span>
                        </button>
                      )}
                      {canVerify && (
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget({ appId: item.applicationId, docId: doc.id, docType: doc.docType });
                            setRejectReason(doc.verified === 'Rejected' && doc.remarks ? doc.remarks : '');
                          }}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-white rounded hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LINKED APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {studentApps.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No admission applications submitted yet.</div>
          ) : (
            studentApps.map((app) => {
              const crs = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
              const uni = state.universities.find((u) => u.id === (app.allottedUniversityId ?? app.preferences[0]?.universityId));
              const col = state.colleges.find((c) => c.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId));
              const rejCount = app.documents.filter((d) => d.verified === 'Rejected').length;
              return (
                <div key={app.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFC]">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0F294A]">{app.id}</span>
                      <StatusText status={app.status} />
                      {rejCount > 0 && (
                        <span className="text-[11px] font-semibold text-[#B91C1C]">
                          · {rejCount} Rejected Doc{rejCount > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {crs?.name ?? 'Programme'} ({crs?.code}) · {col?.name} · {uni?.code}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      Submitted: {formatDateDDMMYYYY(app.submittedAt)} · Fee: INR {app.applicationFee} ({app.paymentStatus})
                      {app.meritRank ? ` · Merit Rank #${app.meritRank}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {crs && (
                      <button
                        type="button"
                        onClick={() => onNavigateDetail({ type: 'course', courseId: crs.id })}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                      >
                        Programme
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigateDetail({ type: 'application', applicationId: app.id })}
                      className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                    >
                      <span>Open Application</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: LINKED UNIVERSITY REGISTRATIONS */}
      {activeTab === 'registrations' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {studentRegs.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No University Registration issued for this student yet.</div>
          ) : (
            studentRegs.map((reg) => {
              const crs = state.courses.find((c) => c.id === reg.courseId);
              const uni = state.universities.find((u) => u.id === reg.universityId);
              return (
                <div key={reg.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFC]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#15803D]">{reg.registrationNumber}</span>
                      <StatusText status={reg.status} />
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {crs?.name} · {uni?.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      Issued: {formatDateDDMMYYYY(reg.issuedAt)} · Approved by: {reg.approvedBy}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateDetail({ type: 'registration', registrationId: reg.id })}
                    className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    <span>Open Registration</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 4: LINKED EXAMINATIONS */}
      {activeTab === 'exams' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {studentExams.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No examination applications filed yet.</div>
          ) : (
            studentExams.map((ex) => {
              const crs = state.courses.find((c) => c.id === ex.courseId);
              return (
                <div key={ex.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFC]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0F294A]">{ex.id}</span>
                      <StatusText status={ex.status} />
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A]">
                      {crs?.name} · {ex.semester} · {ex.examSession}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">
                      Attendance: {ex.attendancePercent}% · Fee: {ex.feeStatus}
                      {ex.publishedScore ? ` · SGPA: ${ex.publishedScore.sgpa} (${ex.publishedScore.grade})` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateDetail({ type: 'exam', examId: ex.id })}
                    className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    <span>Open Exam Detail</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 5: LINKED PAYMENTS & REFUNDS */}
      {activeTab === 'payments' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {studentPayments.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No payment transactions recorded.</div>
          ) : (
            studentPayments.map((txn) => (
              <div key={txn.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFC]">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F294A]">{txn.id}</span>
                    <StatusText status={txn.status} />
                  </div>
                  <div className="text-xs font-semibold text-[#0F172A]">
                    {txn.purpose} · <span className="font-mono text-[#15803D]">INR {txn.amount.toLocaleString('en-IN')}</span> · {txn.method}
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    Ref: {txn.referenceId} · Gateway: {txn.gatewayRef} · {formatDateDDMMYYYY(txn.createdAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateDetail({ type: 'payment', paymentId: txn.id })}
                  className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <span>Open Transaction</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
          {studentRefunds.length > 0 && (
            <div className="p-4 bg-[#FFFBEB] text-xs text-[#92400E]">
              <strong>Linked Refund Requests ({studentRefunds.length}):</strong>{' '}
              {studentRefunds.map((r) => `${r.id} (INR ${r.amount} — ${r.status})`).join(' · ')}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: LINKED GRIEVANCES */}
      {activeTab === 'grievances' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
          {studentGrievances.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No helpdesk grievance tickets logged by this student.</div>
          ) : (
            studentGrievances.map((t) => (
              <div key={t.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFC]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#0F294A]">{t.id}</span>
                    <StatusText status={t.status} />
                    <span className="text-[11px] font-semibold text-[#C2571A]">· {t.priority}</span>
                  </div>
                  <div className="text-xs font-semibold text-[#0F172A]">{t.subject}</div>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    {t.category} · Queue: {t.assignedQueue} · SLA Due: {formatDateDDMMYYYY(t.slaDeadline)} ({t.slaHoursRemaining}h left)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateDetail({ type: 'grievance', grievanceId: t.id })}
                  className="min-h-[36px] inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                >
                  <span>Open Ticket</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Rich Visual Document & Photo Previewer Modal */}
      {previewIdx !== null && allDocuments.length > 0 && (
        <DocumentPreviewModal
          items={allDocuments}
          initialIndex={previewIdx}
          student={student}
          application={latestApp}
          canVerify={canVerify}
          onVerifyDoc={verifyApplicationDocument}
          onClose={() => setPreviewIdx(null)}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 2. ADMISSION APPLICATION INNER DETAIL PAGE (Full Scrutiny & Checklist)
 * ============================================================================ */
const ApplicationDetailPage: React.FC<{
  applicationId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ applicationId, onNavigateDetail }) => {
  const {
    state,
    currentUser,
    verifyApplicationDocument,
    verifyAllApplicationDocuments,
    updateApplicationScrutiny,
    saveAdmissionDecisionReport,
    approveAndGenerateRegistration,
    notify,
  } = usePortal();

  const app = state.applications.find((a) => a.id === applicationId);
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [remarks, setRemarks] = useState(app?.scrutinyRemarks ?? '');
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    setRemarks(app?.scrutinyRemarks ?? '');
    setRejectingDocId(null);
    setRejectReason('');
    setPreviewIdx(null);
    setApiError(null);
  }, [app?.id]);

  if (!app) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Application <span className="font-mono font-semibold text-[#0F294A]">{applicationId}</span> not found.
      </div>
    );
  }

  const student = state.students.find((s) => s.id === app.studentId);
  const targetCourseId = app.allottedCourseId ?? app.preferences[0]?.courseId;
  const course = state.courses.find((c) => c.id === targetCourseId);
  const uni = state.universities.find((u) => u.id === (app.allottedUniversityId ?? app.preferences[0]?.universityId));
  const college = state.colleges.find((c) => c.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId));
  const rule =
    state.eligibilityRules.find((r) => r.courseId === targetCourseId) ??
    (course
      ? {
          id: `RULE-${course.code}`,
          courseId: course.id,
          sessionId: app.sessionId,
          version: 'v1.0',
          effectiveDate: '2026-06-01',
          minMarksGeneral: course.categoryCutoffs?.open ?? 50,
          minMarksReserved: course.categoryCutoffs?.sc ?? 45,
          requiredStreams: ['Science', 'Commerce', 'Arts'],
          mandatoryDocuments: ['10th Marksheet', '12th Marksheet', 'Photograph', 'Signature'],
          meritFormula: 'Qualifying Percentage Marks (100% weightage)',
        }
      : null);
  const payment = state.payments.find((p) => p.id === app.paymentTxnId || p.referenceId === app.id);
  const registration = state.registrations.find((r) => r.applicationId === app.id);

  const canVerify = Boolean(currentUser && DOC_VERIFIER_ROLES.includes(currentUser.role));
  const minRequired = app.category === 'General' ? (rule?.minMarksGeneral ?? 45) : (rule?.minMarksReserved ?? 40);
  const meetsMarks = app.percentageMarks >= minRequired;
  const docItems: DocumentPreviewItem[] = app.documents.map((doc) => ({
    doc,
    applicationId: app.id,
    courseName: course?.name,
  }));
  const totalDocs = app.documents.length;
  const verifiedDocs = app.documents.filter((d) => d.verified === 'Verified').length;
  const pendingDocs = app.documents.filter((d) => d.verified === 'Pending').length;
  const rejectedDocs = app.documents.filter((d) => d.verified === 'Rejected').length;
  const verifiedPct = totalDocs > 0 ? Math.round((verifiedDocs / totalDocs) * 100) : 0;
  const missingMandatory = (rule?.mandatoryDocuments ?? []).filter(
    (req) => !app.documents.some((d) => d.docType.toLowerCase() === req.toLowerCase())
  );

  const handleDecision = (status: ApplicationStatus) => {
    updateApplicationScrutiny(
      app.id,
      status,
      remarks.trim() || `Updated application to ${status.replace(/_/g, ' ')} from application scrutiny detail page.`
    );
  };

  const handleConfirmRejectDoc = (docId: string) => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      notify('Please select or enter a specific rejection reason before notifying the student.', 'warning');
      return;
    }
    verifyApplicationDocument(app.id, docId, 'Rejected', trimmed);
    setRejectingDocId(null);
    setRejectReason('');
  };

  const handleRunDecisionCheck = async () => {
    if (!rule || !course) {
      notify('Course eligibility rule metadata is missing for this application.', 'warning');
      return;
    }
    setApiError(null);
    setEvaluating(true);
    try {
      const sampleWithData = app.documents.find((d) => Boolean(d.previewBase64));
      const report = await runAdmissionScrutinyDecision({
        application: app,
        rule: { ...rule, courseName: course.name },
        student,
        documentSample: sampleWithData?.previewBase64
          ? { base64: sampleWithData.previewBase64, mimeType: sampleWithData.mimeType }
          : undefined,
      });
      saveAdmissionDecisionReport(app.id, report);
      notify(`Calibrated eligibility & document evaluation completed for ${app.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#C2571A] uppercase">Admission Scrutiny Dossier</span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={app.status} />
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-mono text-xs text-[#475569]">
                Submitted {formatDateDDMMYYYY(app.submittedAt)}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] mt-1 font-mono">{app.id}</h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Applicant: <strong className="text-[#0F172A]">{app.studentName}</strong> ({app.studentId})
              {student?.apaarId && (
                <>
                  {' · '}APAAR: <span className="font-mono font-semibold text-[#0F294A]">{student.apaarId}</span>
                </>
              )}
              {' · '}Session <span className="font-mono">{app.sessionId}</span> · {uni?.name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Profile</span>
            </button>
            {course && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'course', courseId: course.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Programme</span>
              </button>
            )}
            {payment && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'payment', paymentId: payment.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#15803D] border border-[#BBF7D0] bg-[#F0FDF4] rounded-md hover:bg-[#DCFCE7] cursor-pointer"
              >
                <IndianRupee className="w-3.5 h-3.5" />
                <span>Payment</span>
              </button>
            )}
            {registration && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'registration', registrationId: registration.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#0F294A]/30 bg-[#EEF4FA] rounded-md hover:bg-[#DBEAFE] cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>{registration.registrationNumber}</span>
              </button>
            )}
          </div>
        </div>

        <KeyDetailHighlights
          dateLabel="Submission & Scrutiny Timeline"
          dateValue={`Submitted: ${formatDateDDMMYYYY(app.submittedAt)}`}
          deadlineValue={
            rejectedDocs > 0
              ? `${rejectedDocs} Rejected Doc${rejectedDocs > 1 ? 's' : ''} — Correction Required`
              : 'Merit Cutoff Window: 18-12-2026'
          }
          subjectLabel={`Qualifying Subjects (${app.stream})`}
          subjects={app.subjectsStudied}
          feeItems={[
            { label: 'Application Fee', amount: app.applicationFee, status: app.paymentStatus },
            ...(course ? [{ label: 'Programme Admission Fee', amount: course.admissionFee }] : []),
          ]}
          meritLabel={`Rule ${rule?.version ?? 'v1.0'} Eligibility`}
          meritValue={`${app.percentageMarks.toFixed(1)}% vs ${minRequired}% min (${meetsMarks ? 'PASS' : 'BELOW'})`}
        />
      </div>

      {/* Two-Column Content: Left Scrutiny + Calibrated Check + Preferences | Right Document Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-5">
          {/* Scrutiny Decision & Workflow Action */}
          {canVerify && (
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#0F294A]">Officer Scrutiny Decision</h2>
                <span className="font-mono text-[11px] font-semibold text-[#475569]">
                  {verifiedDocs}/{totalDocs} Docs Verified
                </span>
              </div>

              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter official scrutiny remarks or correction instructions..."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={rejectedDocs > 0}
                  onClick={() => handleDecision('eligible')}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] disabled:opacity-45 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Approve Eligible</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('correction_required')}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-md hover:bg-[#92400E] cursor-pointer"
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Flag Correction</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('rejected')}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>Reject</span>
                </button>
                {app.status === 'admission_confirmed' && (
                  <button
                    type="button"
                    onClick={() => {
                      const reg = approveAndGenerateRegistration(app.id);
                      if (reg) onNavigateDetail({ type: 'registration', registrationId: reg.id });
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    Approve & Issue Registration
                  </button>
                )}
              </div>

              {rejectedDocs > 0 && (
                <p className="text-[11px] text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded px-2.5 py-1.5">
                  Resolve or re-verify the {rejectedDocs} rejected document{rejectedDocs > 1 ? 's' : ''} before marking this application Eligible.
                </p>
              )}
            </div>
          )}

          {/* Automated Rule & Calibrated Scrutiny Check */}
          {canVerify && (
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">Calibrated Scrutiny Evaluation</h2>
                  <p className="text-[11px] text-[#64748B]">Cross-check marks, streams & supporting documents against rules.</p>
                </div>
                <button
                  type="button"
                  disabled={evaluating}
                  onClick={handleRunDecisionCheck}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-50 cursor-pointer"
                >
                  {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{evaluating ? 'Evaluating...' : 'Run Scrutiny Check'}</span>
                </button>
              </div>

              {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}

              {app.decisionReport ? (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 gap-2.5">
                    <DecisionNoulRow
                      label="Academic Eligibility Met"
                      answer={app.decisionReport.answers.academic_eligibility_met}
                    />
                    <DecisionNoulRow
                      label="Documents Complete & Valid"
                      answer={app.decisionReport.answers.documents_complete_and_valid}
                    />
                  </div>
                  <DecisionChoiceBlock
                    label="Recommended Officer Disposition"
                    answer={app.decisionReport.answers.recommended_disposition}
                  />
                  <DecisionRubricBlock
                    label="Application Readiness Rubric"
                    answer={app.decisionReport.answers.readiness_rubric}
                    scaleMax={app.decisionReport.rubricScaleMax}
                  />
                  <div className="text-[10px] font-mono text-[#64748B]">
                    Evaluated: {formatDateTimeDDMMYYYY(app.decisionReport.evaluatedAt)}
                  </div>
                </div>
              ) : (
                <div className="rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                  Click <strong>Run Scrutiny Check</strong> to verify rule thresholds and get a calibrated recommendation.
                </div>
              )}
            </div>
          )}

          {/* Course Preferences */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#0F294A]">Ranked Institution & Course Preferences</h2>
            <div className="space-y-2.5">
              {app.preferences.map((pref) => {
                const pUni = state.universities.find((u) => u.id === pref.universityId);
                const pCol = state.colleges.find((c) => c.id === pref.collegeId);
                const pCrs = state.courses.find((c) => c.id === pref.courseId);
                return (
                  <button
                    key={`${pref.rank}-${pref.courseId}`}
                    type="button"
                    onClick={() => pCrs && onNavigateDetail({ type: 'course', courseId: pCrs.id })}
                    className="w-full text-left rounded-md border border-[#E2E8F0] hover:border-[#0F294A] bg-[#F8FAFC] p-3 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#C2571A]">Preference #{pref.rank}</span>
                      <span className="font-mono text-[#0F294A] font-semibold">{pCrs?.code} →</span>
                    </div>
                    <div className="text-xs font-bold text-[#0F172A] mt-1">{pCrs?.name}</div>
                    <div className="text-[11px] text-[#475569] mt-0.5">
                      {pCol?.name} · {pUni?.name}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] mt-1">
                      Subjects: {pref.subjectCombination}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Correction History */}
          {app.correctionHistory.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-2.5">
              <h2 className="text-sm font-bold text-[#0F294A]">Correction & Re-upload History</h2>
              <div className="space-y-2 text-xs">
                {app.correctionHistory.map((item, i) => (
                  <div key={`${item.date}-${i}`} className="rounded border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                    <div className="flex items-center justify-between font-mono text-[11px] text-[#64748B]">
                      <strong className="text-[#0F294A] font-sans">{item.field}</strong>
                      <span>{formatDateDDMMYYYY(item.date)}</span>
                    </div>
                    <p className="text-[#334155] mt-1">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Clickable Photos & Documents Verification Checklist */}
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Document Verification Checklist ({verifiedDocs}/{totalDocs} Verified)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Inspect each photo or certificate, verify valid uploads, or reject with a reason to notify the student.
              </p>
            </div>
            {canVerify && pendingDocs > 0 && (
              <button
                type="button"
                onClick={() => verifyAllApplicationDocuments(app.id)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verify All Pending ({pendingDocs})</span>
              </button>
            )}
          </div>

          {/* Checklist Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="text-[#15803D] font-semibold">Verified: {verifiedDocs}</span>
              <span className="text-[#B45309] font-semibold">Pending: {pendingDocs}</span>
              <span className="text-[#B91C1C] font-semibold">Rejected: {rejectedDocs}</span>
              <span className="text-[#0F294A] font-bold">{verifiedPct}% Complete</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
              <div
                className={`h-full transition-all ${rejectedDocs > 0 ? 'bg-[#C2571A]' : 'bg-[#15803D]'}`}
                style={{ width: `${verifiedPct}%` }}
              />
            </div>
          </div>

          {missingMandatory.length > 0 && (
            <div className="rounded-md border border-[#F59E0B]/40 bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C2571A]" />
              <div>
                <strong>Missing Mandatory Checklist Items:</strong> {missingMandatory.join(', ')}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {app.documents.map((doc, idx) => {
              const isRejectOpen = rejectingDocId === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`rounded-lg border p-3.5 flex flex-col justify-between gap-2.5 ${
                    doc.verified === 'Rejected'
                      ? 'border-[#FCA5A5] bg-[#FEF2F2]/40'
                      : doc.verified === 'Verified'
                        ? 'border-[#BBF7D0] bg-white'
                        : 'border-[#FDE68A] bg-[#FFFBEB]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className="w-full text-left group relative cursor-pointer"
                  >
                    <DocumentThumbnail
                      doc={doc}
                      studentName={app.studentName}
                      studentId={app.studentId}
                      percentage={app.percentageMarks}
                    />
                    <div className="absolute inset-0 rounded bg-[#0F294A]/0 group-hover:bg-[#0F294A]/20 flex items-center justify-center transition-colors">
                      <span className="opacity-0 group-hover:opacity-100 bg-[#0F294A] text-white text-[11px] font-semibold px-2.5 py-1 rounded inline-flex items-center gap-1 transition-opacity">
                        <Eye className="w-3.5 h-3.5" />
                        Preview
                      </span>
                    </div>
                  </button>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F294A]">{doc.docType}</span>
                      <StatusText status={doc.verified} />
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B] truncate mt-0.5">
                      {doc.fileName} · {doc.sizeKb} KB · {formatDateDDMMYYYY(doc.uploadedAt)}
                    </div>
                    {doc.reuploadedAt && (
                      <div className="text-[10px] font-mono font-semibold text-[#0F766E] mt-0.5">
                        Re-uploaded: {formatDateTimeDDMMYYYY(doc.reuploadedAt)}
                      </div>
                    )}
                    {doc.reviewedBy && doc.reviewedAt && (
                      <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
                        Reviewed by {doc.reviewedBy} · {formatDateTimeDDMMYYYY(doc.reviewedAt)}
                      </div>
                    )}
                    {doc.remarks && (
                      <div className="mt-1.5 text-[11px] text-[#991B1B] bg-white border border-[#FECACA] rounded px-2 py-1">
                        {doc.remarks}
                      </div>
                    )}
                  </div>

                  {/* Inline Reject-with-Reason Form */}
                  {canVerify && isRejectOpen && (
                    <div className="rounded-md border border-[#FCA5A5] bg-white p-2.5 space-y-2 text-[11px]">
                      <div className="font-bold text-[#991B1B]">Reject & Notify Student</div>
                      <div className="flex flex-wrap gap-1">
                        {QUICK_REJECT_REASONS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setRejectReason(preset)}
                            className={`px-2 py-1 rounded border text-left cursor-pointer ${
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
                        placeholder="Reason for rejecting this document..."
                        className="w-full rounded border border-[#CBD5E1] px-2 py-1.5 text-xs text-[#0F172A]"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingDocId(null);
                            setRejectReason('');
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#475569] border border-[#CBD5E1] rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmRejectDoc(doc.id)}
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] cursor-pointer"
                        >
                          Confirm Reject
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 pt-2 border-t border-[#E2E8F0]">
                    <button
                      type="button"
                      onClick={() => setPreviewIdx(idx)}
                      title="Preview Document"
                      aria-label={`Preview ${doc.docType}`}
                      className="min-h-[34px] flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    {canVerify && doc.verified !== 'Verified' && (
                      <button
                        type="button"
                        onClick={() => verifyApplicationDocument(app.id, doc.id, 'Verified')}
                        title="Accept & Verify Document"
                        aria-label={`Verify ${doc.docType}`}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Verify</span>
                      </button>
                    )}
                    {canVerify && (
                      <button
                        type="button"
                        onClick={() => {
                          setRejectingDocId(isRejectOpen ? null : doc.id);
                          setRejectReason(doc.verified === 'Rejected' && doc.remarks ? doc.remarks : '');
                        }}
                        title="Reject Document with Reason"
                        aria-label={`Reject ${doc.docType}`}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-white rounded hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {college && (
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#475569] flex flex-wrap items-center justify-between gap-2">
              <span>
                Host Institution: <strong className="text-[#0F294A]">{college.name}</strong> ({college.category},{' '}
                {college.district})
              </span>
              <span className="font-mono">{college.email}</span>
            </div>
          )}
        </div>
      </div>

      {previewIdx !== null && docItems.length > 0 && (
        <DocumentPreviewModal
          items={docItems}
          initialIndex={previewIdx}
          student={student}
          application={app}
          canVerify={canVerify}
          onVerifyDoc={verifyApplicationDocument}
          onClose={() => setPreviewIdx(null)}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 3. PROGRAMME / COURSE & SEAT MATRIX INNER DETAIL PAGE
 * ============================================================================ */
const CourseDetailPage: React.FC<{
  courseId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ courseId, onNavigateDetail }) => {
  const { state } = usePortal();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const course = state.courses.find((c) => c.id === courseId);
  if (!course) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Programme <span className="font-mono font-semibold text-[#0F294A]">{courseId}</span> not found.
      </div>
    );
  }

  const uni = state.universities.find((u) => u.id === course.universityId);
  const college = state.colleges.find((c) => c.id === course.collegeId);
  const rule = state.eligibilityRules.find((r) => r.courseId === course.id);
  const meritLists = state.meritLists.filter((m) => m.courseId === course.id);
  const courseApps = state.applications.filter(
    (a) => a.allottedCourseId === course.id || a.preferences.some((p) => p.courseId === course.id)
  );
  const filteredApps = courseApps.filter(
    (a) =>
      !search.trim() ||
      a.studentName.toLowerCase().includes(search.toLowerCase()) ||
      a.id.toLowerCase().includes(search.toLowerCase())
  );
  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedApps = filteredApps.slice((safePage - 1) * pageSize, safePage * pageSize);

  const occupancyPct = Math.min(100, Math.round((course.filledSeats / Math.max(1, course.totalSeats)) * 100));

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#C2571A]">
              {course.level} Programme · {course.code} · {course.department}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] mt-1">{course.name}</h1>
            <p className="text-xs text-[#475569] mt-0.5 flex flex-wrap items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-[#0F294A]" />
              {college ? (
                <button
                  type="button"
                  onClick={() => onNavigateDetail({ type: 'college', collegeId: college.id })}
                  className="font-semibold text-[#0F294A] hover:text-[#C2571A] hover:underline cursor-pointer"
                >
                  {college.name} ({college.code})
                </button>
              ) : (
                <span>Host College</span>
              )}
              <span>·</span>
              {uni ? (
                <button
                  type="button"
                  onClick={() => onNavigateDetail({ type: 'university', universityId: uni.id })}
                  className="font-medium text-[#0F294A] hover:text-[#C2571A] hover:underline cursor-pointer"
                >
                  {uni.name}
                </button>
              ) : (
                <span>University</span>
              )}
              <span>·</span>
              <span>Duration: {course.durationYears} Years</span>
            </p>
          </div>
          <div className="text-right font-mono">
            <div className="text-[11px] text-[#64748B]">Seat Occupancy</div>
            <div className="text-xl font-bold text-[#0F294A] tabular-nums">
              {course.filledSeats} / {course.totalSeats} ({occupancyPct}%)
            </div>
            <div className="w-44 h-2 bg-[#E2E8F0] rounded-full overflow-hidden mt-1.5">
              <div className="h-full bg-[#0F294A]" style={{ width: `${occupancyPct}%` }} />
            </div>
          </div>
        </div>

        {/* Category-Wise Intake & Cutoff Strip */}
        <CategorySeatCutoffStrip seats={course.categorySeats} cutoffs={course.categoryCutoffs} />

        <KeyDetailHighlights
          dateLabel="Eligibility Rule Effective Date"
          dateValue={rule ? `${rule.version} · Effective ${formatDateDDMMYYYY(rule.effectiveDate)}` : 'Session 2026-27 Active'}
          deadlineValue={`Min Marks: ${rule?.minMarksGeneral ?? 45}% Gen / ${rule?.minMarksReserved ?? 40}% Reserved`}
          subjectLabel="Programme Core & Elective Subjects"
          subjects={course.subjects}
          feeItems={[
            { label: 'Application Fee', amount: course.applicationFee },
            { label: 'Admission Fee', amount: course.admissionFee },
            { label: 'Semester Exam Fee', amount: course.examFee },
          ]}
          meritLabel="Active Applications"
          meritValue={`${courseApps.length} Applicants · ${meritLists.length} Merit List${meritLists.length === 1 ? '' : 's'}`}
        />

        {rule && (
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <div className="text-[11px] text-[#64748B]">Required Streams</div>
              <div className="font-semibold text-[#0F172A] mt-0.5">{rule.requiredStreams.join(', ')}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">Mandatory Documents</div>
              <div className="font-semibold text-[#0F172A] mt-0.5">{rule.mandatoryDocuments.join(', ')}</div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">Merit Formula</div>
              <div className="font-mono text-[#0F294A] mt-0.5">{rule.meritFormula}</div>
            </div>
          </div>
        )}

        {meritLists.length > 0 && (
          <div className="rounded-md border border-[#E2E8F0] bg-white p-4 space-y-2.5">
            <div className="text-xs font-bold text-[#0F294A]">Linked Merit Lists ({meritLists.length})</div>
            <div className="flex flex-wrap gap-2">
              {meritLists.map((ml) => (
                <button
                  key={ml.id}
                  type="button"
                  onClick={() => onNavigateDetail({ type: 'merit', meritListId: ml.id })}
                  className="min-h-[34px] inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0F294A] hover:bg-[#EEF4FA] text-xs cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5 text-[#C2571A]" />
                  <span className="font-mono font-bold text-[#0F294A]">{ml.id}</span>
                  <span className="text-[#475569]">({ml.listType} · {ml.entries.length} ranked)</span>
                  <StatusText status={ml.status} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Applicants Table for This Course */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#0F294A]">
              Programme Applicants & Enrolled Students ({filteredApps.length})
            </h2>
            <p className="text-xs text-[#64748B]">Inspect any application dossier or student profile using the row icons.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter student or App ID..."
              className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded-md"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569]">
                <th className="py-2.5 px-4 font-semibold">Student</th>
                <th className="py-2.5 px-4 font-semibold">Application & Date</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold text-right">Marks %</th>
                <th className="py-2.5 px-4 font-semibold">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedApps.map((app) => (
                <tr key={app.id} className="hover:bg-[#F8FAFC]">
                  <td className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => onNavigateDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })}
                      className="font-semibold text-[#0F294A] hover:underline cursor-pointer text-left"
                    >
                      {app.studentName}
                    </button>
                    <div className="text-[11px] font-mono text-[#64748B]">{app.studentId}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-mono font-semibold text-[#0F294A]">{app.id}</div>
                    <div className="text-[10px] font-mono text-[#64748B]">{formatDateDDMMYYYY(app.submittedAt)}</div>
                  </td>
                  <td className="py-2.5 px-4">{app.category}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums">{app.percentageMarks.toFixed(1)}%</td>
                  <td className="py-2.5 px-4"><StatusText status={app.status} /></td>
                  <td className="py-2.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNavigateDetail({ type: 'application', applicationId: app.id })}
                        title="Open Application Scrutiny Detail"
                        aria-label={`View application ${app.id}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/30 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })}
                        title="View Student Profile & Photos"
                        aria-label={`View student ${app.studentName}`}
                        className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:border-[#0F294A] cursor-pointer"
                      >
                        <User className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#475569]">
            <span>Page {safePage} of {totalPages}</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 border border-[#CBD5E1] rounded bg-white disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 border border-[#CBD5E1] rounded bg-white disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. UNIVERSITY REGISTRATION / ENROLMENT INNER DETAIL PAGE
 * ============================================================================ */
const RegistrationDetailPage: React.FC<{
  registrationId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ registrationId, onNavigateDetail }) => {
  const { state } = usePortal();
  const [showSlip, setShowSlip] = useState(false);
  const [previewAdmitExam, setPreviewAdmitExam] = useState<ExamApplication | null>(null);

  const reg = state.registrations.find(
    (r) => r.id === registrationId || r.registrationNumber === registrationId
  );

  if (!reg) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        University registration record <span className="font-mono font-semibold">{registrationId}</span> not found.
      </div>
    );
  }

  const student = state.students.find((s) => s.id === reg.studentId);
  const uni = state.universities.find((u) => u.id === reg.universityId);
  const college = state.colleges.find((c) => c.id === reg.collegeId);
  const course = state.courses.find((c) => c.id === reg.courseId);
  const linkedExams = state.examApplications.filter((e) => e.registrationNumber === reg.registrationNumber);

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#15803D]">University Enrolment Record</span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={reg.status} />
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-mono text-[#475569]">Issued {formatDateDDMMYYYY(reg.issuedAt)}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-[#0F294A] mt-1">
              {reg.registrationNumber}
            </h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Enrolled Student: <strong className="text-[#0F172A]">{reg.studentName}</strong> ({reg.studentId})
              {student?.apaarId ? ` · APAAR: ${student.apaarId}` : ''} · Approved by <strong>{reg.approvedBy}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowSlip(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Registration Slip</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateDetail({ type: 'student', studentId: reg.studentId })}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Dossier</span>
            </button>
          </div>
        </div>

        <KeyDetailHighlights
          dateLabel="Registration Issue Date & Session"
          dateValue={`Issued: ${formatDateDDMMYYYY(reg.issuedAt)}`}
          deadlineValue={`Academic Session: ${reg.sessionId}`}
          subjectLabel="Enrolled Subjects Mapped"
          subjects={reg.subjects}
          feeItems={course ? [{ label: 'Course Admission Fee', amount: course.admissionFee, status: 'Verified' }] : []}
          meritLabel="APAAR / ABC Identity"
          meritValue={student?.apaarId ? `${student.apaarId} (Verified)` : (student?.abcId ?? 'Synced')}
        />

        {/* Quick Cross-Module Travel Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <button
            type="button"
            onClick={() => onNavigateDetail({ type: 'application', applicationId: reg.applicationId })}
            className="text-left p-3.5 rounded-md border border-[#E2E8F0] hover:border-[#0F294A] bg-[#F8FAFC] cursor-pointer"
          >
            <div className="text-[11px] text-[#64748B]">Source Admission Application</div>
            <div className="font-mono font-bold text-[#0F294A] mt-0.5">{reg.applicationId} →</div>
          </button>
          {course && (
            <button
              type="button"
              onClick={() => onNavigateDetail({ type: 'course', courseId: course.id })}
              className="text-left p-3.5 rounded-md border border-[#E2E8F0] hover:border-[#0F294A] bg-[#F8FAFC] cursor-pointer"
            >
              <div className="text-[11px] text-[#64748B]">Programme & Seat Matrix</div>
              <div className="font-bold text-[#0F294A] mt-0.5">{course.name} ({course.code}) →</div>
            </button>
          )}
          <div className="p-3.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
            <div className="text-[11px] text-[#64748B]">Institution</div>
            <div className="font-semibold text-[#0F172A] mt-0.5">{college?.name}</div>
            <div className="text-[11px] text-[#64748B]">{uni?.name}</div>
          </div>
        </div>
      </div>

      {/* Linked Examination Forms */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#0F294A]">Linked Examination Forms ({linkedExams.length})</h2>
        {linkedExams.length === 0 ? (
          <p className="text-xs text-[#64748B]">No examination form submitted under this registration number yet.</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
            {linkedExams.map((ex) => (
              <div key={ex.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-mono font-bold text-[#0F294A]">{ex.id} · {ex.semester}</div>
                  <div className="text-[#475569]">
                    {ex.examDateRange ?? ex.examSession} · Attendance {ex.attendancePercent}%
                    {ex.admitCardNumber ? ` · Admit: ${ex.admitCardNumber}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusText status={ex.status} />
                  {ex.admitCardNumber && (
                    <button
                      type="button"
                      onClick={() => setPreviewAdmitExam(ex)}
                      title="Print Admit Card"
                      aria-label={`Print admit card ${ex.admitCardNumber}`}
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#C2571A]/40 bg-[#FFF7ED] text-[#C2571A] hover:bg-[#C2571A] hover:text-white cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigateDetail({ type: 'exam', examId: ex.id })}
                    title="Open Exam Detail Page"
                    aria-label={`Open exam ${ex.id}`}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/30 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showSlip && (
        <RegistrationSlipModal
          registration={reg}
          student={student}
          university={uni}
          college={college}
          course={course}
          onClose={() => setShowSlip(false)}
        />
      )}

      {previewAdmitExam && (
        <AdmitCardModal
          examApp={previewAdmitExam}
          student={student}
          university={uni}
          college={college}
          course={course}
          onClose={() => setPreviewAdmitExam(null)}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 5. EXAMINATION, ADMIT CARD & REVALUATION INNER DETAIL PAGE
 * ============================================================================ */
const ExamDetailPage: React.FC<{
  examId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ examId, onNavigateDetail }) => {
  const { state, currentUser, updateExamApplication, saveExamDecisionReport, notify } = usePortal();
  const [showAdmitCard, setShowAdmitCard] = useState(false);
  const [showMarksheet, setShowMarksheet] = useState(false);

  const exam = state.examApplications.find((e) => e.id === examId);
  const college = exam ? state.colleges.find((c) => c.id === exam.collegeId) : undefined;

  const [examCentre, setExamCentre] = useState('');
  const [examDates, setExamDates] = useState('14-12-2026 to 22-12-2026');
  const [remarks, setRemarks] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!exam) return;
    setExamCentre(exam.examCentre ?? `Block-A Examination Hall, ${college?.name ?? 'University Campus'}`);
    setExamDates(exam.examDateRange ?? '14-12-2026 to 22-12-2026');
    setRemarks(exam.remarks ?? '');
    setApiError(null);
  }, [exam?.id, college?.name]);

  if (!exam) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Examination record <span className="font-mono font-semibold">{examId}</span> not found.
      </div>
    );
  }

  const student = state.students.find((s) => s.id === exam.studentId);
  const uni = state.universities.find((u) => u.id === exam.universityId);
  const course = state.courses.find((c) => c.id === exam.courseId);
  const reg = state.registrations.find((r) => r.registrationNumber === exam.registrationNumber);
  const canControl = Boolean(
    currentUser && ['exam_controller', 'university_admin', 'department_admin', 'super_admin'].includes(currentUser.role)
  );
  const attendanceMet = exam.attendancePercent >= 75;

  const handleIssueAdmit = () => {
    const admitNo = exam.admitCardNumber ?? `ADM-${uni?.code ?? 'UNI'}-26W-${exam.id.slice(-3)}`;
    updateExamApplication(
      exam.id,
      {
        status: 'Admit Card Issued',
        admitCardNumber: admitNo,
        examCentre: examCentre.trim() || `${college?.name ?? 'University Campus'} — Main Examination Block`,
        examDateRange: examDates.trim() || '14-12-2026 to 22-12-2026',
        remarks: remarks.trim() || exam.remarks,
      },
      'ADMIT_CARD_ISSUED',
      `Issued Admit Card ${admitNo} from Exam Inner Detail page.`
    );
  };

  const handleHoldExam = () => {
    updateExamApplication(
      exam.id,
      {
        status: 'Held',
        remarks:
          remarks.trim() ||
          (!attendanceMet
            ? `Held due to attendance shortage (${exam.attendancePercent}% < 75% ordinance minimum).`
            : 'Held pending Controller of Examinations verification.'),
      },
      'EXAM_FORM_HELD',
      `Placed exam form ${exam.id} on Hold.`
    );
  };

  const handlePublishResult = () => {
    updateExamApplication(
      exam.id,
      {
        status: 'Result Published',
        publishedScore: exam.publishedScore ?? {
          totalMarks: 416,
          maxMarks: 500,
          sgpa: 8.4,
          grade: 'A',
          resultStatus: 'Pass',
        },
        remarks: remarks.trim() || exam.remarks,
      },
      'RESULT_PUBLISHED',
      `Published semester result for ${exam.id} from Exam Inner Detail page.`
    );
  };

  const handleRevaluationDecision = (nextStatus: 'Approved for Re-check' | 'Marks Updated' | 'No Change') => {
    if (!exam.revaluationRequest) return;
    const updatedScore =
      nextStatus === 'Marks Updated' && exam.publishedScore
        ? {
            ...exam.publishedScore,
            totalMarks: Math.min(exam.publishedScore.maxMarks, exam.publishedScore.totalMarks + 18),
            sgpa: Math.min(10, Number((exam.publishedScore.sgpa + 0.35).toFixed(2))),
            grade: 'O',
          }
        : exam.publishedScore;

    updateExamApplication(
      exam.id,
      {
        revaluationRequest: { ...exam.revaluationRequest, status: nextStatus },
        publishedScore: updatedScore,
        remarks: remarks.trim() || exam.remarks,
      },
      nextStatus === 'Marks Updated'
        ? 'REVALUATION_MARKS_UPDATED'
        : nextStatus === 'Approved for Re-check'
          ? 'REVALUATION_APPROVED'
          : 'REVALUATION_NO_CHANGE',
      `Updated revaluation for ${exam.revaluationRequest.subject} to "${nextStatus}".`
    );
  };

  const handleRunDecision = async () => {
    if (!course) {
      notify('Course metadata is unavailable for this examination form.', 'warning');
      return;
    }
    setApiError(null);
    setEvaluating(true);
    try {
      const report = await runExamEligibilityDecision({
        examRecord: { ...exam, courseName: course.name },
        mode: exam.revaluationRequest ? 'revaluation' : 'exam_form',
      });
      saveExamDecisionReport(exam.id, report);
      notify(`Calibrated examination check completed for ${exam.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#C2571A]">Examination & Revaluation Dossier</span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={exam.status} />
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-mono text-[#475569]">{exam.semester}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-[#0F294A] mt-1">{exam.id}</h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Candidate: <strong className="text-[#0F172A]">{exam.studentName}</strong>
              {student?.apaarId ? ` · APAAR: ${student.apaarId}` : ''} · Reg No:{' '}
              <span className="font-mono font-semibold text-[#0F294A]">{exam.registrationNumber}</span> · {college?.name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {exam.admitCardNumber && (
              <button
                type="button"
                onClick={() => setShowAdmitCard(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Admit Card</span>
              </button>
            )}
            {exam.status === 'Result Published' && exam.publishedScore && (
              <button
                type="button"
                onClick={() => setShowMarksheet(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Official Marksheet</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateDetail({ type: 'student', studentId: exam.studentId })}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Profile</span>
            </button>
            {reg && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'registration', registrationId: reg.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Registration</span>
              </button>
            )}
            {course && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'course', courseId: course.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{course.code}</span>
              </button>
            )}
          </div>
        </div>

        <KeyDetailHighlights
          dateLabel="Examination Schedule & Centre"
          dateValue={exam.examDateRange ?? '14-12-2026 to 22-12-2026'}
          deadlineValue={exam.examCentre ?? 'Centre assigned upon Admit Card issue'}
          subjectLabel="Registered Exam Papers"
          subjects={exam.subjects}
          feeItems={[{ label: 'Examination Fee', amount: course?.examFee ?? 1000, status: exam.feeStatus }]}
          meritLabel="Attendance Standing (75% Min)"
          meritValue={`${exam.attendancePercent}% (${attendanceMet ? 'Eligible' : 'Shortage — Hold'})`}
        />
      </div>

      {/* Two-Column Actionable Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* Attendance & Published Result */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-2.5">
              <div className="flex items-center justify-between font-bold text-[#0F294A]">
                <span>Attendance Compliance</span>
                <span className={`font-mono ${attendanceMet ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                  {exam.attendancePercent}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className={`h-full ${attendanceMet ? 'bg-[#15803D]' : 'bg-[#B91C1C]'}`}
                  style={{ width: `${Math.min(100, exam.attendancePercent)}%` }}
                />
              </div>
              <p className="text-[11px] text-[#475569]">
                {attendanceMet
                  ? 'Candidate satisfies the mandatory 75% semester attendance threshold.'
                  : 'Attendance is below 75%; requires condonation note or Hold status.'}
              </p>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-2">
              <div className="font-bold text-[#0F294A] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C2571A]" />
                <span>Published Result / SGPA</span>
              </div>
              {exam.publishedScore ? (
                <div className="grid grid-cols-3 gap-2 pt-1 font-mono">
                  <div>
                    <div className="text-[10px] text-[#64748B]">Marks</div>
                    <div className="font-bold text-[#0F172A]">
                      {exam.publishedScore.totalMarks}/{exam.publishedScore.maxMarks}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B]">SGPA</div>
                    <div className="font-bold text-[#15803D]">{exam.publishedScore.sgpa}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#64748B]">Grade</div>
                    <div className="font-bold text-[#0F294A]">
                      {exam.publishedScore.grade} ({exam.publishedScore.resultStatus})
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-[11px] text-[#64748B]">Result has not been published yet for this session.</p>
              )}
            </div>
          </div>

          {/* Revaluation Request Card */}
          {exam.revaluationRequest && (
            <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-5 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <strong className="text-sm text-[#92400E]">
                    Revaluation Request — {exam.revaluationRequest.subject}
                  </strong>
                  <div className="text-[11px] font-mono text-[#B45309] mt-0.5">
                    Filed on: {formatDateDDMMYYYY(exam.revaluationRequest.requestedAt)}
                  </div>
                </div>
                <StatusText status={exam.revaluationRequest.status} />
              </div>
              <p className="text-[#78350F] leading-relaxed">{exam.revaluationRequest.reason}</p>

              {canControl &&
                exam.revaluationRequest.status !== 'Marks Updated' &&
                exam.revaluationRequest.status !== 'No Change' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {exam.revaluationRequest.status === 'Pending' && (
                      <button
                        type="button"
                        onClick={() => handleRevaluationDecision('Approved for Re-check')}
                        className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#0F294A] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                      >
                        Approve for Re-check
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRevaluationDecision('Marks Updated')}
                      className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                    >
                      Approve & Update Marks
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRevaluationDecision('No Change')}
                      className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      Close (No Change)
                    </button>
                  </div>
                )}
            </div>
          )}

          {/* Controller Actions & Centre Assignment */}
          {canControl && (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-4 text-xs">
              <h2 className="text-sm font-bold text-[#0F294A]">Controller Actions, Centre & Schedule</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">Examination Centre</label>
                  <input
                    type="text"
                    value={examCentre}
                    onChange={(e) => setExamCentre(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">Exam Dates (dd-mm-yyyy)</label>
                  <input
                    type="text"
                    value={examDates}
                    onChange={(e) => setExamDates(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono text-[#0F172A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                  Controller Remarks / Condonation Note
                </label>
                <textarea
                  rows={2}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Record attendance condonation, hold reason, or revaluation remarks..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A]"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]">
                {exam.status !== 'Admit Card Issued' && exam.status !== 'Result Published' && (
                  <button
                    type="button"
                    onClick={handleIssueAdmit}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Approve & Issue Admit Card</span>
                  </button>
                )}
                {exam.status !== 'Result Published' && (
                  <button
                    type="button"
                    onClick={handlePublishResult}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Publish Semester Result</span>
                  </button>
                )}
                {exam.status !== 'Held' && exam.status !== 'Result Published' && (
                  <button
                    type="button"
                    onClick={handleHoldExam}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                    <span>Hold Form</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Calibrated Exam & Revaluation Evaluation */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">Calibrated Exam Eligibility Check</h2>
                <p className="text-[11px] text-[#64748B]">Scores attendance, fee standing & revaluation merit.</p>
              </div>
              {canControl && (
                <button
                  type="button"
                  disabled={evaluating}
                  onClick={handleRunDecision}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-50 cursor-pointer"
                >
                  {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{evaluating ? 'Evaluating...' : 'Run Check'}</span>
                </button>
              )}
            </div>

            {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}

            {exam.decisionReport ? (
              <div className="space-y-2 pt-1">
                <DecisionNoulRow
                  label="Standard Exam Eligibility Standing Met"
                  answer={exam.decisionReport.answers.eligibility_standing_met}
                />
                <DecisionNoulRow
                  label="Revaluation / Marks Correction Warranted"
                  answer={exam.decisionReport.answers.revaluation_warranted}
                />
                <DecisionChoiceBlock
                  label="Recommended Controller Disposition"
                  answer={exam.decisionReport.answers.exam_disposition}
                />
                <DecisionRubricBlock
                  label="Compliance Exception Risk Rubric"
                  answer={exam.decisionReport.answers.exception_risk_rubric}
                  scaleMax={exam.decisionReport.rubricScaleMax}
                  invertTone
                />
                <div className="text-[10px] font-mono text-[#64748B]">
                  Evaluated: {formatDateTimeDDMMYYYY(exam.decisionReport.evaluatedAt)}
                </div>
              </div>
            ) : (
              <div className="rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
                Run the calibrated check to verify attendance condonation standing and compliance risk.
              </div>
            )}
          </div>

          {exam.remarks && (
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#475569]">Latest Controller Remark</div>
              <p className="text-[#0F172A] mt-1">{exam.remarks}</p>
            </div>
          )}
        </div>
      </div>

      {showAdmitCard && (
        <AdmitCardModal
          examApp={exam}
          student={student}
          university={uni}
          college={college}
          course={course}
          onClose={() => setShowAdmitCard(false)}
        />
      )}

      {showMarksheet && (
        <MarksheetModal
          examApp={exam}
          student={student}
          university={uni}
          college={college}
          course={course}
          onClose={() => setShowMarksheet(false)}
        />
      )}
    </div>
  );
};

/* ============================================================================
 * 6. FINANCE PAYMENT, IDEMPOTENCY & REFUND INNER DETAIL PAGE
 * ============================================================================ */
const PaymentDetailPage: React.FC<{
  paymentId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ paymentId, onNavigateDetail }) => {
  const { state, currentUser, reconcilePayment, simulateDuplicateCallback, processRefundRequest } = usePortal();
  const [showReceipt, setShowReceipt] = useState(false);

  const txn = state.payments.find((p) => p.id === paymentId);
  if (!txn) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Payment transaction <span className="font-mono font-semibold">{paymentId}</span> not found.
      </div>
    );
  }

  const uni = state.universities.find((u) => u.id === txn.universityId);
  const college = state.colleges.find((c) => c.id === txn.collegeId);
  const linkedApp = state.applications.find((a) => a.id === txn.referenceId);
  const linkedExam = state.examApplications.find((e) => e.id === txn.referenceId);
  const linkedRefunds = state.refunds.filter((r) => r.paymentId === txn.id);
  const canFinance = Boolean(
    currentUser && ['finance_officer', 'university_admin', 'department_admin', 'super_admin'].includes(currentUser.role)
  );

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#15803D]">Payment & Reconciliation Record</span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={txn.status} />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-mono text-[#0F294A] mt-1">{txn.id}</h1>
            <p className="text-xs text-[#475569] mt-0.5">
              Payer: <strong className="text-[#0F172A]">{txn.studentName}</strong> ({txn.studentId}) · {uni?.name} ·{' '}
              {college?.name}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowReceipt(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Official Receipt</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateDetail({ type: 'student', studentId: txn.studentId })}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span>Student Profile</span>
            </button>
            {linkedApp && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'application', applicationId: linkedApp.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <span>Application {linkedApp.id}</span>
              </button>
            )}
            {linkedExam && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'exam', examId: linkedExam.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <span>Exam {linkedExam.id}</span>
              </button>
            )}
          </div>
        </div>

        <KeyDetailHighlights
          dateLabel="Transaction Date & Time"
          dateValue={formatDateTimeDDMMYYYY(txn.createdAt)}
          deadlineValue={`Gateway Ref: ${txn.gatewayRef}`}
          feeItems={[{ label: txn.purpose, amount: txn.amount, status: txn.status }]}
          meritLabel="Idempotency Guard"
          meritValue={`${txn.duplicateAttemptsBlocked} Duplicate Callback${txn.duplicateAttemptsBlocked === 1 ? '' : 's'} Blocked`}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-4">
          <div>
            <div className="text-[11px] text-[#64748B]">Idempotency Key</div>
            <div className="font-mono font-semibold text-[#0F172A] break-all mt-0.5">{txn.idempotencyKey}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#64748B]">Payment Method</div>
            <div className="font-semibold text-[#0F172A] mt-0.5">{txn.method}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#64748B]">Linked Entity Reference</div>
            <div className="font-mono font-semibold text-[#0F294A] mt-0.5">{txn.referenceId}</div>
          </div>
        </div>

        {canFinance && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0]">
            {txn.status === 'Pending' && (
              <button
                type="button"
                onClick={() => reconcilePayment(txn.id, 'Verified')}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verify via Server Gateway</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => simulateDuplicateCallback(txn.id)}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Test Duplicate Callback Idempotency</span>
            </button>
          </div>
        )}
      </div>

      {/* Associated Refund Requests */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
        <h2 className="text-sm font-bold text-[#0F294A]">Linked Refund Requests ({linkedRefunds.length})</h2>
        {linkedRefunds.length === 0 ? (
          <p className="text-xs text-[#64748B]">No refund request filed against this transaction.</p>
        ) : (
          <div className="space-y-3">
            {linkedRefunds.map((ref) => (
              <div
                key={ref.id}
                className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#0F294A]">{ref.id}</span>
                    <StatusText status={ref.status} />
                    <span className="font-mono font-bold text-[#C2571A]">
                      INR {ref.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-[#334155]">{ref.reason}</p>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    Requested: {formatDateDDMMYYYY(ref.requestedAt)}
                    {ref.reviewedBy ? ` · Reviewed by ${ref.reviewedBy}` : ''}
                  </div>
                </div>
                {canFinance && ref.status === 'Pending' && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => processRefundRequest(ref.id, 'Approved')}
                      className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                    >
                      Approve Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => processRefundRequest(ref.id, 'Rejected')}
                      className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-white rounded hover:bg-[#FEF2F2] cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {showReceipt && <ReceiptModal payment={txn} university={uni} onClose={() => setShowReceipt(false)} />}
    </div>
  );
};

/* ============================================================================
 * 7. HELPDESK GRIEVANCE & SLA CASE INNER DETAIL PAGE
 * ============================================================================ */
const GrievanceDetailPage: React.FC<{
  grievanceId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ grievanceId, onNavigateDetail }) => {
  const { state, updateGrievanceTicket, saveGrievanceDecisionReport, notify } = usePortal();
  const [reply, setReply] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    setReply('');
    setApiError(null);
  }, [grievanceId]);

  const ticket = state.grievances.find((g) => g.id === grievanceId);
  if (!ticket) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Grievance case <span className="font-mono font-semibold">{grievanceId}</span> not found.
      </div>
    );
  }

  const uni = state.universities.find((u) => u.id === ticket.universityId);
  const college = state.colleges.find((c) => c.id === ticket.collegeId);
  const urgentSla = ticket.slaHoursRemaining <= 12 && ticket.status !== 'Resolved' && ticket.status !== 'Closed';

  const handleSendReply = (nextStatus?: typeof ticket.status) => {
    const trimmed = reply.trim();
    if (!trimmed && !nextStatus) return;
    updateGrievanceTicket(
      ticket.id,
      { status: nextStatus ?? (ticket.status === 'Open' ? 'In Progress' : ticket.status) },
      trimmed || undefined
    );
    setReply('');
  };

  const handleRunTriage = async () => {
    setApiError(null);
    setEvaluating(true);
    try {
      const report = await runGrievanceTriageDecision({
        ticket: {
          ...ticket,
          universityName: uni?.name ?? 'State University',
          collegeName: college?.name ?? 'Participating College',
        },
      });
      saveGrievanceDecisionReport(ticket.id, report);
      notify(`Calibrated auto-routing & SLA triage completed for ${ticket.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  const handleApplyTriage = () => {
    if (!ticket.decisionReport) return;
    const { target_queue, sla_urgency_rubric, requires_immediate_escalation } = ticket.decisionReport.answers;
    const score = sla_urgency_rubric?.score ?? 1;
    const priority = score >= 2.3 ? 'Critical' : score >= 1.5 ? 'High' : score >= 0.8 ? 'Medium' : 'Low';
    const escalate = (requires_immediate_escalation?.noul ?? 0) >= 0.65;
    updateGrievanceTicket(
      ticket.id,
      {
        assignedQueue: target_queue?.choice ?? ticket.assignedQueue,
        priority,
        status: escalate ? 'Escalated' : 'In Progress',
      },
      `Applied calibrated routing to ${(target_queue?.choice ?? ticket.assignedQueue).replace(/_/g, ' ')} (Priority: ${priority}).`
    );
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#C2571A]">Helpdesk Grievance Case</span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={ticket.status} />
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-semibold text-[#0F294A]">{ticket.priority} Priority</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A]">
              {ticket.id} — {ticket.subject}
            </h1>
            <p className="text-xs text-[#475569]">
              Raised by <strong className="text-[#0F172A]">{ticket.studentName}</strong> ({ticket.studentId}) ·{' '}
              {college?.name} · {uni?.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateDetail({ type: 'student', studentId: ticket.studentId })}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] cursor-pointer"
          >
            <User className="w-3.5 h-3.5" />
            <span>Student Profile</span>
          </button>
        </div>

        <KeyDetailHighlights
          dateLabel="SLA Resolution Target"
          dateValue={`Created: ${formatDateDDMMYYYY(ticket.createdAt)}`}
          deadlineValue={`SLA Due ${formatDateDDMMYYYY(ticket.slaDeadline)} (${ticket.slaHoursRemaining}h remaining)`}
          meritLabel="Assigned Desk & Category"
          meritValue={`${ticket.assignedQueue.replace(/_/g, ' ')} · ${ticket.category}`}
        />

        {urgentSla && (
          <div className="flex items-center gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]">
            <Clock className="w-4 h-4 shrink-0" />
            <span>
              <strong>SLA Attention Needed:</strong> Only {ticket.slaHoursRemaining} hours remaining before SLA breach.
            </span>
          </div>
        )}

        <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#475569]">Student Complaint Description</div>
          <p className="text-xs text-[#0F172A] leading-relaxed">{ticket.description}</p>
        </div>
      </div>

      {/* Two-Column: Resolution Trail + Calibrated Triage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
            <LifeBuoy className="w-4 h-4 text-[#C2571A]" />
            <span>Resolution Trail ({ticket.comments.length} messages)</span>
          </h2>

          <div className="space-y-2.5">
            {ticket.comments.map((c) => (
              <div key={c.id} className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                  <span>
                    <strong className="text-[#0F294A]">{c.authorName}</strong> ({c.authorRole.replace(/_/g, ' ')})
                  </span>
                  <span className="font-mono">{formatDateTimeDDMMYYYY(c.createdAt)}</span>
                </div>
                <p className="text-[#0F172A] mt-1.5 leading-relaxed">{c.message}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0]">
            <textarea
              rows={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="Write an official resolution note or update for the student..."
              className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F172A]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!reply.trim()}
                onClick={() => handleSendReply()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#1E3A5F] disabled:opacity-45 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post Reply</span>
              </button>
              {ticket.status !== 'Escalated' && ticket.status !== 'Resolved' && (
                <button
                  type="button"
                  onClick={() => handleSendReply('Escalated')}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#B45309] rounded-md hover:bg-[#92400E] cursor-pointer"
                >
                  Escalate Ticket
                </button>
              )}
              {ticket.status !== 'Resolved' ? (
                <button
                  type="button"
                  onClick={() => handleSendReply('Resolved')}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                >
                  Mark Resolved
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSendReply('In Progress')}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  Reopen Ticket
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3.5 h-fit">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">Auto-Routing & SLA Triage</h2>
              <p className="text-[11px] text-[#64748B]">Classify target desk and escalation risk.</p>
            </div>
            <button
              type="button"
              disabled={evaluating}
              onClick={handleRunTriage}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-50 cursor-pointer"
            >
              {evaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{evaluating ? 'Scoring...' : 'Run SLA Check'}</span>
            </button>
          </div>

          {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}

          {ticket.decisionReport ? (
            <div className="space-y-2.5 pt-1">
              <DecisionChoiceBlock
                label="Recommended Target Queue"
                answer={ticket.decisionReport.answers.target_queue}
              />
              <DecisionRubricBlock
                label="SLA Urgency & Impact Rubric"
                answer={ticket.decisionReport.answers.sla_urgency_rubric}
                scaleMax={ticket.decisionReport.rubricScaleMax}
                invertTone
              />
              <DecisionNoulRow
                label="Immediate Supervisor Escalation"
                answer={ticket.decisionReport.answers.requires_immediate_escalation}
              />
              <div className="flex items-center justify-between gap-2 pt-2">
                <span className="text-[10px] font-mono text-[#64748B]">
                  {formatDateTimeDDMMYYYY(ticket.decisionReport.evaluatedAt)}
                </span>
                <button
                  type="button"
                  onClick={handleApplyTriage}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded hover:bg-[#9E4312] cursor-pointer"
                >
                  Apply Routing
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
              Run the calibrated SLA check to score urgency and apply automatic queue routing.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 9. MERIT LIST & SEAT ALLOCATION INNER DETAIL PAGE
 * ============================================================================ */
const MeritListDetailPage: React.FC<{
  meritListId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ meritListId, onNavigateDetail }) => {
  const { state, currentUser, publishMeritList } = usePortal();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [allocFilter, setAllocFilter] = useState<string>('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 12;

  const ml = state.meritLists.find((m) => m.id === meritListId);

  if (!ml) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Merit List <span className="font-mono font-semibold text-[#0F294A]">{meritListId}</span> not found.
      </div>
    );
  }

  const course = state.courses.find((c) => c.id === ml.courseId);
  const college = state.colleges.find((c) => c.id === ml.collegeId);
  const uni = state.universities.find((u) => u.id === ml.universityId);
  const canPublish = Boolean(currentUser && DOC_VERIFIER_ROLES.includes(currentUser.role));

  const selectedCount = ml.entries.filter((e) => e.allocationStatus === 'Selected').length;
  const confirmedCount = ml.entries.filter((e) => e.allocationStatus === 'Confirmed').length;
  const waitlistedCount = ml.entries.filter((e) => e.allocationStatus === 'Waitlisted').length;
  const vacantSeats = course ? Math.max(0, course.totalSeats - course.filledSeats) : 0;

  const categories = Array.from(new Set(ml.entries.map((e) => e.category))).sort();

  const filteredEntries = ml.entries.filter((entry) => {
    if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) return false;
    if (allocFilter !== 'ALL' && entry.allocationStatus !== allocFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.applicationId.toLowerCase().includes(q) ||
      entry.studentName.toLowerCase().includes(q) ||
      entry.studentId.toLowerCase().includes(q) ||
      String(entry.rank) === q
    );
  });

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredEntries.length / pageSize)));
  const pagedEntries = filteredEntries.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleExportCsv = () => {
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
    a.download = `${ml.id}_${ml.listType.toLowerCase()}_merit_list.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      {/* Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#C2571A] uppercase">
                {ml.listType} Merit List
              </span>
              <span className="text-[#CBD5E1]">·</span>
              <StatusText status={ml.status} />
              <span className="text-[#CBD5E1]">·</span>
              <span className="font-mono text-xs text-[#475569]">
                {ml.publishedAt ? `Published ${formatDateTimeDDMMYYYY(ml.publishedAt)}` : 'Draft — Not Yet Published'}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] mt-1">
              {course?.name ?? ml.courseId}
            </h1>
            <p className="text-xs text-[#475569] mt-0.5">
              List Ref: <span className="font-mono font-semibold text-[#0F294A]">{ml.id}</span> · Session{' '}
              <span className="font-mono">{ml.sessionId}</span> · {college?.name} · {uni?.name}
              {ml.approvedBy ? ` · Approved by ${ml.approvedBy}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            {course && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'course', courseId: course.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Course & Seats</span>
              </button>
            )}
            {college && (
              <button
                type="button"
                onClick={() => onNavigateDetail({ type: 'college', collegeId: college.id })}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Institute</span>
              </button>
            )}
            {canPublish && ml.status === 'Draft' && (
              <button
                type="button"
                onClick={() => publishMeritList(ml.id)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Approve & Publish List</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Total Ranked</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-1">{ml.entries.length}</div>
            <div className="text-[11px] text-[#475569] mt-0.5">
              {selectedCount} Selected · {confirmedCount} Confirmed
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Waitlisted</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#B45309] mt-1">{waitlistedCount}</div>
            <div className="text-[11px] text-[#475569] mt-0.5">Next round standby pool</div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Merit Cutoffs</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#0F294A] mt-1">
              {ml.cutoffGeneral.toFixed(1)}% / {ml.cutoffReserved.toFixed(1)}%
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">General / Reserved</div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">Course Seat Matrix</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#15803D] mt-1">
              {vacantSeats} <span className="text-xs font-normal text-[#64748B]">/ {course?.totalSeats ?? 0} open</span>
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">
              {course?.filledSeats ?? 0} filled · Due 18-12-2026
            </div>
          </div>
        </div>
      </div>

      {/* Ranked Candidates Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]">
          <div>
            <h2 className="text-sm font-bold text-[#0F294A]">Ranked Merit Allocation Roster</h2>
            <p className="text-xs text-[#64748B]">
              Click the icons on any row to inspect the application dossier or student profile.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search rank, app ID or name..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-md border border-[#CBD5E1] bg-white w-52 focus:outline-none focus:border-[#0F294A]"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by category"
              className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              value={allocFilter}
              onChange={(e) => {
                setAllocFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by allocation status"
              className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">All Allocations</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Selected">Selected</option>
              <option value="Waitlisted">Waitlisted</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                <th className="py-3 px-4 font-semibold">Rank</th>
                <th className="py-3 px-4 font-semibold">Application No.</th>
                <th className="py-3 px-4 font-semibold">Candidate</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold text-right">Qualifying %</th>
                <th className="py-3 px-4 font-semibold text-right">Merit Score</th>
                <th className="py-3 px-4 font-semibold">Allocation</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 px-4 text-center text-xs text-[#64748B]">
                    No ranked candidates match the current filters.
                  </td>
                </tr>
              ) : (
                pagedEntries.map((entry) => (
                  <tr key={entry.applicationId} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-[#0F294A] tabular-nums">#{entry.rank}</td>
                    <td className="py-3 px-4 font-mono text-[#0F294A] font-semibold">{entry.applicationId}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0F172A]">{entry.studentName}</div>
                      <div className="text-[11px] font-mono text-[#64748B]">{entry.studentId}</div>
                    </td>
                    <td className="py-3 px-4 text-[#334155]">{entry.category}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#334155]">
                      {entry.percentageMarks.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#0F294A]">
                      {entry.meritScore.toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={entry.allocationStatus} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'application', applicationId: entry.applicationId })}
                          title="View Application Scrutiny Detail"
                          aria-label={`View application ${entry.applicationId}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] hover:border-[#0F294A] cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateDetail({
                              type: 'student',
                              studentId: entry.studentId,
                              focusAppId: entry.applicationId,
                            })
                          }
                          title="View Student Profile & Photos"
                          aria-label={`View student ${entry.studentName}`}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                        >
                          <User className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <PaginationBar
          currentPage={safePage}
          totalItems={filteredEntries.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="candidates"
        />
      </div>
    </div>
  );
};

