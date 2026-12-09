import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  Printer,
  Plus,
  Trash2,
  CreditCard,
  AlertCircle,
  BookOpen,
  MessageSquarePlus,
  UserCheck,
  FileText,
  Building2,
  GraduationCap,
  Award,
  BadgeCheck,
  Wallet,
  Headphones,
  Calendar,
  Clock,
  ChevronRight,
  Eye,
  Edit3,
  Receipt,
  RotateCcw,
  Bell,
  AlertTriangle,
  UploadCloud,
  XCircle,
  RefreshCw,
  Shield,
  ArrowUpRight,
  Megaphone,
  Lock,
  Star,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { StatusText } from '../StatusText';
import { ModalDialog } from '../ModalDialog';
import { PaginationBar } from '../PaginationBar';
import { KeyDetailHighlights } from '../KeyDetailHighlights';
import { ApaarIdentityCard } from '../InstitutionCrestAndApaar';
import { StudentAvatar } from '../StudentAvatar';
import { evaluateStudentEligibility, resolveEligibilityRule } from '../../utils/eligibilityValidator';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat';
import { formatSessionShort } from '../../data/annualLifecycleSeed';
import { getSemestersForCourse, getSubjectsForCourseSemester } from '../../data/semesterSubjects';
import { getTierFromEscalationLevel } from '../../utils/grievanceSla';
import {
  AdaptiveCollectionBar,
  CollectionViewPref,
  resolveCollectionView,
} from './AdaptiveCollectionBar';
import {
  AdmitCardModal,
  ApplicationAcknowledgementModal,
  MarksheetModal,
  ReceiptModal,
  RegistrationSlipModal,
} from './PrintableSlips';
import {
  AdmissionApplication,
  ApplicationPreference,
  Course,
  ExamApplication,
  GrievanceTicket,
  PaymentTransaction,
  StudentRegistration,
  UploadedDocument,
} from '../../types/portal';

function ExamFormFields({
  registrations,
  courses,
  courseId,
  semester,
  attendance,
  onCourseId,
  onSemester,
  onAttendance,
  onSubmit,
}: {
  registrations: StudentRegistration[];
  courses: Course[];
  courseId: string;
  semester: string;
  attendance: string;
  onCourseId: (value: string) => void;
  onSemester: (value: string) => void;
  onAttendance: (value: string) => void;
  onSubmit: (registration: StudentRegistration, subjects: string[]) => void;
}) {
  const [subjectsVerified, setSubjectsVerified] = useState(false);
  const registration = registrations.find((item) => item.courseId === courseId) ?? registrations[0];
  const course = courses.find((item) => item.id === (courseId || registration?.courseId));
  const availableSemesters = useMemo(() => getSemestersForCourse(course), [course]);
  const mappedPapers = useMemo(
    () => (semester ? getSubjectsForCourseSemester(course, semester) : []),
    [course, semester]
  );
  const totalCredits = useMemo(
    () => mappedPapers.reduce((sum, p) => sum + p.credits, 0),
    [mappedPapers]
  );

  useEffect(() => {
    setSubjectsVerified(false);
  }, [courseId, semester]);

  return (
    <div className="w-full lg:max-w-2xl space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label className="block text-[11px] font-semibold text-[#475569]">
          Enrolled Course
          <select
            value={courseId || registration?.courseId || ''}
            onChange={(event) => {
              onCourseId(event.target.value);
              onSemester('');
            }}
            className="mt-1 w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-normal text-[#0F172A]"
          >
            {registrations.map((item) => {
              const name = courses.find((courseItem) => courseItem.id === item.courseId)?.name ?? item.courseId;
              return (
                <option key={item.id} value={item.courseId}>
                  {name}
                </option>
              );
            })}
          </select>
        </label>
        <label className="block text-[11px] font-semibold text-[#475569]">
          Examination Semester
          <select
            value={semester}
            onChange={(event) => onSemester(event.target.value)}
            className="mt-1 w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-normal text-[#0F172A]"
          >
            <option value="">Select semester</option>
            {availableSemesters.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      {!semester ? (
        <div className="rounded-md border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#64748B]">
          Select your enrolled course and semester to load mapped Theory &amp; Practical subjects before submitting your exam form.
        </div>
      ) : (
        <div className="rounded-md border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-3 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-[#0F294A]">
              Mapped Theory &amp; Practical Subjects — {semester} ({mappedPapers.length} papers)
            </span>
            <span className="font-mono text-[#475569] tabular-nums">Total Credits: {totalCredits}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] text-[#64748B]">
                  <th className="py-2 px-3">Code</th>
                  <th className="py-2 px-3">Subject Name</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3 text-right">Credits</th>
                  <th className="py-2 px-3">Exam Date &amp; Slot</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {mappedPapers.map((paper) => (
                  <tr key={paper.code}>
                    <td className="py-2 px-3 font-mono font-semibold text-[#0F294A] whitespace-nowrap">{paper.code}</td>
                    <td className="py-2 px-3 font-medium text-[#0F172A]">{paper.name}</td>
                    <td className="py-2 px-3 text-[#475569] whitespace-nowrap">{paper.examType}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{paper.credits}</td>
                    <td className="py-2 px-3 font-mono text-[11px] text-[#475569] whitespace-nowrap">
                      {paper.examDate} · {paper.slot}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <label className="flex items-start gap-2 px-3 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] text-xs text-[#334155] cursor-pointer">
            <input
              type="checkbox"
              checked={subjectsVerified}
              onChange={(e) => setSubjectsVerified(e.target.checked)}
              className="mt-0.5 rounded border-[#94A3B8]"
            />
            <span>
              I verify that the {mappedPapers.length} mapped {semester} subjects ({totalCredits} credits) match my university enrolment for Hall Ticket generation.
            </span>
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-2.5">
        <label className="text-[11px] font-semibold text-[#475569]">
          Attendance %
          <input
            type="number"
            min="40"
            max="100"
            value={attendance}
            onChange={(event) => onAttendance(event.target.value)}
            className="mt-1 w-24 min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-xs font-mono"
          />
        </label>
        <button
          type="button"
          disabled={!semester || mappedPapers.length === 0 || !subjectsVerified || !registration}
          onClick={() =>
            registration &&
            onSubmit(
              registration,
              mappedPapers.map((p) => `${p.code} ${p.name} (${p.examType})`)
            )
          }
          className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md disabled:opacity-40 cursor-pointer"
        >
          <CreditCard className="w-3.5 h-3.5" />
          Submit form &amp; pay fee
        </button>
      </div>
    </div>
  );
}

function StudentTicketActions({
  ticket,
  universities,
  colleges,
  onComment,
  onFeedback,
}: {
  ticket: GrievanceTicket;
  universities: { id: string; name: string }[];
  colleges: { id: string; name: string }[];
  onComment: (message: string) => void;
  onFeedback: (rating: number, comment: string, action: 'close' | 'reopen') => void;
}) {
  const [note, setNote] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const university = universities.find((item) => item.id === ticket.universityId);
  const college = colleges.find((item) => item.id === ticket.collegeId);
  const tier = getTierFromEscalationLevel(ticket.escalationLevel ?? 0);
  const ageDays = Math.max(0, Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 86400000));
  const steps = ['Submitted', 'Assigned', 'In Progress', 'Resolved', 'Closed'];
  const currentStepIdx =
    ticket.status === 'Closed'
      ? 4
      : ticket.status === 'Resolved'
        ? 3
        : ticket.status === 'In Progress' || ticket.status === 'Escalated' || ticket.status === 'Reopened'
          ? 2
          : ticket.status === 'Assigned'
            ? 1
            : 0;

  return (
    <div className="space-y-3 text-xs pt-2 border-t border-[#E2E8F0]">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[#475569]">
        <span>{university?.name ?? ticket.universityId} · {college?.name ?? ticket.collegeId}</span>
        <span className="font-mono text-[11px] font-semibold text-[#0F294A]">
          Tier: {tier} Authority
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#64748B] font-mono">
        <span>Ageing: {ageDays}d</span>
        <span>Expected Resolution: {ticket.slaDeadline ? formatDateDDMMYYYY(ticket.slaDeadline) : 'Within SLA'}</span>
        {ticket.assignedToName && <span>Nodal Officer: {ticket.assignedToName}</span>}
      </div>

      {/* Compact Timeline Stepper */}
      <div className="grid grid-cols-5 gap-1 pt-0.5">
        {steps.map((label, idx) => {
          const done = idx <= currentStepIdx;
          return (
            <div key={label} className="space-y-1">
              <div className={`h-1.5 rounded-full ${done ? 'bg-[#0F294A]' : 'bg-[#E2E8F0]'}`} />
              <div className={`text-[10px] truncate ${done ? 'font-semibold text-[#0F294A]' : 'text-[#94A3B8]'}`}>
                {label}
              </div>
            </div>
          );
        })}
      </div>

      {ticket.resolutionSummary && (
        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-2 text-xs text-[#166534]">
          <strong>Official Resolution:</strong> {ticket.resolutionSummary}
          {ticket.resolutionProofRef && (
            <span className="block font-mono text-[11px] text-[#15803D] mt-0.5">
              Order / Proof Ref: {ticket.resolutionProofRef}
            </span>
          )}
        </div>
      )}

      {ticket.status !== 'Closed' && (
        <div className="flex gap-2">
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Reply to assigned grievance officer..."
            className="flex-1 min-h-[38px] rounded-md border border-[#CBD5E1] px-2.5 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              if (!note.trim()) return;
              onComment(note.trim());
              setNote('');
            }}
            className="min-h-[38px] px-3.5 rounded-md bg-[#0F294A] text-white text-[11px] font-semibold cursor-pointer"
          >
            Reply
          </button>
        </div>
      )}

      {ticket.status === 'Resolved' && !ticket.studentFeedback && (
        <div className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-3 space-y-2.5">
          <div className="font-semibold text-[#0F294A]">Rate Resolution &amp; Confirm Closure</div>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setRating(value)}
                aria-label={`Rate ${value} stars`}
                className="p-1 cursor-pointer"
              >
                <Star
                  className={`w-5 h-5 ${
                    value <= rating ? 'fill-[#D97706] text-[#D97706]' : 'text-[#CBD5E1]'
                  }`}
                />
              </button>
            ))}
            <span className="font-mono text-xs font-semibold text-[#0F294A] ml-1">{rating} / 5</span>
          </div>
          <textarea
            rows={2}
            value={feedback}
            onChange={(event) => setFeedback(event.target.value)}
            placeholder="Share your feedback or explain why this ticket should be reopened..."
            className="w-full rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onFeedback(rating, feedback.trim() || 'Issue resolved satisfactorily.', 'close')}
              className="min-h-[36px] px-3.5 rounded-md bg-[#15803D] text-white text-[11px] font-semibold hover:bg-[#166534] cursor-pointer"
            >
              Confirm &amp; Close Ticket
            </button>
            <button
              type="button"
              onClick={() => onFeedback(rating, feedback.trim() || 'Issue persists; requesting further review.', 'reopen')}
              className="min-h-[36px] px-3.5 rounded-md border border-[#B91C1C] text-[#B91C1C] bg-white text-[11px] font-semibold hover:bg-[#FEF2F2] cursor-pointer"
            >
              Not Satisfied — Reopen
            </button>
          </div>
        </div>
      )}

      {ticket.studentFeedback && (
        <p className="text-[#15803D] font-medium">
          Student Satisfaction Recorded: {ticket.studentFeedback.rating}/5 ★ — {ticket.studentFeedback.comment}
        </p>
      )}
    </div>
  );
}

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const MAX_BYTES = 2 * 1024 * 1024;
const CARD_THRESHOLD = 4;

interface StudentSectionProps {
  activeSection: string;
  onNavigate: (section: string) => void;
}

export const StudentPortalViews: React.FC<StudentSectionProps> = ({ activeSection, onNavigate }) => {
  const {
    state,
    currentUser,
    selectedSessionId,
    syncStudentApaarDigiLocker,
    updateStudentProfile,
    resetAccountPassword,
    submitApplication,
    applyCorrectionToApplication,
    reuploadRejectedDocument,
    confirmStudentAdmission,
    submitExamForm,
    submitRevaluationRequest,
    createRefundRequest,
    createGrievanceTicket,
    updateGrievanceTicket,
    submitGrievanceFeedback,
    payPromotionFee,
    getVisibleNotifications,
    notify,
  } = usePortal();

  const studentProfile = useMemo(
    () => state.students.find((s) => s.id === currentUser?.studentId) ?? state.students[0],
    [state.students, currentUser]
  );

  const allMyApplications = useMemo(
    () => state.applications.filter((a) => a.studentId === studentProfile.id),
    [state.applications, studentProfile.id]
  );

  const myApplications = useMemo(
    () =>
      selectedSessionId === 'ALL'
        ? allMyApplications
        : allMyApplications.filter((a) => a.sessionId === selectedSessionId),
    [allMyApplications, selectedSessionId]
  );

  const myRegistrations = useMemo(
    () =>
      state.registrations.filter(
        (r) =>
          r.studentId === studentProfile.id &&
          (selectedSessionId === 'ALL' || r.sessionId === selectedSessionId)
      ),
    [state.registrations, studentProfile.id, selectedSessionId]
  );

  const myPayments = useMemo(
    () =>
      state.payments.filter(
        (p) =>
          p.studentId === studentProfile.id &&
          (selectedSessionId === 'ALL' || (p.sessionId ?? 'SES-2026-27') === selectedSessionId)
      ),
    [state.payments, studentProfile.id, selectedSessionId]
  );

  const myExamApps = useMemo(
    () =>
      state.examApplications.filter(
        (e) =>
          e.studentId === studentProfile.id &&
          (selectedSessionId === 'ALL' || (e.sessionId ?? 'SES-2026-27') === selectedSessionId)
      ),
    [state.examApplications, studentProfile.id, selectedSessionId]
  );

  const myProgressions = useMemo(
    () => state.progressions.filter((p) => p.studentId === studentProfile.id),
    [state.progressions, studentProfile.id]
  );

  const studentYearNotices = useMemo(
    () =>
      state.notices.filter((n) => {
        const audienceMatch = !n.targetAudience || n.targetAudience === 'All' || n.targetAudience === 'Students' || n.targetAudience === 'Exam Cell';
        const sessionMatch = selectedSessionId === 'ALL' || (n.sessionId ?? 'SES-2026-27') === selectedSessionId;
        return audienceMatch && sessionMatch;
      }),
    [state.notices, selectedSessionId]
  );

  const myGrievances = useMemo(
    () => state.grievances.filter((g) => g.studentId === studentProfile.id),
    [state.grievances, studentProfile.id]
  );

  // Printable & Detail Modals
  const [printReg, setPrintReg] = useState<StudentRegistration | null>(null);
  const [printAdmit, setPrintAdmit] = useState<ExamApplication | null>(null);
  const [printMarksheet, setPrintMarksheet] = useState<ExamApplication | null>(null);
  const [printReceipt, setPrintReceipt] = useState<PaymentTransaction | null>(null);
  const [printAck, setPrintAck] = useState<AdmissionApplication | null>(null);
  const [inspectApp, setInspectApp] = useState<AdmissionApplication | null>(null);

  useEffect(() => {
    setAppPage(1);
    setExamPage(1);
    setPayPage(1);
    setInspectApp(null);
  }, [selectedSessionId]);

  // Rejected Document Re-upload Modal State
  const [reuploadTarget, setReuploadTarget] = useState<{ appId: string; doc: UploadedDocument } | null>(null);
  const [reuploadFile, setReuploadFile] = useState<{
    fileName: string;
    mimeType: string;
    sizeKb: number;
    previewBase64?: string;
  } | null>(null);
  const [reuploadNote, setReuploadNote] = useState('');
  const [reuploadError, setReuploadError] = useState('');

  // Adaptive View, Filter & Pagination State — Applications
  const [appViewPref, setAppViewPref] = useState<CollectionViewPref>('auto');
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('ALL');
  const [appPage, setAppPage] = useState(1);

  // Adaptive View, Filter & Pagination State — Merit Lists
  const [meritViewPref, setMeritViewPref] = useState<CollectionViewPref>('auto');
  const [meritSearch, setMeritSearch] = useState('');
  const [meritAllocationFilter, setMeritAllocationFilter] = useState('ALL');
  const [meritCategoryFilter, setMeritCategoryFilter] = useState('ALL');
  const [meritPage, setMeritPage] = useState(1);

  // Adaptive View, Filter & Pagination State — Examinations
  const [examViewPref, setExamViewPref] = useState<CollectionViewPref>('auto');
  const [examSearch, setExamSearch] = useState('');
  const [examStatusFilter, setExamStatusFilter] = useState('ALL');
  const [examPage, setExamPage] = useState(1);

  // Adaptive View, Filter & Pagination State — Payments
  const [payViewPref, setPayViewPref] = useState<CollectionViewPref>('auto');
  const [paySearch, setPaySearch] = useState('');
  const [payStatusFilter, setPayStatusFilter] = useState('ALL');
  const [payPage, setPayPage] = useState(1);

  // Adaptive View, Filter & Pagination State — Grievances
  const [grievViewPref, setGrievViewPref] = useState<CollectionViewPref>('auto');
  const [grievSearch, setGrievSearch] = useState('');
  const [grievStatusFilter, setGrievStatusFilter] = useState('ALL');
  const [grievCategoryFilter, setGrievCategoryFilter] = useState('ALL');
  const [grievPage, setGrievPage] = useState(1);

  // Application Wizard State
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [appQualExam, setAppQualExam] = useState(studentProfile.qualifyingExam);
  const [appStream, setAppStream] = useState(studentProfile.stream);
  const [appMarks, setAppMarks] = useState(String(studentProfile.percentageMarks));
  const [appBoard, setAppBoard] = useState(studentProfile.boardOrUniversity);
  const [appSubjectsText, setAppSubjectsText] = useState(studentProfile.subjectsStudied.join(', '));
  const [preferences, setPreferences] = useState<ApplicationPreference[]>([
    {
      rank: 1,
      universityId: 'UNI-001',
      collegeId: 'COL-001',
      courseId: 'CRS-001',
      subjectCombination: 'Computer Science (Major) + Mathematics (Minor) + Physics (MDC)',
    },
  ]);
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDocument[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [wizardError, setWizardError] = useState('');
  const [eligibilityChecked, setEligibilityChecked] = useState(false);
  const [correctionAppId, setCorrectionAppId] = useState<string | null>(null);
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionMarks, setCorrectionMarks] = useState('');

  // Exam & Revaluation State
  const [examCourseId, setExamCourseId] = useState('');
  const [examSemester, setExamSemester] = useState('');
  const [examAttendance, setExamAttendance] = useState('84');
  const [revalExamId, setRevalExamId] = useState<string | null>(null);
  const [revalSubject, setRevalSubject] = useState('');
  const [revalReason, setRevalReason] = useState('');

  // Refund & Grievance State
  const [refundTxnId, setRefundTxnId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [grievanceForm, setGrievanceForm] = useState({
    universityId: 'UNI-001',
    collegeId: 'COL-001',
    category: 'Admission' as GrievanceTicket['category'],
    subject: '',
    description: '',
  });

  // Full Personal, Address & Academic Profile State (SRS 4.1)
  const [profileFather, setProfileFather] = useState(studentProfile.fatherName);
  const [profileDob, setProfileDob] = useState(studentProfile.dob);
  const [profileGender, setProfileGender] = useState(studentProfile.gender);
  const [profileCategory, setProfileCategory] = useState(studentProfile.category);
  const [profileMobile, setProfileMobile] = useState(studentProfile.mobile);
  const [profileAddress, setProfileAddress] = useState(studentProfile.address);
  const [profileDistrict, setProfileDistrict] = useState(studentProfile.district);
  const [profileQualExam, setProfileQualExam] = useState(studentProfile.qualifyingExam);
  const [profileBoard, setProfileBoard] = useState(studentProfile.boardOrUniversity);
  const [profilePassingYear, setProfilePassingYear] = useState(String(studentProfile.passingYear));
  const [profileStream, setProfileStream] = useState(studentProfile.stream);
  const [profileMarks, setProfileMarks] = useState(String(studentProfile.percentageMarks));
  const [profileSubjectsText, setProfileSubjectsText] = useState(studentProfile.subjectsStudied.join(', '));

  // Password Reset & Account Recovery State inside Profile
  const [recoveryChannel, setRecoveryChannel] = useState<'Mobile' | 'Email' | 'Mobile & Email'>('Mobile & Email');
  const [recoveryOtpSent, setRecoveryOtpSent] = useState(false);
  const [recoveryOtpCode, setRecoveryOtpCode] = useState('619402');
  const [recoveryNewPass, setRecoveryNewPass] = useState('');

  useEffect(() => {
    setProfileFather(studentProfile.fatherName);
    setProfileDob(studentProfile.dob);
    setProfileGender(studentProfile.gender);
    setProfileCategory(studentProfile.category);
    setProfileMobile(studentProfile.mobile);
    setProfileAddress(studentProfile.address);
    setProfileDistrict(studentProfile.district);
    setProfileQualExam(studentProfile.qualifyingExam);
    setProfileBoard(studentProfile.boardOrUniversity);
    setProfilePassingYear(String(studentProfile.passingYear));
    setProfileStream(studentProfile.stream);
    setProfileMarks(String(studentProfile.percentageMarks));
    setProfileSubjectsText(studentProfile.subjectsStudied.join(', '));
    setAppQualExam(studentProfile.qualifyingExam);
    setAppStream(studentProfile.stream);
    setAppMarks(String(studentProfile.percentageMarks));
    setAppBoard(studentProfile.boardOrUniversity);
    setAppSubjectsText(studentProfile.subjectsStudied.join(', '));
  }, [
    studentProfile.id,
    studentProfile.fatherName,
    studentProfile.dob,
    studentProfile.gender,
    studentProfile.category,
    studentProfile.mobile,
    studentProfile.address,
    studentProfile.district,
    studentProfile.qualifyingExam,
    studentProfile.boardOrUniversity,
    studentProfile.passingYear,
    studentProfile.stream,
    studentProfile.percentageMarks,
    studentProfile.subjectsStudied,
  ]);

  const myAuthAuditEvents = useMemo(
    () =>
      state.auditLogs
        .filter(
          (log) =>
            log.actorId === studentProfile.userId ||
            log.entityId === studentProfile.id ||
            log.entityId === studentProfile.userId
        )
        .slice(0, 12),
    [state.auditLogs, studentProfile.userId, studentProfile.id]
  );

  const activeSession = useMemo(
    () => state.sessions.find((s) => s.active) ?? state.sessions[0],
    [state.sessions]
  );

  // Filtered & Paginated Collections
  const filteredApplications = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    return myApplications.filter((app) => {
      if (appStatusFilter !== 'ALL' && app.status !== appStatusFilter) return false;
      if (!q) return true;
      const crs = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
      const col = state.colleges.find((c) => c.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId));
      return (
        app.id.toLowerCase().includes(q) ||
        (crs?.name.toLowerCase().includes(q) ?? false) ||
        (col?.name.toLowerCase().includes(q) ?? false) ||
        app.stream.toLowerCase().includes(q)
      );
    });
  }, [myApplications, appSearch, appStatusFilter, state.courses, state.colleges]);

  const resolvedAppView = resolveCollectionView(appViewPref, filteredApplications.length, CARD_THRESHOLD);
  const appPageSize = resolvedAppView === 'cards' ? 4 : 6;
  const safeAppPage = Math.min(appPage, Math.max(1, Math.ceil(filteredApplications.length / appPageSize)));
  const pagedApplications = useMemo(
    () => filteredApplications.slice((safeAppPage - 1) * appPageSize, safeAppPage * appPageSize),
    [filteredApplications, safeAppPage, appPageSize]
  );

  const publishedMeritEntries = useMemo(() => {
    return state.meritLists
      .filter((m) => m.status === 'Published')
      .flatMap((ml) => {
        const crs = state.courses.find((c) => c.id === ml.courseId);
        const col = state.colleges.find((c) => c.id === ml.collegeId);
        return ml.entries.map((ent) => ({
          ...ent,
          meritListId: ml.id,
          listType: ml.listType,
          cutoffGeneral: ml.cutoffGeneral,
          cutoffReserved: ml.cutoffReserved,
          courseName: crs?.name ?? ml.courseId,
          collegeName: col?.name ?? ml.collegeId,
          isMe: ent.studentId === studentProfile.id,
        }));
      });
  }, [state.meritLists, state.courses, state.colleges, studentProfile.id]);

  const filteredMeritEntries = useMemo(() => {
    const q = meritSearch.trim().toLowerCase();
    return publishedMeritEntries.filter((item) => {
      if (meritAllocationFilter !== 'ALL' && item.allocationStatus !== meritAllocationFilter) return false;
      if (meritCategoryFilter !== 'ALL' && item.category !== meritCategoryFilter) return false;
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.applicationId.toLowerCase().includes(q) ||
        item.courseName.toLowerCase().includes(q) ||
        item.collegeName.toLowerCase().includes(q) ||
        item.meritListId.toLowerCase().includes(q)
      );
    });
  }, [publishedMeritEntries, meritSearch, meritAllocationFilter, meritCategoryFilter]);

  const resolvedMeritView = resolveCollectionView(meritViewPref, filteredMeritEntries.length, CARD_THRESHOLD);
  const meritPageSize = resolvedMeritView === 'cards' ? 4 : 6;
  const safeMeritPage = Math.min(meritPage, Math.max(1, Math.ceil(filteredMeritEntries.length / meritPageSize)));
  const pagedMeritEntries = useMemo(
    () => filteredMeritEntries.slice((safeMeritPage - 1) * meritPageSize, safeMeritPage * meritPageSize),
    [filteredMeritEntries, safeMeritPage, meritPageSize]
  );

  const filteredExams = useMemo(() => {
    const q = examSearch.trim().toLowerCase();
    return myExamApps.filter((ex) => {
      if (examStatusFilter !== 'ALL' && ex.status !== examStatusFilter) return false;
      if (!q) return true;
      const crs = state.courses.find((c) => c.id === ex.courseId);
      return (
        ex.id.toLowerCase().includes(q) ||
        ex.semester.toLowerCase().includes(q) ||
        ex.examSession.toLowerCase().includes(q) ||
        (crs?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [myExamApps, examSearch, examStatusFilter, state.courses]);

  const resolvedExamView = resolveCollectionView(examViewPref, filteredExams.length, CARD_THRESHOLD);
  const examPageSize = resolvedExamView === 'cards' ? 4 : 6;
  const safeExamPage = Math.min(examPage, Math.max(1, Math.ceil(filteredExams.length / examPageSize)));
  const pagedExams = useMemo(
    () => filteredExams.slice((safeExamPage - 1) * examPageSize, safeExamPage * examPageSize),
    [filteredExams, safeExamPage, examPageSize]
  );

  const filteredPayments = useMemo(() => {
    const q = paySearch.trim().toLowerCase();
    return myPayments.filter((pay) => {
      if (payStatusFilter !== 'ALL' && pay.status !== payStatusFilter) return false;
      if (!q) return true;
      return (
        pay.id.toLowerCase().includes(q) ||
        pay.purpose.toLowerCase().includes(q) ||
        pay.gatewayRef.toLowerCase().includes(q) ||
        pay.method.toLowerCase().includes(q)
      );
    });
  }, [myPayments, paySearch, payStatusFilter]);

  const resolvedPayView = resolveCollectionView(payViewPref, filteredPayments.length, CARD_THRESHOLD);
  const payPageSize = resolvedPayView === 'cards' ? 4 : 6;
  const safePayPage = Math.min(payPage, Math.max(1, Math.ceil(filteredPayments.length / payPageSize)));
  const pagedPayments = useMemo(
    () => filteredPayments.slice((safePayPage - 1) * payPageSize, safePayPage * payPageSize),
    [filteredPayments, safePayPage, payPageSize]
  );

  const filteredGrievances = useMemo(() => {
    const q = grievSearch.trim().toLowerCase();
    return myGrievances.filter((g) => {
      if (grievStatusFilter !== 'ALL' && g.status !== grievStatusFilter) return false;
      if (grievCategoryFilter !== 'ALL' && g.category !== grievCategoryFilter) return false;
      if (!q) return true;
      return (
        g.id.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [myGrievances, grievSearch, grievStatusFilter, grievCategoryFilter]);

  const resolvedGrievView = resolveCollectionView(grievViewPref, filteredGrievances.length, CARD_THRESHOLD);
  const grievPageSize = resolvedGrievView === 'cards' ? 4 : 6;
  const safeGrievPage = Math.min(grievPage, Math.max(1, Math.ceil(filteredGrievances.length / grievPageSize)));
  const pagedGrievances = useMemo(
    () => filteredGrievances.slice((safeGrievPage - 1) * grievPageSize, safeGrievPage * grievPageSize),
    [filteredGrievances, safeGrievPage, grievPageSize]
  );

  const handleFileUpload = (docType: UploadedDocument['docType'], file: File | null) => {
    setUploadError('');
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type)) {
      setUploadError(
        `Rejected "${file.name}": unsupported file type (${file.type || 'unknown'}). Only PDF, JPG, and PNG are allowed (SRS TC-013).`
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setUploadError(`Rejected "${file.name}": exceeds 2 MB maximum size limit.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      const doc: UploadedDocument = {
        id: `DOC-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        docType,
        fileName: file.name,
        mimeType: file.type,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        uploadedAt: new Date().toISOString().slice(0, 10),
        verified: 'Pending',
        previewBase64: base64.length < 400_000 ? base64 : undefined,
      };
      setUploadedDocs((prev) => [...prev.filter((d) => d.docType !== docType), doc]);
      notify(`Validated and attached ${docType} (${file.name}).`, 'info');
    };
    reader.readAsDataURL(file);
  };

  const loadSampleMandatoryDocs = () => {
    const today = new Date().toISOString().slice(0, 10);
    setUploadedDocs([
      { id: `DOC-S1-${Date.now()}`, docType: 'Photograph', fileName: 'student_passport_photo.jpg', mimeType: 'image/jpeg', sizeKb: 124, uploadedAt: today, verified: 'Pending' },
      { id: `DOC-S2-${Date.now()}`, docType: 'Signature', fileName: 'student_signature.png', mimeType: 'image/png', sizeKb: 38, uploadedAt: today, verified: 'Pending' },
      { id: `DOC-S3-${Date.now()}`, docType: '10th Marksheet', fileName: 'class10_marksheet_digilocker.pdf', mimeType: 'application/pdf', sizeKb: 512, uploadedAt: today, verified: 'Pending' },
      { id: `DOC-S4-${Date.now()}`, docType: '12th Marksheet', fileName: 'class12_marksheet_digilocker.pdf', mimeType: 'application/pdf', sizeKb: 584, uploadedAt: today, verified: 'Pending' },
    ]);
    setUploadError('');
    notify('Loaded 4 verified-format mandatory documents from DigiLocker sample bundle.', 'info');
  };

  const firstCourse = state.courses.find((c) => c.id === preferences[0]?.courseId) ?? state.courses[0];
  const calculatedFee = (firstCourse?.applicationFee ?? 500) + Math.max(0, preferences.length - 1) * 150;

  const mandatoryDocTypes: UploadedDocument['docType'][] = [
    'Photograph',
    'Signature',
    '10th Marksheet',
    '12th Marksheet',
  ];

  const parsedAppSubjects = useMemo(
    () =>
      appSubjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    [appSubjectsText]
  );

  const preferenceEvaluations = useMemo(() => {
    const marksNum = Number(appMarks) || 0;
    return preferences.map((pref) => {
      const course = state.courses.find((c) => c.id === pref.courseId);
      const rule = resolveEligibilityRule(
        state.eligibilityRules,
        pref.courseId,
        pref.universityId,
        activeSession?.id ?? 'SES-2026-27'
      );
      const evalRes = evaluateStudentEligibility(
        {
          percentageMarks: marksNum,
          category: studentProfile.category,
          stream: appStream,
          qualifyingExam: appQualExam,
          subjectsStudied: parsedAppSubjects,
        },
        rule,
        course
      );
      return { pref, course, rule, evalRes };
    });
  }, [
    preferences,
    appMarks,
    appStream,
    appQualExam,
    parsedAppSubjects,
    studentProfile.category,
    state.courses,
    state.eligibilityRules,
    activeSession,
  ]);

  useEffect(() => {
    setEligibilityChecked(false);
  }, [appMarks, appStream, appQualExam, appSubjectsText, preferences]);

  const eligibilityPassed = eligibilityChecked && preferenceEvaluations.length > 0 && preferenceEvaluations.every((item) => item.evalRes.eligible);

  const handleSubmitNewApplication = () => {
    setWizardError('');
    const marksNum = Number(appMarks);
    if (!appBoard.trim() || Number.isNaN(marksNum) || marksNum <= 0 || marksNum > 100) {
      setWizardError('Valid qualifying board and percentage marks are mandatory before submission (SRS TC-003).');
      return;
    }
    if (preferences.length === 0) {
      setWizardError('Select at least one University / College / Course preference.');
      return;
    }
    const failingPref = preferenceEvaluations.find((p) => !p.evalRes.eligible);
    if (failingPref) {
      const firstFail = failingPref.evalRes.checks.find((c) => !c.passed);
      setWizardError(
        `Eligibility rule validation failed for Preference #${failingPref.pref.rank} (${failingPref.course?.name ?? failingPref.pref.courseId}): ${firstFail?.detail ?? failingPref.evalRes.summary} (SRS 4.3 / TC-004).`
      );
      return;
    }
    const missingDocs = mandatoryDocTypes.filter((dt) => !uploadedDocs.some((d) => d.docType === dt));
    if (missingDocs.length > 0) {
      setWizardError(`Submission blocked: missing mandatory documents — ${missingDocs.join(', ')} (SRS TC-003).`);
      return;
    }

    submitApplication({
      studentId: studentProfile.id,
      studentName: studentProfile.fullName,
      sessionId: activeSession?.id ?? 'SES-2026-27',
      category: studentProfile.category,
      qualifyingExam: appQualExam,
      boardOrUniversity: appBoard.trim(),
      stream: appStream,
      percentageMarks: marksNum,
      subjectsStudied: parsedAppSubjects.length > 0 ? parsedAppSubjects : studentProfile.subjectsStudied,
      preferences,
      documents: uploadedDocs,
      status: 'submitted',
      paymentStatus: 'Verified',
      applicationFee: calculatedFee,
    });
    setWizardStep(1);
    setUploadedDocs([]);
    onNavigate('dashboard');
  };

  const journeySteps = [
    { label: 'Account', detail: 'OTP registration', done: true },
    { label: 'Profile', detail: 'Personal and academic', done: Boolean(studentProfile.abcId) },
    { label: 'Application', detail: 'Preferences and fee', done: myApplications.length > 0 },
    {
      label: 'Scrutiny',
      detail: 'Eligibility and merit',
      done: myApplications.some((a) => ['eligible', 'merit_selected', 'admission_confirmed', 'registered'].includes(a.status)),
    },
    {
      label: 'Admission',
      detail: 'Seat confirmation',
      done: myApplications.some((a) => ['admission_confirmed', 'registered'].includes(a.status)),
    },
    { label: 'Registration', detail: 'University number', done: myRegistrations.length > 0 },
    { label: 'Examination', detail: 'Form and result', done: myExamApps.length > 0 },
  ];
  const completedMilestones = journeySteps.filter((s) => s.done).length;
  const currentJourneyIndex = journeySteps.findIndex((step) => !step.done);
  const pendingPaymentsTotal = myPayments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, payment) => sum + payment.amount, 0);
  const failedPaymentCount = myPayments.filter((p) => p.status === 'Failed').length;
  const refundedPaymentCount = myPayments.filter((p) => p.status === 'Refunded').length;
  const verifiedPaymentsTotal = myPayments
    .filter((p) => p.status === 'Verified')
    .reduce((s, p) => s + p.amount, 0);
  const openGrievanceCount = myGrievances.filter(
    (g) => g.status !== 'Closed' && g.status !== 'Resolved'
  ).length;

  const rejectedDocsQueue = useMemo(() => {
    return myApplications.flatMap((app) => {
      const crs = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
      return app.documents
        .filter((d) => d.verified === 'Rejected')
        .map((doc) => ({ app, doc, courseName: crs?.name ?? 'Admission Application' }));
    });
  }, [myApplications, state.courses]);

  const studentNotifications = getVisibleNotifications();
  const studentUid = currentUser?.id ?? '';
  const unreadNotifCount = useMemo(
    () => studentNotifications.filter((n) => !n.readByUserIds.includes(studentUid)).length,
    [studentNotifications, studentUid]
  );
  const nextImportantDateNotif = useMemo(() => {
    const withDue = studentNotifications
      .filter((n) => Boolean(n.dueDate))
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
    return withDue[0] ?? null;
  }, [studentNotifications]);
  const latestExamNotif = useMemo(
    () => studentNotifications.find((n) => n.category === 'Examination') ?? null,
    [studentNotifications]
  );
  const latestAdminNotif = useMemo(
    () =>
      studentNotifications.find((n) =>
        ['Document Verification', 'Admin Notice', 'Admission', 'Merit & Seat'].includes(n.category)
      ) ?? null,
    [studentNotifications]
  );
  const latestAdmitCard = useMemo(
    () => myExamApps.find((e) => Boolean(e.admitCardNumber)) ?? null,
    [myExamApps]
  );

  const liveInspectApp = useMemo(
    () => (inspectApp ? state.applications.find((a) => a.id === inspectApp.id) ?? inspectApp : null),
    [inspectApp, state.applications]
  );

  const openReuploadModal = (appId: string, doc: UploadedDocument) => {
    setReuploadTarget({ appId, doc });
    setReuploadFile(null);
    setReuploadNote('');
    setReuploadError('');
  };

  const handleReuploadFilePick = (file: File | null) => {
    setReuploadError('');
    if (!file) return;
    if (!ALLOWED_MIME.has(file.type)) {
      setReuploadError(
        `Rejected "${file.name}": unsupported format (${file.type || 'unknown'}). Upload PDF, JPG, or PNG only (SRS TC-013).`
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setReuploadError(`Rejected "${file.name}": exceeds 2 MB maximum size limit.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
      setReuploadFile({
        fileName: file.name,
        mimeType: file.type,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        previewBase64: base64.length < 400_000 ? base64 : undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const attachSampleReplacementDoc = () => {
    if (!reuploadTarget) return;
    const slug = reuploadTarget.doc.docType.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    setReuploadError('');
    setReuploadFile({
      fileName: `${studentProfile.fullName.split(' ')[0].toLowerCase()}_${slug}_digilocker_clear.pdf`,
      mimeType: 'application/pdf',
      sizeKb: 492,
    });
  };

  const handleSubmitReupload = () => {
    if (!reuploadTarget) return;
    if (!reuploadFile) {
      setReuploadError('Please upload a replacement PDF/JPG/PNG file or fetch a verified DigiLocker copy.');
      return;
    }
    reuploadRejectedDocument(reuploadTarget.appId, reuploadTarget.doc.id, reuploadFile, reuploadNote);
    setReuploadTarget(null);
    setReuploadFile(null);
    setReuploadNote('');
    setReuploadError('');
  };

  return (
    <div className="space-y-6">
      {/* SECTION: DASHBOARD */}
      {activeSection === 'dashboard' && (
        <>
          {/* Modern Institutional Student Hero Summary */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0]">
              <div className="flex items-start gap-3.5 min-w-0">
                <StudentAvatar
                  student={studentProfile}
                  applications={allMyApplications}
                  size="xl"
                  shape="rounded"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] truncate">
                      Welcome, {studentProfile.fullName}
                    </h2>
                    <span className="text-[11px] font-mono font-semibold text-[#0F766E]">
                      · {studentProfile.currentYearOrSemester ?? 'Semester I'} ({studentProfile.cohortType ?? 'Fresh Intake'})
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-0.5 font-mono tabular-nums break-words">
                    APAAR ID: <strong className="text-[#0F294A]">{studentProfile.apaarId ?? 'Pending'}</strong> · ABC {studentProfile.abcId} ({studentProfile.abcCreditsEarned ?? 0} Credits) · DigiLocker {studentProfile.digiLockerLinked ? 'Linked' : 'Pending'} · {studentProfile.category}
                  </p>
                  <p className="text-[11px] font-mono text-[#64748B] mt-0.5">
                    Viewing Academic Year: <strong className="text-[#0F294A]">{formatSessionShort(selectedSessionId)}</strong>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('application')}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Admission Application</span>
                </button>
                {myRegistrations[0] && (
                  <button
                    type="button"
                    onClick={() => setPrintReg(myRegistrations[0])}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Registration Slip</span>
                  </button>
                )}
                {latestAdmitCard && (
                  <button
                    type="button"
                    onClick={() => setPrintAdmit(latestAdmitCard)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#C2571A]" />
                    <span>Admit Card</span>
                  </button>
                )}
                {myExamApps.find((e) => e.publishedScore) && (
                  <button
                    type="button"
                    onClick={() => setPrintMarksheet(myExamApps.find((e) => e.publishedScore) ?? null)}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0F766E] border border-[#99F6E4] bg-[#F0FDFA] rounded-md hover:bg-[#CCFBF1] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Marksheet</span>
                  </button>
                )}
              </div>
            </div>

            {/* 7-Milestone Lifecycle Progress */}
            <div className="p-5 sm:p-6 bg-[#F7F8FB] space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#0F294A]">Admission service progress</div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Account, application, scrutiny, merit, confirmation, registration, and examination.
                  </p>
                </div>
                <span className="font-mono tabular-nums text-xs text-[#64748B]">
                  {completedMilestones} of {journeySteps.length} complete
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className="h-full bg-[#0F294A] transition-all duration-300"
                  style={{ width: `${Math.round((completedMilestones / journeySteps.length) * 100)}%` }}
                />
              </div>
              <ol className="flex lg:grid lg:grid-cols-7 gap-2 overflow-x-auto pb-1 lg:pb-0">
                {journeySteps.map((st, idx) => {
                  const isCurrent = idx === currentJourneyIndex;
                  return (
                    <li
                      key={st.label}
                      className={`min-w-[148px] lg:min-w-0 px-3 py-3 rounded-lg border shrink-0 ${
                        st.done
                          ? 'border-[#BBF7D0] bg-white'
                          : isCurrent
                            ? 'border-[#0F294A] bg-white'
                            : 'border-[#E2E8F0] bg-white/80'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                            st.done
                              ? 'bg-[#15803D] text-white'
                              : isCurrent
                                ? 'bg-[#C2571A] text-white'
                                : 'bg-[#EEF4FA] text-[#64748B]'
                          }`}
                        >
                          {st.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <span className={`text-xs font-semibold truncate ${st.done || isCurrent ? 'text-[#0F294A]' : 'text-[#64748B]'}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#64748B] leading-snug">{st.detail}</p>
                      <p className={`mt-1 text-[11px] font-semibold ${st.done ? 'text-[#15803D]' : isCurrent ? 'text-[#C2571A]' : 'text-[#94A3B8]'}`}>
                        {st.done ? 'Completed' : isCurrent ? 'Current step' : 'Upcoming'}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>

          {/* Action Required: Rejected Documents Banner */}
          {rejectedDocsQueue.length > 0 && (
            <div className="rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#FECACA] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#991B1B]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    Action Required: {rejectedDocsQueue.length} Supporting Document
                    {rejectedDocsQueue.length === 1 ? '' : 's'} Rejected — Re-upload Needed
                  </span>
                </div>
                <span className="text-[11px] font-mono font-semibold text-[#B91C1C]">
                  Upload clear PDF/JPG/PNG (≤ 2 MB) to resume scrutiny
                </span>
              </div>
              <div className="divide-y divide-[#FECACA]">
                {rejectedDocsQueue.map(({ app, doc, courseName }) => (
                  <div
                    key={`${app.id}-${doc.id}`}
                    className="px-5 py-4 bg-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-bold text-[#991B1B]">{doc.docType}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="font-mono font-semibold text-[#0F294A]">{app.id}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-[#475569]">{courseName}</span>
                      </div>
                      <p className="text-xs text-[#7F1D1D] leading-relaxed">
                        <strong>Officer Remark:</strong>{' '}
                        {doc.remarks || 'Document did not pass verification. Please upload a clear valid copy.'}
                      </p>
                      <div className="text-[11px] font-mono text-[#64748B]">
                        Rejected File: {doc.fileName}
                        {doc.reviewedBy ? ` · Reviewed by ${doc.reviewedBy}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openReuploadModal(app.id, doc)}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <UploadCloud className="w-4 h-4" />
                      <span>Re-upload Document</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Student Priority Highlights: Important Dates, Exam & Admin Notices */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="group text-left rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB]/65 p-4 hover:border-[#C2571A] transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#92400E]">
                  <Calendar className="w-3.5 h-3.5 text-[#C2571A]" />
                  <span>Important Dates</span>
                </span>
                {nextImportantDateNotif?.dueDate && (
                  <span className="font-mono text-xs font-bold text-[#92400E] tabular-nums">
                    Due {formatDateDDMMYYYY(nextImportantDateNotif.dueDate)}
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                {nextImportantDateNotif?.title ?? 'All upcoming admission & exam deadlines'}
              </div>
              <div className="text-[11px] font-semibold text-[#C2571A] inline-flex items-center gap-1">
                <span>View Important Dates Board</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="group text-left rounded-lg border border-[#0F294A]/20 bg-[#EEF4FA]/65 p-4 hover:border-[#0F294A] transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0F294A]">
                  <BookOpen className="w-3.5 h-3.5 text-[#0F294A]" />
                  <span>Exam Notifications</span>
                </span>
                {latestExamNotif?.dueDate && (
                  <span className="font-mono text-xs font-bold text-[#0F294A] tabular-nums">
                    {latestExamNotif.dueDate}
                  </span>
                )}
              </div>
              <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                {latestExamNotif?.title ?? 'Admit cards, semester schedules & exam forms'}
              </div>
              <div className="text-[11px] font-semibold text-[#0F294A] inline-flex items-center gap-1">
                <span>Open Examinations & Admit Cards</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="group text-left rounded-lg border border-[#CBD5E1] bg-white p-4 hover:border-[#0F294A] transition-colors cursor-pointer flex flex-col justify-between gap-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#334155]">
                  <Bell className="w-3.5 h-3.5 text-[#C2571A]" />
                  <span>Admin & Portal Alerts</span>
                </span>
                <span className="font-mono text-xs font-bold text-[#C2571A] tabular-nums">
                  {unreadNotifCount} unread
                </span>
              </div>
              <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                {latestAdminNotif?.title ?? 'Document verification, merit & university circulars'}
              </div>
              <div className="text-[11px] font-semibold text-[#0F294A] inline-flex items-center gap-1">
                <span>Open Notification Center</span>
                <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>

          {/* Interactive 4-Column KPI Quick-Jump Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('application')}
              className="group text-left rounded-lg border border-[#E2E8F0] bg-white p-4 hover:border-[#0F294A]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F294A] transition-colors" />
              </div>
              <div className="mt-3 text-xs font-medium text-[#475569]">Applications Submitted</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                {myApplications.length}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('merit')}
              className="group text-left rounded-lg border border-[#E2E8F0] bg-white p-4 hover:border-[#0F294A]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-md bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                  <BadgeCheck className="w-4 h-4" />
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F294A] transition-colors" />
              </div>
              <div className="mt-3 text-xs font-medium text-[#475569]">University Registration</div>
              <div className="mt-1 text-sm font-bold font-mono text-[#15803D] truncate">
                {myRegistrations[0]?.registrationNumber ?? 'Not Issued Yet'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="group text-left rounded-lg border border-[#E2E8F0] bg-white p-4 hover:border-[#0F294A]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F294A] transition-colors" />
              </div>
              <div className="mt-3 text-xs font-medium text-[#475569]">Verified Payments</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">
                INR {verifiedPaymentsTotal.toLocaleString('en-IN')}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('grievances')}
              className="group text-left rounded-lg border border-[#E2E8F0] bg-white p-4 hover:border-[#0F294A]/40 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-9 h-9 rounded-md bg-[#FFF7ED] text-[#C2571A] flex items-center justify-center">
                  <Headphones className="w-4 h-4" />
                </div>
                <ChevronRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#0F294A] transition-colors" />
              </div>
              <div className="mt-3 text-xs font-medium text-[#475569]">Open Grievances</div>
              <div className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#C2571A]">
                {openGrievanceCount}
              </div>
            </button>
          </div>

          {/* Annual Progression & Promotion Fee Settlement (for Promoted Senior Students) */}
          {myProgressions.length > 0 && (
            <div className="rounded-lg border border-[#15803D]/30 bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F0FDF4]/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#14532D]">
                  <ArrowUpRight className="w-4 h-4 text-[#15803D]" />
                  <span>Annual Academic Progression &amp; Promotion Fee Status</span>
                </div>
                <span className="text-[11px] font-mono text-[#166534]">
                  Historical records preserved · New session fee schedule applied
                </span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {myProgressions.map((prog) => {
                  const crs = state.courses.find((c) => c.id === prog.courseId);
                  return (
                    <div
                      key={prog.id}
                      className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0F294A]">{prog.id}</span>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-semibold text-[#0F172A]">
                            {prog.fromSemester} → {prog.toSemester}
                          </span>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-mono text-[#0F766E] font-semibold">
                            AY {formatSessionShort(prog.fromSessionId)} → AY {formatSessionShort(prog.toSessionId)}
                          </span>
                        </div>
                        <div className="text-xs text-[#475569]">
                          {crs?.name ?? prog.courseId} · Promoted on{' '}
                          <span className="font-mono tabular-nums">{formatDateDDMMYYYY(prog.promotedAt)}</span> by{' '}
                          {prog.promotedBy}
                        </div>
                        <div className="text-[11px] font-mono text-[#64748B]">
                          Annual Promotion / Tuition Fee: <strong className="text-[#0F294A]">INR {prog.feeDemandAmount.toLocaleString('en-IN')}</strong> ·
                          Schedule <strong className="text-[#0F766E]">{prog.feeVersion ?? 'Standard'}</strong> · Status:{' '}
                          <strong className={prog.feePaymentStatus === 'Verified' ? 'text-[#15803D]' : 'text-[#B45309]'}>
                            {prog.feePaymentStatus}
                          </strong>
                        </div>
                      </div>
                      {prog.feePaymentStatus === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => payPromotionFee(prog.id, 'UPI')}
                          className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay Promotion Fee (INR {prog.feeDemandAmount.toLocaleString('en-IN')})</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Promotion Fee Verified</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Academic Year Notices & Circulars Board */}
          {studentYearNotices.length > 0 && (
            <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0F294A]">
                  <Megaphone className="w-4 h-4 text-[#C2571A]" />
                  <span>Academic Year Circulars &amp; Official Notices ({formatSessionShort(selectedSessionId)})</span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#64748B]">
                  {studentYearNotices.length} active notice{studentYearNotices.length === 1 ? '' : 's'}
                </span>
              </div>
              <div className="divide-y divide-[#E2E8F0]">
                {studentYearNotices.slice(0, 4).map((notice) => (
                  <div key={notice.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span
                          className={`font-bold uppercase ${
                            notice.priority === 'Urgent'
                              ? 'text-[#B91C1C]'
                              : notice.priority === 'Important'
                                ? 'text-[#C2571A]'
                                : 'text-[#0F766E]'
                          }`}
                        >
                          {notice.priority ?? 'Standard'}
                        </span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="font-semibold text-[#0F294A]">{notice.category}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-[#475569]">Audience: {notice.targetAudience ?? 'All'}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="text-[#64748B]">AY {formatSessionShort(notice.sessionId ?? 'SES-2026-27')}</span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">{notice.title}</h4>
                      <p className="text-xs text-[#475569] leading-relaxed">{notice.summary}</p>
                    </div>
                    <div className="shrink-0 sm:text-right text-[11px] font-mono tabular-nums space-y-0.5 text-[#475569]">
                      <div>Published: {formatDateDDMMYYYY(notice.publishedAt)}</div>
                      {notice.dueDate && (
                        <div className="font-semibold text-[#C2571A]">
                          Deadline: {formatDateDDMMYYYY(notice.dueDate)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Adaptive My Admission Applications Section (Cards when <= 4, Paginated Table when > 4) */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <AdaptiveCollectionBar
              title="My Admission Applications & Correction Window"
              subtitle={`Academic Year ${formatSessionShort(selectedSessionId)} · Auto switches between Card View and Data Table based on volume`}
              totalCount={myApplications.length}
              filteredCount={filteredApplications.length}
              viewPref={appViewPref}
              resolvedView={resolvedAppView}
              onViewPrefChange={(pref) => {
                setAppViewPref(pref);
                setAppPage(1);
              }}
              searchQuery={appSearch}
              onSearchChange={(val) => {
                setAppSearch(val);
                setAppPage(1);
              }}
              searchPlaceholder="Search by application no., course, college, or stream..."
              statusFilter={appStatusFilter}
              onStatusFilterChange={(val) => {
                setAppStatusFilter(val);
                setAppPage(1);
              }}
              statusOptions={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'submitted', label: 'Submitted' },
                { value: 'under_scrutiny', label: 'Under Scrutiny' },
                { value: 'eligible', label: 'Eligible' },
                { value: 'merit_selected', label: 'Merit Selected' },
                { value: 'admission_confirmed', label: 'Admission Confirmed' },
                { value: 'registered', label: 'Registered' },
                { value: 'correction_required', label: 'Correction Required' },
              ]}
              hasActiveFilters={Boolean(appSearch.trim()) || appStatusFilter !== 'ALL'}
              onResetFilters={() => {
                setAppSearch('');
                setAppStatusFilter('ALL');
                setAppPage(1);
              }}
            />

            {filteredApplications.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="w-11 h-11 rounded-full bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center mx-auto">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="text-sm font-semibold text-[#0F172A]">
                  {myApplications.length === 0
                    ? 'No admission applications submitted yet'
                    : 'No applications match your active filters'}
                </div>
                <p className="text-xs text-[#64748B] max-w-md mx-auto">
                  {myApplications.length === 0
                    ? 'Start a new common admission application to select participating universities, upload documents, and track merit allotment.'
                    : 'Try clearing your search query or switching back to All Statuses.'}
                </p>
                {myApplications.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate('application')}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Start Admission Application</span>
                  </button>
                )}
              </div>
            ) : resolvedAppView === 'cards' ? (
              <div className="p-4 sm:p-6 bg-[#F8FAFC]/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pagedApplications.map((app) => {
                    const crs = state.courses.find(
                      (c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId)
                    );
                    const col = state.colleges.find(
                      (c) => c.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId)
                    );
                    const uni = state.universities.find(
                      (u) => u.id === (app.allottedUniversityId ?? app.preferences[0]?.universityId)
                    );
                    return (
                      <article
                        key={app.id}
                        className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col justify-between gap-4 hover:border-[#0F294A]/35 transition-colors"
                      >
                        <div className="space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono tabular-nums">
                                <span className="font-semibold text-[#0F294A]">{app.id}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatDateDDMMYYYY(app.submittedAt)}</span>
                              </div>
                              <h4 className="text-sm sm:text-base font-bold text-[#0F172A] mt-1 leading-snug">
                                {crs?.name ?? 'Programme Application'}
                              </h4>
                              <div className="flex items-center gap-1.5 text-xs text-[#475569] mt-1">
                                <Building2 className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                                <span className="truncate">
                                  {col?.name}
                                  {uni ? ` · ${uni.code}` : ''}
                                </span>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <StatusText status={app.status} />
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#E2E8F0] text-xs">
                            <div>
                              <div className="text-[#64748B]">Marks</div>
                              <div className="font-mono tabular-nums font-bold text-[#0F294A] mt-0.5">
                                {app.percentageMarks.toFixed(1)}%
                              </div>
                            </div>
                            <div>
                              <div className="text-[#64748B]">Fee Paid</div>
                              <div className="font-mono font-bold text-[#166534] mt-0.5">
                                INR {app.applicationFee.toLocaleString('en-IN')}
                              </div>
                            </div>
                            <div>
                              <div className="text-[#64748B]">Preferences</div>
                              <div className="font-mono tabular-nums font-semibold text-[#0F172A] mt-0.5">
                                {app.preferences.length} {app.preferences.length === 1 ? 'Choice' : 'Choices'}
                              </div>
                            </div>
                          </div>

                          {/* Highlighted Date, Subjects & Admission Fee Strip */}
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#F59E0B]/35 text-[#92400E] font-mono font-semibold">
                              <Calendar className="w-3 h-3 text-[#C2571A]" />
                              Submitted {formatDateDDMMYYYY(app.submittedAt)}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF4FA] border border-[#0F294A]/15 text-[#0F294A] font-medium">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[200px]">{app.subjectsStudied.slice(0, 3).join(' · ')}</span>
                            </span>
                            {crs && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F0FDF4] border border-[#15803D]/25 text-[#166534] font-mono font-semibold">
                                Adm Fee INR {crs.admissionFee.toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>

                          {(() => {
                            const rejectedOnCard = app.documents.filter((d) => d.verified === 'Rejected');
                            if (rejectedOnCard.length === 0) return null;
                            return (
                              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 space-y-1.5 text-xs">
                                <div className="flex items-center justify-between gap-2 font-bold text-[#991B1B]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                      {rejectedOnCard.length} Rejected Document{rejectedOnCard.length === 1 ? '' : 's'}
                                    </span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => openReuploadModal(app.id, rejectedOnCard[0])}
                                    className="text-[11px] underline text-[#B91C1C] hover:text-[#7F1D1D] cursor-pointer"
                                  >
                                    Re-upload Now
                                  </button>
                                </div>
                                <p className="text-[11px] text-[#7F1D1D] leading-snug">
                                  <strong>{rejectedOnCard[0].docType}:</strong> {rejectedOnCard[0].remarks}
                                </p>
                              </div>
                            );
                          })()}

                          {app.scrutinyRemarks && (
                            <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md px-3 py-2 leading-relaxed">
                              <strong className="text-[#0F294A]">Scrutiny Note:</strong> {app.scrutinyRemarks}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {(() => {
                            const firstRejected = app.documents.find((d) => d.verified === 'Rejected');
                            if (!firstRejected) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => openReuploadModal(app.id, firstRejected)}
                                className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <UploadCloud className="w-3.5 h-3.5" />
                                <span>Re-upload {firstRejected.docType}</span>
                              </button>
                            );
                          })()}

                          <button
                            type="button"
                            onClick={() => setPrintAck(app)}
                            className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Acknowledgement</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setInspectApp(app)}
                            className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Details</span>
                          </button>

                          {app.status === 'merit_selected' && (
                            <button
                              type="button"
                              onClick={() => {
                                const reg = confirmStudentAdmission(app.id, 'UPI', { autoIssuePrn: true });
                                if (reg) setPrintReg(reg);
                              }}
                              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Selected in Merit List — Complete Admission</span>
                            </button>
                          )}

                          {['submitted', 'under_scrutiny', 'correction_required'].includes(app.status) && (
                            <button
                              type="button"
                              onClick={() => {
                                setCorrectionAppId(app.id);
                                setCorrectionMarks(String(app.percentageMarks));
                                setCorrectionNote('');
                              }}
                              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2571A] border border-[#FED7AA] bg-[#FFF7ED] rounded-md hover:bg-[#FFEDD5] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Request Correction</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                      <th className="py-3 px-4">Application No.</th>
                      <th className="py-3 px-4">Primary Preference</th>
                      <th className="py-3 px-4 text-right">Marks %</th>
                      <th className="py-3 px-4">Fee Status</th>
                      <th className="py-3 px-4">Lifecycle Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {pagedApplications.map((app) => {
                      const crs = state.courses.find(
                        (c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId)
                      );
                      const col = state.colleges.find(
                        (c) => c.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId)
                      );
                      const firstRejectedDoc = app.documents.find((d) => d.verified === 'Rejected');
                      return (
                        <tr key={app.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F294A] whitespace-nowrap">
                            {app.id}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#0F172A]">{crs?.name}</div>
                            <div className="text-xs text-[#64748B]">{col?.name}</div>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                            {app.percentageMarks.toFixed(1)}%
                          </td>
                          <td className="py-3 px-4">
                            <StatusText status={app.paymentStatus} />
                          </td>
                          <td className="py-3 px-4">
                            <StatusText status={app.status} />
                            {firstRejectedDoc ? (
                              <div className="text-[11px] font-semibold text-[#B91C1C] mt-0.5 max-w-xs truncate">
                                Rejected: {firstRejectedDoc.docType} — {firstRejectedDoc.remarks}
                              </div>
                            ) : app.scrutinyRemarks ? (
                              <div className="text-[11px] text-[#64748B] mt-0.5 max-w-xs truncate">
                                {app.scrutinyRemarks}
                              </div>
                            ) : null}
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            {firstRejectedDoc && (
                              <button
                                type="button"
                                onClick={() => openReuploadModal(app.id, firstRejectedDoc)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] cursor-pointer"
                              >
                                <UploadCloud className="w-3.5 h-3.5" />
                                <span>Re-upload</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setPrintAck(app)}
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setInspectApp(app)}
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Details</span>
                            </button>
                            {app.status === 'merit_selected' && (
                              <button
                                type="button"
                                onClick={() => {
                                  const reg = confirmStudentAdmission(app.id, 'UPI', { autoIssuePrn: true });
                                  if (reg) setPrintReg(reg);
                                }}
                                className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                              >
                                Complete Admission
                              </button>
                            )}
                            {['submitted', 'under_scrutiny', 'correction_required'].includes(app.status) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCorrectionAppId(app.id);
                                  setCorrectionMarks(String(app.percentageMarks));
                                  setCorrectionNote('');
                                }}
                                className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#C2571A] border border-[#FED7AA] rounded hover:bg-[#FFF7ED] cursor-pointer"
                              >
                                Correct
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <PaginationBar
              currentPage={safeAppPage}
              totalItems={filteredApplications.length}
              pageSize={appPageSize}
              onPageChange={setAppPage}
            />
          </div>

          {correctionAppId && (
            <ModalDialog
              title={`Correction Window Submission — ${correctionAppId}`}
              subtitle="Audited change history is recorded for Admission Officer scrutiny"
              onClose={() => setCorrectionAppId(null)}
              maxWidthClass="max-w-lg"
              closeLabel="Close"
              footerActions={
                <button
                  type="button"
                  onClick={() => {
                    if (!correctionNote.trim()) {
                      notify('Please enter a correction justification before submitting.', 'warning');
                      return;
                    }
                    applyCorrectionToApplication(
                      correctionAppId,
                      'Academic Marks',
                      correctionNote.trim(),
                      Number(correctionMarks)
                    );
                    setCorrectionAppId(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Submit Audited Correction
                </button>
              }
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Updated Qualifying Marks (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={correctionMarks}
                    onChange={(e) => setCorrectionMarks(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2.5 text-sm font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Correction Justification *</label>
                  <textarea
                    rows={3}
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    placeholder="e.g. Updated revised board marksheet percentage after re-totalling"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </ModalDialog>
          )}
        </>
      )}

      {/* SECTION: NEW ADMISSION APPLICATION WIZARD */}
      {activeSection === 'application' && (
        <div className="space-y-6">
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">My admission applications</h2>
                <p className="text-xs text-[#64748B] mt-0.5">Application number and acknowledgement for every submitted form.</p>
              </div>
              <span className="text-xs font-mono text-[#475569]">{allMyApplications.length} on record</span>
            </div>
            {allMyApplications.length === 0 ? (
              <p className="px-5 py-8 text-sm text-[#64748B]">No application has been submitted yet. Complete the eligibility check below, then file the form.</p>
            ) : (
              <div className="divide-y divide-[#E2E8F0]">
                {allMyApplications.map((app) => {
                  const course = state.courses.find((item) => item.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
                  const college = state.colleges.find((item) => item.id === (app.allottedCollegeId ?? app.preferences[0]?.collegeId));
                  return (
                    <div key={app.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-[#0F294A] font-mono">{app.id}</div>
                        <div className="text-xs text-[#475569] mt-0.5">{course?.name ?? 'Course'} · {college?.name ?? 'College'}</div>
                        <div className="text-[11px] text-[#64748B] mt-1">Acknowledgement issued {formatDateDDMMYYYY(app.submittedAt)} · {formatSessionShort(app.sessionId)} · Fee {app.paymentStatus}</div>
                      </div>
                      <StatusText status={app.status} />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-lg font-bold text-[#0F294A]">Common Online Admission Application (2026–27)</h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Mandatory fields, validated document upload (PDF/JPG/PNG ≤ 2MB), and idempotent fee payment.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-md bg-[#EEF2F6] text-xs overflow-x-auto max-w-full">
              {[
                { s: 1, label: '1. Academics' },
                { s: 2, label: '2. Preferences' },
                { s: 3, label: '3. Documents' },
                { s: 4, label: '4. Fee & Submit' },
              ].map((item) => (
                <button
                  key={item.s}
                  type="button"
                  onClick={() => {
                    if (item.s > 1 && !eligibilityPassed) {
                      setWizardError('Check eligibility and pass it before continuing the application.');
                      setWizardStep(1);
                      return;
                    }
                    setWizardError('');
                    setWizardStep(item.s as 1 | 2 | 3 | 4);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    wizardStep === item.s ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {wizardError && (
            <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{wizardError}</span>
            </div>
          )}

          {wizardStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Applicant Full Name</label>
                <input
                  type="text"
                  value={studentProfile.fullName}
                  disabled
                  className="w-full min-h-[42px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#475569]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Category & ABC ID</label>
                <input
                  type="text"
                  value={`${studentProfile.category} · ${studentProfile.abcId}`}
                  disabled
                  className="w-full min-h-[42px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-mono text-[#475569]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Qualifying Examination *</label>
                <select
                  value={appQualExam}
                  onChange={(e) => setAppQualExam(e.target.value)}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  <option value="12th Senior Secondary">12th Senior Secondary (UG Eligibility)</option>
                  <option value="B.Sc. Graduation">B.Sc. Graduation (PG Eligibility)</option>
                  <option value="B.A. / B.Com. Graduation">B.A. / B.Com. Graduation (PG Eligibility)</option>
                  <option value="3-Year AICTE Diploma">3-Year AICTE Engineering Diploma</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Qualifying Stream *</label>
                <select
                  value={appStream}
                  onChange={(e) => setAppStream(e.target.value)}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm"
                >
                  <option value="Science (PCM)">Science (PCM)</option>
                  <option value="Science (PCMB)">Science (PCMB)</option>
                  <option value="Commerce">Commerce</option>
                  <option value="Arts">Arts</option>
                  <option value="B.Sc. Physics">B.Sc. Physics (PG)</option>
                  <option value="B.A.">B.A. Graduate (PG)</option>
                  <option value="B.Com.">B.Com. Graduate (PG)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Qualifying Marks Percentage *</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={appMarks}
                  onChange={(e) => setAppMarks(e.target.value)}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Board / Qualifying University *</label>
                <input
                  type="text"
                  value={appBoard}
                  onChange={(e) => setAppBoard(e.target.value)}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                  Subjects Studied (Comma-Separated — Validated Against Course Eligibility Rules) *
                </label>
                <input
                  type="text"
                  value={appSubjectsText}
                  onChange={(e) => setAppSubjectsText(e.target.value)}
                  placeholder="e.g. Physics, Chemistry, Mathematics, Computer Science, English"
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm"
                />
              </div>
              <div className="md:col-span-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-3">
                <div>
                  <div className="text-sm font-semibold text-[#0F294A]">Eligibility check</div>
                  <p className="text-xs text-[#64748B] mt-1">This runs before the application can continue. It uses the marks, stream, subjects, and the first university, college, and course preference.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEligibilityChecked(true);
                    const failed = preferenceEvaluations.find((item) => !item.evalRes.eligible);
                    setWizardError(failed ? failed.evalRes.summary : '');
                  }}
                  className="min-h-[40px] px-4 rounded-md border border-[#0F294A] text-xs font-semibold text-[#0F294A] cursor-pointer"
                >
                  Check eligibility
                </button>
                {eligibilityChecked && (
                  <p className={`text-xs ${eligibilityPassed ? 'text-[#15803D]' : 'text-[#991B1B]'}`}>
                    {eligibilityPassed
                      ? preferenceEvaluations.map((item) => item.evalRes.summary).join(' ')
                      : preferenceEvaluations.find((item) => !item.evalRes.eligible)?.evalRes.summary}
                  </p>
                )}
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!eligibilityPassed}
                    onClick={() => setWizardStep(2)}
                    className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-40 cursor-pointer"
                  >
                    Continue to preferences
                  </button>
                </div>
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <div className="rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-4 py-2.5 text-xs text-[#0F294A] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Live Academic Eligibility Validator (SRS 4.3):</strong> Validating{' '}
                  <span className="font-mono font-semibold">{appMarks}%</span> · {appStream} · {studentProfile.category} against university &amp; session ({activeSession?.label}) rules.
                </span>
              </div>

              {preferences.map((pref, idx) => {
                const uniColleges = state.colleges.filter((c) => c.universityId === pref.universityId && c.active);
                const colCourses = state.courses.filter((c) => c.collegeId === pref.collegeId);
                const selectedCourse = state.courses.find((c) => c.id === pref.courseId);
                const comboOptions =
                  selectedCourse?.subjectCombinations && selectedCourse.subjectCombinations.length > 0
                    ? selectedCourse.subjectCombinations
                    : selectedCourse
                      ? [selectedCourse.subjects.slice(0, 3).join(' + ')]
                      : [];
                const evalObj = preferenceEvaluations[idx]?.evalRes;

                return (
                  <div key={idx} className="rounded-md border border-[#E2E8F0] p-4 bg-[#F8FAFC] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#0F294A]">Preference #{idx + 1}</span>
                      {preferences.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreferences((prev) =>
                              prev.filter((_, i) => i !== idx).map((p, r) => ({ ...p, rank: r + 1 }))
                            )
                          }
                          className="min-h-[36px] inline-flex items-center gap-1 px-2 text-xs text-[#B91C1C] hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#475569] mb-1">University</label>
                        <select
                          value={pref.universityId}
                          onChange={(e) => {
                            const uid = e.target.value;
                            const firstCol = state.colleges.find((c) => c.universityId === uid && c.active);
                            const firstCrs = state.courses.find((c) => c.collegeId === firstCol?.id);
                            setPreferences((prev) =>
                              prev.map((p, i) =>
                                i === idx
                                  ? {
                                      ...p,
                                      universityId: uid,
                                      collegeId: firstCol?.id ?? '',
                                      courseId: firstCrs?.id ?? '',
                                      subjectCombination:
                                        firstCrs?.subjectCombinations?.[0] ??
                                        firstCrs?.subjects.slice(0, 3).join(' + ') ??
                                        '',
                                    }
                                  : p
                              )
                            );
                          }}
                          className="w-full min-h-[42px] rounded border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs"
                        >
                          {state.universities.filter((u) => u.active).map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#475569] mb-1">College</label>
                        <select
                          value={pref.collegeId}
                          onChange={(e) => {
                            const cid = e.target.value;
                            const firstCrs = state.courses.find((c) => c.collegeId === cid);
                            setPreferences((prev) =>
                              prev.map((p, i) =>
                                i === idx
                                  ? {
                                      ...p,
                                      collegeId: cid,
                                      courseId: firstCrs?.id ?? '',
                                      subjectCombination:
                                        firstCrs?.subjectCombinations?.[0] ??
                                        firstCrs?.subjects.slice(0, 3).join(' + ') ??
                                        '',
                                    }
                                  : p
                              )
                            );
                          }}
                          className="w-full min-h-[42px] rounded border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs"
                        >
                          {uniColleges.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.category})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#475569] mb-1">Programme / Course</label>
                        <select
                          value={pref.courseId}
                          onChange={(e) => {
                            const crsid = e.target.value;
                            const cObj = state.courses.find((c) => c.id === crsid);
                            setPreferences((prev) =>
                              prev.map((p, i) =>
                                i === idx
                                  ? {
                                      ...p,
                                      courseId: crsid,
                                      subjectCombination:
                                        cObj?.subjectCombinations?.[0] ??
                                        cObj?.subjects.slice(0, 3).join(' + ') ??
                                        '',
                                    }
                                  : p
                              )
                            );
                          }}
                          className="w-full min-h-[42px] rounded border border-[#CBD5E1] bg-white px-2.5 py-2 text-xs"
                        >
                          {colCourses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} [{c.level}] ({Math.max(0, c.totalSeats - c.filledSeats)} seats open)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {comboOptions.length > 0 && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#475569] mb-1">
                          Approved Course Subject Combination
                        </label>
                        <select
                          value={pref.subjectCombination}
                          onChange={(e) =>
                            setPreferences((prev) =>
                              prev.map((p, i) => (i === idx ? { ...p, subjectCombination: e.target.value } : p))
                            )
                          }
                          className="w-full min-h-[40px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                        >
                          {comboOptions.map((combo) => (
                            <option key={combo} value={combo}>
                              {combo}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Live Eligibility Validation Result Panel */}
                    {evalObj && (
                      <div
                        className={`rounded-md border p-3 text-xs space-y-1.5 ${
                          evalObj.eligible
                            ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                            : 'border-[#FECACA] bg-[#FEF2F2]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`font-bold inline-flex items-center gap-1.5 ${
                              evalObj.eligible ? 'text-[#15803D]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {evalObj.eligible ? (
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            ) : (
                              <XCircle className="w-4 h-4 shrink-0" />
                            )}
                            <span>{evalObj.summary}</span>
                          </span>
                          {evalObj.rule && (
                            <span className="font-mono text-[11px] text-[#475569]">
                              Rule {evalObj.rule.id} · {evalObj.rule.version}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                          {evalObj.checks.map((chk, ci) => (
                            <div
                              key={ci}
                              className={`flex items-start gap-1.5 text-[11px] ${
                                chk.passed ? 'text-[#166534]' : 'text-[#991B1B] font-medium'
                              }`}
                            >
                              {chk.passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#15803D]" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#B91C1C]" />
                              )}
                              <span>
                                <strong>{chk.label}:</strong> {chk.detail}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {preferences.length < 3 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setPreferences((prev) => [
                        ...prev,
                        {
                          rank: prev.length + 1,
                          universityId: 'UNI-001',
                          collegeId: 'COL-002',
                          courseId: 'CRS-002',
                          subjectCombination: 'Economics + Public Policy',
                        },
                      ])
                    }
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Another Preference (+INR 150)</span>
                  </button>
                ) : (
                  <span className="text-xs text-[#64748B]">Maximum 3 preferences added.</span>
                )}

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#475569] cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!eligibilityPassed}
                    onClick={() => setWizardStep(3)}
                    className="min-h-[42px] px-5 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md disabled:opacity-40 cursor-pointer"
                  >
                    Continue to documents
                  </button>
                </div>
              </div>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[#475569]">
                  Upload PDF, JPG, or PNG files (max 2 MB each). Unsafe or unsupported file formats are automatically rejected.
                </p>
                <button
                  type="button"
                  onClick={loadSampleMandatoryDocs}
                  className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#0F294A] rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  Fetch Sample DigiLocker Bundle
                </button>
              </div>

              {uploadError && (
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs text-[#991B1B]">
                  {uploadError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    'Photograph',
                    'Signature',
                    '10th Marksheet',
                    '12th Marksheet',
                    'Category Certificate',
                    'Migration Certificate',
                  ] as UploadedDocument['docType'][]
                ).map((docType) => {
                  const existing = uploadedDocs.find((d) => d.docType === docType);
                  const isMandatory = mandatoryDocTypes.includes(docType);
                  return (
                    <div
                      key={docType}
                      className="rounded-md border border-[#E2E8F0] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0F172A]">
                          {docType} {isMandatory && <span className="text-[#C2571A]">*</span>}
                        </div>
                        {existing ? (
                          <div className="text-[11px] text-[#15803D] font-mono truncate mt-0.5">
                            {existing.fileName} ({existing.sizeKb} KB)
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#64748B] mt-0.5">Not uploaded</div>
                        )}
                      </div>
                      <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer shrink-0">
                        <FileUp className="w-3.5 h-3.5" />
                        <span>{existing ? 'Replace' : 'Upload'}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => handleFileUpload(docType, e.target.files?.[0] ?? null)}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWizardStep(2)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#475569] cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setWizardStep(4)}
                  className="min-h-[42px] px-5 py-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md cursor-pointer"
                >
                  Review & Pay Application Fee
                </button>
              </div>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="space-y-5">
              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="text-xs text-[#64748B]">Preferences Selected</div>
                  <div className="font-mono font-bold text-[#0F294A] mt-0.5">{preferences.length} Choice(s)</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">Documents Validated</div>
                  <div className="font-mono font-bold text-[#0F294A] mt-0.5">{uploadedDocs.length} File(s)</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748B]">Total Application Fee</div>
                  <div className="font-mono text-lg font-bold text-[#C2571A] tabular-nums mt-0.5">
                    INR {calculatedFee.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setWizardStep(3)}
                  className="min-h-[42px] px-4 py-2 text-xs font-medium text-[#475569] cursor-pointer"
                >
                  Back to Documents
                </button>
                <button
                  type="button"
                  onClick={handleSubmitNewApplication}
                  className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] transition-colors cursor-pointer"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pay INR {calculatedFee} via Verified Gateway & Submit</span>
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
      )}

      {/* SECTION: MERIT & REGISTRATION */}
      {activeSection === 'merit' && (
        <div className="space-y-6">
          {/* My University Registration Credential Cards */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-md bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
                <BadgeCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F294A]">My University Registration Records</h2>
                <p className="text-xs text-[#475569]">
                  Official enrolment numbers signed off by the University Registrar
                </p>
              </div>
            </div>

            {myRegistrations.length === 0 ? (
              <p className="text-xs sm:text-sm text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-4">
                No registration number issued yet. Once your admission is confirmed and signed off by the Registrar, your Registration Slip will appear here.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myRegistrations.map((reg) => {
                  const crs = state.courses.find((c) => c.id === reg.courseId);
                  const col = state.colleges.find((c) => c.id === reg.collegeId);
                  return (
                    <div
                      key={reg.id}
                      className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 flex flex-col justify-between gap-3.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-[#0F294A]">
                            {reg.registrationNumber}
                          </span>
                          <StatusText status={reg.status} />
                        </div>
                        <div className="text-sm font-semibold text-[#0F172A]">{crs?.name}</div>
                        <div className="text-xs text-[#475569]">
                          {col?.name} · Issued {formatDateDDMMYYYY(reg.issuedAt)} · Approved by {reg.approvedBy}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPrintReg(reg)}
                        className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>View / Print Registration Slip</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Adaptive Published Merit Lists Explorer */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <AdaptiveCollectionBar
              title="Published Merit Lists & Seat Allotment"
              subtitle="Filter candidates by programme, category, or allocation outcome"
              totalCount={publishedMeritEntries.length}
              filteredCount={filteredMeritEntries.length}
              viewPref={meritViewPref}
              resolvedView={resolvedMeritView}
              onViewPrefChange={(pref) => {
                setMeritViewPref(pref);
                setMeritPage(1);
              }}
              searchQuery={meritSearch}
              onSearchChange={(val) => {
                setMeritSearch(val);
                setMeritPage(1);
              }}
              searchPlaceholder="Search candidate name, application no., course, or merit ID..."
              statusFilter={meritAllocationFilter}
              onStatusFilterChange={(val) => {
                setMeritAllocationFilter(val);
                setMeritPage(1);
              }}
              statusOptions={[
                { value: 'ALL', label: 'All Allocations' },
                { value: 'Selected', label: 'Selected' },
                { value: 'Waitlisted', label: 'Waitlisted' },
              ]}
              secondaryFilter={meritCategoryFilter}
              onSecondaryFilterChange={(val) => {
                setMeritCategoryFilter(val);
                setMeritPage(1);
              }}
              secondaryLabel="Category"
              secondaryOptions={[
                { value: 'ALL', label: 'All Categories' },
                { value: 'General', label: 'General' },
                { value: 'OBC', label: 'OBC' },
                { value: 'SC', label: 'SC' },
                { value: 'ST', label: 'ST' },
                { value: 'EWS', label: 'EWS' },
              ]}
              hasActiveFilters={
                Boolean(meritSearch.trim()) ||
                meritAllocationFilter !== 'ALL' ||
                meritCategoryFilter !== 'ALL'
              }
              onResetFilters={() => {
                setMeritSearch('');
                setMeritAllocationFilter('ALL');
                setMeritCategoryFilter('ALL');
                setMeritPage(1);
              }}
            />

            {filteredMeritEntries.length === 0 ? (
              <div className="p-10 text-center text-xs sm:text-sm text-[#64748B]">
                No published merit entries match your current search or filters.
              </div>
            ) : resolvedMeritView === 'cards' ? (
              <div className="p-4 sm:p-6 bg-[#F8FAFC]/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pagedMeritEntries.map((ent) => (
                    <article
                      key={`${ent.meritListId}-${ent.applicationId}`}
                      className={`rounded-lg border p-4 sm:p-5 bg-white space-y-3 ${
                        ent.isMe ? 'border-[#0F294A] bg-[#F8FAFF]' : 'border-[#E2E8F0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center font-mono font-bold text-sm shrink-0">
                            #{ent.rank}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F172A] truncate">
                              {ent.studentName}
                              {ent.isMe && (
                                <span className="ml-2 text-xs font-semibold text-[#C2571A]">(Your Entry)</span>
                              )}
                            </div>
                            <div className="text-xs font-mono text-[#64748B] truncate">
                              {ent.applicationId} · {ent.category} · {ent.meritListId}
                            </div>
                          </div>
                        </div>
                        <StatusText status={ent.allocationStatus} />
                      </div>

                      <div className="text-xs text-[#475569] space-y-0.5">
                        <div className="font-semibold text-[#0F294A]">{ent.courseName}</div>
                        <div className="flex items-center gap-1.5 text-[#64748B]">
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{ent.collegeName}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#E2E8F0] text-xs font-mono tabular-nums">
                        <div>
                          <div className="font-sans text-[#64748B]">Merit Score</div>
                          <div className="font-bold text-[#0F294A] mt-0.5">{ent.meritScore.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="font-sans text-[#64748B]">Gen Cutoff</div>
                          <div className="font-semibold text-[#334155] mt-0.5">{ent.cutoffGeneral}%</div>
                        </div>
                        <div>
                          <div className="font-sans text-[#64748B]">Res Cutoff</div>
                          <div className="font-semibold text-[#334155] mt-0.5">{ent.cutoffReserved}%</div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                      <th className="py-3 px-4">Rank</th>
                      <th className="py-3 px-4">Candidate & App No.</th>
                      <th className="py-3 px-4">Programme & College</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Merit Score</th>
                      <th className="py-3 px-4">Allocation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {pagedMeritEntries.map((ent) => (
                      <tr
                        key={`${ent.meritListId}-${ent.applicationId}`}
                        className={ent.isMe ? 'bg-[#EEF4FA]/60' : 'hover:bg-[#F8FAFC]'}
                      >
                        <td className="py-3 px-4 font-mono font-bold text-[#0F294A]">#{ent.rank}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F172A]">
                            {ent.studentName} {ent.isMe ? '(You)' : ''}
                          </div>
                          <div className="font-mono text-[11px] text-[#64748B]">
                            {ent.applicationId} · {ent.meritListId}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#0F172A]">{ent.courseName}</div>
                          <div className="text-[11px] text-[#64748B]">{ent.collegeName}</div>
                        </td>
                        <td className="py-3 px-4">{ent.category}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#0F294A]">
                          {ent.meritScore.toFixed(2)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText status={ent.allocationStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <PaginationBar
              currentPage={safeMeritPage}
              totalItems={filteredMeritEntries.length}
              pageSize={meritPageSize}
              onPageChange={setMeritPage}
            />
          </div>
        </div>
      )}

      {/* SECTION: EXAMINATIONS & RESULTS */}
      {activeSection === 'exams' && (
        <div className="space-y-6">
          {/* Quick Exam Form Submission Card */}
          {myRegistrations[0] && (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#0F294A]">Submit Semester Examination Form</h2>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Linked Registration: <span className="font-mono font-semibold">{myRegistrations[0].registrationNumber}</span>
                    </p>
                  </div>
                </div>
                <ExamFormFields
                  registrations={myRegistrations}
                  courses={state.courses}
                  courseId={examCourseId}
                  semester={examSemester}
                  attendance={examAttendance}
                  onCourseId={setExamCourseId}
                  onSemester={setExamSemester}
                  onAttendance={setExamAttendance}
                  onSubmit={(registration, subjects) =>
                    submitExamForm({
                      registration,
                      semester: examSemester,
                      attendancePercent: Number(examAttendance) || 80,
                      method: 'UPI',
                      subjects,
                    })
                  }
                />
              </div>
            </div>
          )}

          {/* Adaptive Examinations & Results List */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <AdaptiveCollectionBar
              title="Examination Forms, Admit Cards & Results"
              subtitle="Track semester exam approvals, download admit cards, and lodge revaluation requests"
              totalCount={myExamApps.length}
              filteredCount={filteredExams.length}
              viewPref={examViewPref}
              resolvedView={resolvedExamView}
              onViewPrefChange={(pref) => {
                setExamViewPref(pref);
                setExamPage(1);
              }}
              searchQuery={examSearch}
              onSearchChange={(val) => {
                setExamSearch(val);
                setExamPage(1);
              }}
              searchPlaceholder="Search by exam ID, semester, session, or course..."
              statusFilter={examStatusFilter}
              onStatusFilterChange={(val) => {
                setExamStatusFilter(val);
                setExamPage(1);
              }}
              statusOptions={[
                { value: 'ALL', label: 'All Exam Statuses' },
                { value: 'Submitted', label: 'Submitted' },
                { value: 'Approved', label: 'Approved' },
                { value: 'Admit Card Issued', label: 'Admit Card Issued' },
                { value: 'Result Published', label: 'Result Published' },
              ]}
              hasActiveFilters={Boolean(examSearch.trim()) || examStatusFilter !== 'ALL'}
              onResetFilters={() => {
                setExamSearch('');
                setExamStatusFilter('ALL');
                setExamPage(1);
              }}
            />

            {filteredExams.length === 0 ? (
              <div className="p-10 text-center text-xs sm:text-sm text-[#64748B]">
                {myExamApps.length === 0
                  ? 'Examination forms become available once a University Registration Number is issued.'
                  : 'No examination records match your search or status filter.'}
              </div>
            ) : resolvedExamView === 'cards' ? (
              <div className="p-4 sm:p-6 bg-[#F8FAFC]/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pagedExams.map((ex) => {
                    const crs = state.courses.find((c) => c.id === ex.courseId);
                    return (
                      <article
                        key={ex.id}
                        className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-xs font-mono text-[#64748B]">
                                <span className="font-semibold text-[#0F294A]">{ex.id}</span> · {ex.examSession} · {ex.semester}
                              </div>
                              <h4 className="text-sm sm:text-base font-bold text-[#0F172A] mt-1">
                                {crs?.name ?? ex.courseId}
                              </h4>
                            </div>
                            <StatusText status={ex.status} />
                          </div>

                          <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#E2E8F0] text-xs font-mono tabular-nums">
                            <div>
                              <div className="font-sans text-[#64748B]">Attendance</div>
                              <div className="font-bold text-[#0F294A] mt-0.5">{ex.attendancePercent}%</div>
                            </div>
                            <div>
                              <div className="font-sans text-[#64748B]">Exam Fee</div>
                              <div className="font-bold text-[#15803D] mt-0.5">
                                INR {(crs?.examFee ?? 1000).toLocaleString('en-IN')} ({ex.feeStatus})
                              </div>
                            </div>
                            <div>
                              <div className="font-sans text-[#64748B]">Subjects</div>
                              <div className="font-semibold text-[#0F172A] mt-0.5">{ex.subjects.length} Papers</div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#F59E0B]/35 text-[#92400E] font-mono font-semibold">
                              <Calendar className="w-3 h-3 text-[#C2571A]" />
                              {ex.examDateRange ?? '14 Dec 2026 – 22 Dec 2026'}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EEF4FA] border border-[#0F294A]/15 text-[#0F294A] font-medium">
                              <BookOpen className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[210px]">{ex.subjects.join(' · ')}</span>
                            </span>
                          </div>

                          {ex.publishedScore && (
                            <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
                              <span>
                                Marks: <strong className="text-[#0F294A]">{ex.publishedScore.totalMarks}/{ex.publishedScore.maxMarks}</strong>
                              </span>
                              <span>
                                SGPA: <strong className="text-[#0F294A]">{ex.publishedScore.sgpa}</strong>
                              </span>
                              <span>
                                Grade: <strong className="text-[#0F294A]">{ex.publishedScore.grade}</strong>
                              </span>
                              <StatusText status={ex.publishedScore.resultStatus} />
                            </div>
                          )}

                          {ex.revaluationRequest && (
                            <div className="text-xs text-[#475569]">
                              Revaluation ({ex.revaluationRequest.subject}):{' '}
                              <strong className="text-[#0F294A]">{ex.revaluationRequest.status}</strong>
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {ex.admitCardNumber && (
                            <button
                              type="button"
                              onClick={() => setPrintAdmit(ex)}
                              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#0F294A] rounded-md hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Admit Card</span>
                            </button>
                          )}
                          {ex.publishedScore && (
                            <button
                              type="button"
                              onClick={() => setPrintMarksheet(ex)}
                              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-md hover:bg-[#115E59] cursor-pointer whitespace-nowrap"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Official Marksheet</span>
                            </button>
                          )}
                          {ex.publishedScore && !ex.revaluationRequest && (
                            <button
                              type="button"
                              onClick={() => {
                                setRevalExamId(ex.id);
                                setRevalSubject(ex.subjects[0] ?? '');
                                setRevalReason('');
                              }}
                              className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2571A] border border-[#FED7AA] bg-[#FFF7ED] rounded-md hover:bg-[#FFEDD5] cursor-pointer whitespace-nowrap"
                            >
                              <Award className="w-3.5 h-3.5" />
                              <span>Apply Revaluation</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                      <th className="py-3 px-4">Exam Form & Session</th>
                      <th className="py-3 px-4">Programme</th>
                      <th className="py-3 px-4 text-right">Attendance</th>
                      <th className="py-3 px-4">Result / SGPA</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {pagedExams.map((ex) => {
                      const crs = state.courses.find((c) => c.id === ex.courseId);
                      return (
                        <tr key={ex.id} className="hover:bg-[#F8FAFC]">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono font-semibold text-[#0F294A]">{ex.id}</div>
                            <div className="text-[11px] text-[#64748B]">
                              {ex.examSession} · {ex.semester}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-medium text-[#0F172A]">{crs?.name}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">{ex.attendancePercent}%</td>
                          <td className="py-3 px-4 font-mono tabular-nums">
                            {ex.publishedScore
                              ? `${ex.publishedScore.sgpa} SGPA (${ex.publishedScore.grade})`
                              : 'Awaited'}
                          </td>
                          <td className="py-3 px-4">
                            <StatusText status={ex.status} />
                          </td>
                          <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                            {ex.admitCardNumber && (
                              <button
                                type="button"
                                onClick={() => setPrintAdmit(ex)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer"
                              >
                                <Printer className="w-3 h-3" />
                                <span>Admit</span>
                              </button>
                            )}
                            {ex.publishedScore && (
                              <button
                                type="button"
                                onClick={() => setPrintMarksheet(ex)}
                                className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F766E] border border-[#99F6E4] bg-[#F0FDFA] rounded hover:bg-[#CCFBF1] cursor-pointer"
                              >
                                <Award className="w-3 h-3" />
                                <span>Marksheet</span>
                              </button>
                            )}
                            {ex.publishedScore && !ex.revaluationRequest && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRevalExamId(ex.id);
                                  setRevalSubject(ex.subjects[0] ?? '');
                                  setRevalReason('');
                                }}
                                className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-[#C2571A] border border-[#FED7AA] rounded hover:bg-[#FFF7ED] cursor-pointer"
                              >
                                Revaluation
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <PaginationBar
              currentPage={safeExamPage}
              totalItems={filteredExams.length}
              pageSize={examPageSize}
              onPageChange={setExamPage}
            />
          </div>

          {revalExamId && (
            <ModalDialog
              title="Submit Revaluation / Result Correction Request"
              subtitle={`Examination Form ${revalExamId}`}
              onClose={() => setRevalExamId(null)}
              maxWidthClass="max-w-lg"
              closeLabel="Close"
              footerActions={
                <button
                  type="button"
                  onClick={() => {
                    if (!revalReason.trim()) {
                      notify('Please describe the academic ground or marks discrepancy.', 'warning');
                      return;
                    }
                    submitRevaluationRequest(revalExamId, revalSubject, revalReason.trim());
                    setRevalExamId(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Lodge Revaluation Request
                </button>
              }
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Subject / Paper</label>
                  <input
                    type="text"
                    value={revalSubject}
                    onChange={(e) => setRevalSubject(e.target.value)}
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Academic Ground / Discrepancy *</label>
                  <textarea
                    rows={3}
                    value={revalReason}
                    onChange={(e) => setRevalReason(e.target.value)}
                    placeholder="Describe totalling mismatch, missing internal marks, or grade discrepancy"
                    className="w-full rounded-md border border-[#CBD5E1] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>
            </ModalDialog>
          )}
        </div>
      )}

      {/* SECTION: PAYMENTS & RECEIPTS */}
      {activeSection === 'payments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
              <div className="text-xs text-[#64748B]">Settled</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F294A]">
                INR {verifiedPaymentsTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
              <div className="text-xs text-[#64748B]">Pending confirmation</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#92400E]">
                INR {pendingPaymentsTotal.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
              <div className="text-xs text-[#64748B]">Failed attempts</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#991B1B]">{failedPaymentCount}</div>
            </div>
            <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-3">
              <div className="text-xs text-[#64748B]">Refunded</div>
              <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#0F294A]">{refundedPaymentCount}</div>
            </div>
          </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <AdaptiveCollectionBar
            title="Payment Receipts & Refund Requests"
            subtitle="Verified gateway transactions with idempotent duplicate-charge protection"
            totalCount={myPayments.length}
            filteredCount={filteredPayments.length}
            viewPref={payViewPref}
            resolvedView={resolvedPayView}
            onViewPrefChange={(pref) => {
              setPayViewPref(pref);
              setPayPage(1);
            }}
            searchQuery={paySearch}
            onSearchChange={(val) => {
              setPaySearch(val);
              setPayPage(1);
            }}
            searchPlaceholder="Search transaction ID, gateway reference, purpose, or payment mode..."
            statusFilter={payStatusFilter}
            onStatusFilterChange={(val) => {
              setPayStatusFilter(val);
              setPayPage(1);
            }}
            statusOptions={[
              { value: 'ALL', label: 'All Payment Statuses' },
              { value: 'Verified', label: 'Verified' },
              { value: 'Pending', label: 'Pending' },
              { value: 'Failed', label: 'Failed' },
              { value: 'Refunded', label: 'Refunded' },
            ]}
            hasActiveFilters={Boolean(paySearch.trim()) || payStatusFilter !== 'ALL'}
            onResetFilters={() => {
              setPaySearch('');
              setPayStatusFilter('ALL');
              setPayPage(1);
            }}
          />

          {filteredPayments.length === 0 ? (
            <div className="p-10 text-center text-xs sm:text-sm text-[#64748B]">
              No payment transactions match your current search or filters.
            </div>
          ) : resolvedPayView === 'cards' ? (
            <div className="p-4 sm:p-6 bg-[#F8FAFC]/50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pagedPayments.map((pay) => (
                  <article
                    key={pay.id}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-4 sm:p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-9 h-9 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center shrink-0">
                            <Receipt className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#0F172A]">{pay.purpose}</div>
                            <div className="text-xs font-mono text-[#64748B] truncate mt-0.5">{pay.id}</div>
                          </div>
                        </div>
                        <StatusText status={pay.status} />
                      </div>

                      <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#E2E8F0] text-xs">
                        <div>
                          <div className="text-[#64748B]">Amount Paid</div>
                          <div className="font-mono tabular-nums text-base font-bold text-[#0F294A] mt-0.5">
                            INR {pay.amount.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#64748B]">Gateway & Mode</div>
                          <div className="font-mono text-[#334155] truncate mt-1">
                            {pay.method} · {pay.gatewayRef}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>Recorded {formatDateTimeDDMMYYYY(pay.createdAt)}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#0F766E] font-semibold">
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>
                            AY {formatSessionShort(pay.sessionId ?? 'SES-2026-27')}
                            {pay.feeVersion ? ` · Rate-Locked ${pay.feeVersion}` : ''}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintReceipt(pay)}
                        className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>View Receipt</span>
                      </button>
                      {pay.status !== 'Refunded' && (
                        <button
                          type="button"
                          onClick={() => {
                            setRefundTxnId(pay.id);
                            setRefundReason('');
                          }}
                          className="flex-1 sm:flex-initial min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#C2571A] border border-[#FED7AA] bg-[#FFF7ED] rounded-md hover:bg-[#FFEDD5] cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Request Refund</span>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                    <th className="py-3 px-4">Transaction ID</th>
                    <th className="py-3 px-4">Purpose</th>
                    <th className="py-3 px-4">Gateway Ref</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {pagedPayments.map((pay) => (
                    <tr key={pay.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0F294A] whitespace-nowrap">
                        {pay.id}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#0F172A]">
                        <div>{pay.purpose}</div>
                        <div className="text-[11px] font-mono text-[#0F766E]">
                          AY {formatSessionShort(pay.sessionId ?? 'SES-2026-27')}
                          {pay.feeVersion ? ` · Rate-Locked ${pay.feeVersion}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#64748B] whitespace-nowrap">
                        <div>{pay.gatewayRef}</div>
                        <div className="text-[10px]">{formatDateDDMMYYYY(pay.createdAt)}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                        INR {pay.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={pay.status} />
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setPrintReceipt(pay)}
                          className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] cursor-pointer"
                        >
                          Receipt
                        </button>
                        {pay.status !== 'Refunded' && (
                          <button
                            type="button"
                            onClick={() => {
                              setRefundTxnId(pay.id);
                              setRefundReason('');
                            }}
                            className="min-h-[34px] px-3 py-1 text-xs font-medium text-[#C2571A] hover:underline cursor-pointer"
                          >
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar
            currentPage={safePayPage}
            totalItems={filteredPayments.length}
            pageSize={payPageSize}
            onPageChange={setPayPage}
          />

          {refundTxnId && (
            <ModalDialog
              title={`Fee Refund Request — ${refundTxnId}`}
              subtitle="Routed to Finance Officer exception & reconciliation queue"
              onClose={() => setRefundTxnId(null)}
              maxWidthClass="max-w-lg"
              closeLabel="Close"
              footerActions={
                <button
                  type="button"
                  onClick={() => {
                    if (!refundReason.trim()) {
                      notify('Please provide a reason for the refund request.', 'warning');
                      return;
                    }
                    createRefundRequest(refundTxnId, refundReason.trim());
                    setRefundTxnId(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Submit to Finance Officer
                </button>
              }
            >
              <div className="p-5 sm:p-6 space-y-3">
                <label className="block text-xs font-semibold text-[#0F172A]">Refund Justification *</label>
                <textarea
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Provide reason (e.g. duplicate bank debit or approved seat withdrawal)"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm"
                />
                <p className="text-[11px] text-[#64748B]">
                  All refund claims are verified against gateway settlement logs before disbursement.
                </p>
              </div>
            </ModalDialog>
          )}
        </div>
        </div>
      )}

      {/* SECTION: GRIEVANCES & HELPDESK */}
      {activeSection === 'grievances' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#0F294A]">
              <div className="w-9 h-9 rounded-md bg-[#FFF7ED] text-[#C2571A] flex items-center justify-center shrink-0">
                <MessageSquarePlus className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold">Raise Helpdesk Ticket</h2>
                <p className="text-[11px] text-[#64748B]">Tracked with automated SLA routing</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">University</label>
                <select
                  value={grievanceForm.universityId}
                  onChange={(e) => {
                    const universityId = e.target.value;
                    const college = state.colleges.find((item) => item.universityId === universityId && item.active);
                    setGrievanceForm({ ...grievanceForm, universityId, collegeId: college?.id ?? '' });
                  }}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                >
                  {state.universities.filter((item) => item.active).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">College</label>
                <select
                  value={grievanceForm.collegeId}
                  onChange={(e) => setGrievanceForm({ ...grievanceForm, collegeId: e.target.value })}
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                >
                  {state.colleges.filter((item) => item.universityId === grievanceForm.universityId && item.active).map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Category</label>
                <select
                  value={grievanceForm.category}
                  onChange={(e) =>
                    setGrievanceForm({
                      ...grievanceForm,
                      category: e.target.value as GrievanceTicket['category'],
                    })
                  }
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-xs"
                >
                  <option value="Admission">Admission</option>
                  <option value="Payment & Refund">Payment & Refund</option>
                  <option value="Document Verification">Document Verification</option>
                  <option value="Examination">Examination</option>
                  <option value="Registration">Registration</option>
                  <option value="Technical">Technical</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Subject *</label>
                <input
                  type="text"
                  value={grievanceForm.subject}
                  onChange={(e) => setGrievanceForm({ ...grievanceForm, subject: e.target.value })}
                  placeholder="Concise summary of your issue"
                  className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1">Detailed Description *</label>
                <textarea
                  rows={4}
                  value={grievanceForm.description}
                  onChange={(e) => setGrievanceForm({ ...grievanceForm, description: e.target.value })}
                  placeholder="Include application number, transaction ID, or deadline impact..."
                  className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!grievanceForm.universityId || !grievanceForm.collegeId) {
                    notify('Select the university and college this grievance belongs to.', 'warning');
                    return;
                  }
                  if (!grievanceForm.subject.trim() || !grievanceForm.description.trim()) {
                    notify('Enter both subject and description to log a grievance.', 'warning');
                    return;
                  }
                  createGrievanceTicket(grievanceForm);
                  setGrievanceForm({ ...grievanceForm, subject: '', description: '' });
                }}
                className="w-full min-h-[44px] py-2.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
              >
                Submit Grievance Ticket
              </button>
            </div>
          </div>

          <div className="lg:col-span-8 rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <AdaptiveCollectionBar
              title="My Grievance & SLA Tracker"
              subtitle="Live queue assignment, SLA timers, and resolution updates"
              totalCount={myGrievances.length}
              filteredCount={filteredGrievances.length}
              viewPref={grievViewPref}
              resolvedView={resolvedGrievView}
              onViewPrefChange={(pref) => {
                setGrievViewPref(pref);
                setGrievPage(1);
              }}
              searchQuery={grievSearch}
              onSearchChange={(val) => {
                setGrievSearch(val);
                setGrievPage(1);
              }}
              searchPlaceholder="Search ticket ID, subject, or description..."
              statusFilter={grievStatusFilter}
              onStatusFilterChange={(val) => {
                setGrievStatusFilter(val);
                setGrievPage(1);
              }}
              statusOptions={[
                { value: 'ALL', label: 'All Statuses' },
                { value: 'Open', label: 'Open' },
                { value: 'In Progress', label: 'In Progress' },
                { value: 'Escalated', label: 'Escalated' },
                { value: 'Resolved', label: 'Resolved' },
                { value: 'Closed', label: 'Closed' },
              ]}
              secondaryFilter={grievCategoryFilter}
              onSecondaryFilterChange={(val) => {
                setGrievCategoryFilter(val);
                setGrievPage(1);
              }}
              secondaryLabel="Category"
              secondaryOptions={[
                { value: 'ALL', label: 'All Categories' },
                { value: 'Admission', label: 'Admission' },
                { value: 'Payment & Refund', label: 'Payment & Refund' },
                { value: 'Document Verification', label: 'Document Verification' },
                { value: 'Examination', label: 'Examination' },
                { value: 'Registration', label: 'Registration' },
                { value: 'Technical', label: 'Technical' },
              ]}
              hasActiveFilters={
                Boolean(grievSearch.trim()) ||
                grievStatusFilter !== 'ALL' ||
                grievCategoryFilter !== 'ALL'
              }
              onResetFilters={() => {
                setGrievSearch('');
                setGrievStatusFilter('ALL');
                setGrievCategoryFilter('ALL');
                setGrievPage(1);
              }}
            />

            {filteredGrievances.length === 0 ? (
              <div className="p-10 text-center text-xs sm:text-sm text-[#64748B]">
                {myGrievances.length === 0
                  ? 'No grievances filed yet.'
                  : 'No grievance tickets match your active filters.'}
              </div>
            ) : resolvedGrievView === 'cards' ? (
              <div className="p-4 sm:p-5 bg-[#F8FAFC]/50 space-y-3.5">
                {pagedGrievances.map((g) => (
                  <article
                    key={g.id}
                    className="rounded-lg border border-[#E2E8F0] bg-white p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#0F294A]">
                        {g.id} · {g.category}
                      </span>
                      <StatusText status={g.status} />
                    </div>
                    <h4 className="text-sm font-bold text-[#0F172A]">{g.subject}</h4>
                    <p className="text-xs text-[#475569] leading-relaxed">{g.description}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#64748B] pt-2 border-t border-[#E2E8F0]">
                      <span>Queue: {g.assignedQueue.replace(/_/g, ' ')}</span>
                      <span>Priority: {g.priority}</span>
                      <span
                        className={`inline-flex items-center gap-1 ${
                          g.slaHoursRemaining <= 12 ? 'text-[#B91C1C] font-semibold' : ''
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>SLA {g.slaHoursRemaining}h left</span>
                      </span>
                    </div>
                    {g.comments.filter((c) => !c.isInternal).length > 0 && (
                      <div className="pt-2 border-t border-[#E2E8F0] space-y-1.5">
                        {g.comments
                          .filter((c) => !c.isInternal)
                          .map((c) => (
                            <div key={c.id} className="text-xs text-[#334155] bg-[#F8FAFC] px-3 py-2 rounded">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] mb-0.5">
                                <strong className="text-[#0F294A]">{c.authorName}</strong>
                                <span className="font-mono">{formatDateTimeDDMMYYYY(c.createdAt)}</span>
                              </div>
                              <div>{c.message}</div>
                            </div>
                          ))}
                      </div>
                    )}
                    <StudentTicketActions
                      ticket={g}
                      universities={state.universities}
                      colleges={state.colleges}
                      onComment={(message) => updateGrievanceTicket(g.id, {}, message)}
                      onFeedback={(rating, comment, action) =>
                        submitGrievanceFeedback(g.id, rating, comment, action)
                      }
                    />
                  </article>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                      <th className="py-3 px-4">Ticket ID</th>
                      <th className="py-3 px-4">Subject & Category</th>
                      <th className="py-3 px-4">Queue</th>
                      <th className="py-3 px-4">Priority / SLA</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {pagedGrievances.map((g) => (
                      <tr key={g.id} className="hover:bg-[#F8FAFC]">
                        <td className="py-3 px-4 font-mono font-semibold text-[#0F294A] whitespace-nowrap">
                          {g.id}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#0F172A]">{g.subject}</div>
                          <div className="text-[11px] text-[#64748B]">{g.category}</div>
                        </td>
                        <td className="py-3 px-4 text-[#475569] whitespace-nowrap">
                          {g.assignedQueue.replace(/_/g, ' ')}
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap">
                          <div>{g.priority}</div>
                          <div className={g.slaHoursRemaining <= 12 ? 'text-[#B91C1C] font-semibold' : 'text-[#64748B]'}>
                            {g.slaHoursRemaining}h left
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusText status={g.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <PaginationBar
              currentPage={safeGrievPage}
              totalItems={filteredGrievances.length}
              pageSize={grievPageSize}
              onPageChange={setGrievPage}
            />
          </div>
        </div>
      )}

      {/* SECTION: STUDENT PROFILE & ACCOUNT SECURITY (SRS 4.1) */}
      {activeSection === 'profile' && (
        <div className="space-y-6">
          {/* Lifelong 12-Digit APAAR ID + Academic Bank of Credits + DigiLocker Vault */}
          <ApaarIdentityCard
            student={studentProfile}
            editable
            onSyncApaar={(customId) => syncStudentApaarDigiLocker(studentProfile.id, customId)}
          />

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-start gap-3.5">
                <StudentAvatar
                  student={studentProfile}
                  applications={allMyApplications}
                  size="xl"
                  shape="rounded"
                />
                <div>
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    Student Personal, Address &amp; Academic Profile
                  </h2>
                  <p className="text-xs text-[#475569] mt-0.5 font-mono tabular-nums">
                    APAAR: {studentProfile.apaarId ?? 'Pending'} · ID: {studentProfile.id} · ABC: {studentProfile.abcId} · Aadhaar: XXXX-XXXX-{studentProfile.aadhaarLast4}
                  </p>
                  <p className="text-[11px] font-mono text-[#0F766E] mt-0.5 font-semibold">
                    Academic Standing: {studentProfile.currentYearOrSemester ?? 'Semester I'} · {studentProfile.cohortType ?? 'Fresh Intake'} · Session {formatSessionShort(studentProfile.currentSessionId ?? 'SES-2026-27')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="text-right">
                  <div className="text-[11px] text-[#64748B]">Account Status</div>
                  <StatusText status={currentUser?.active === false ? 'Rejected' : 'Active'} />
                </div>
                <div className="text-right pl-3 border-l border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">OTP Verification</div>
                  <StatusText status={currentUser?.otpVerified === false ? 'Pending' : 'Verified'} />
                </div>
                <div className="text-right pl-3 border-l border-[#E2E8F0]">
                  <div className="text-[11px] text-[#64748B]">Last Login</div>
                  <div className="font-mono font-semibold text-[#0F172A] tabular-nums">
                    {formatDateTimeDDMMYYYY(currentUser?.lastLogin ?? '2026-12-06T09:15:00Z')}
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Part Editable Profile Maintenance (Personal, Address, Academic) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* 1. Personal Details */}
              <div className="rounded-md border border-[#E2E8F0] p-4 space-y-3 bg-[#F8FAFC]/50">
                <h3 className="text-sm font-bold text-[#0F294A]">1. Personal &amp; Identity Details</h3>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Candidate Full Name (Verified)</label>
                  <input
                    type="text"
                    value={studentProfile.fullName}
                    disabled
                    className="w-full min-h-[40px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#64748B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Father / Guardian Name</label>
                  <input
                    type="text"
                    value={profileFather}
                    onChange={(e) => setProfileFather(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={profileDob}
                      onChange={(e) => setProfileDob(e.target.value)}
                      className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Gender</label>
                    <select
                      value={profileGender}
                      onChange={(e) => setProfileGender(e.target.value as typeof profileGender)}
                      className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                    >
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Reservation Category</label>
                  <select
                    value={profileCategory}
                    onChange={(e) => setProfileCategory(e.target.value as typeof profileCategory)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!profileFather.trim()) {
                      notify('Father / Guardian name is required.', 'warning');
                      return;
                    }
                    updateStudentProfile(studentProfile.id, {
                      fatherName: profileFather.trim(),
                      dob: profileDob,
                      gender: profileGender,
                      category: profileCategory,
                    });
                  }}
                  className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Save Personal Details
                </button>
              </div>

              {/* 2. Address & Contact Details */}
              <div className="rounded-md border border-[#E2E8F0] p-4 space-y-3 bg-[#F8FAFC]/50">
                <h3 className="text-sm font-bold text-[#0F294A]">2. Address &amp; Contact Details</h3>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Registered Email (OTP Verified)</label>
                  <input
                    type="email"
                    value={studentProfile.email}
                    disabled
                    className="w-full min-h-[40px] rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#64748B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Mobile Number (OTP Alerts)</label>
                  <input
                    type="tel"
                    value={profileMobile}
                    onChange={(e) => setProfileMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">District</label>
                  <input
                    type="text"
                    value={profileDistrict}
                    onChange={(e) => setProfileDistrict(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Correspondence Address</label>
                  <input
                    type="text"
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const cleanedMobile = profileMobile.trim();
                    if (!cleanedMobile || cleanedMobile.replace(/\D/g, '').length < 10) {
                      notify('Please enter a valid 10-digit mobile number before saving.', 'warning');
                      return;
                    }
                    updateStudentProfile(studentProfile.id, {
                      mobile: cleanedMobile,
                      district: profileDistrict.trim() || studentProfile.district,
                      address: profileAddress.trim() || studentProfile.address,
                    });
                  }}
                  className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Save Address &amp; Contact
                </button>
              </div>

              {/* 3. Academic Profile Details */}
              <div className="rounded-md border border-[#E2E8F0] p-4 space-y-3 bg-[#F8FAFC]/50">
                <h3 className="text-sm font-bold text-[#0F294A]">3. Academic Qualification Details</h3>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Qualifying Examination</label>
                  <input
                    type="text"
                    value={profileQualExam}
                    onChange={(e) => setProfileQualExam(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Board / Qualifying University</label>
                  <input
                    type="text"
                    value={profileBoard}
                    onChange={(e) => setProfileBoard(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Stream</label>
                    <input
                      type="text"
                      value={profileStream}
                      onChange={(e) => setProfileStream(e.target.value)}
                      className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Marks %</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="100"
                      value={profileMarks}
                      onChange={(e) => setProfileMarks(e.target.value)}
                      className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#0F172A] mb-1">Year</label>
                    <input
                      type="number"
                      min="2005"
                      max="2027"
                      value={profilePassingYear}
                      onChange={(e) => setProfilePassingYear(e.target.value)}
                      className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-2 py-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0F172A] mb-1">Subjects Studied (Comma-Separated)</label>
                  <input
                    type="text"
                    value={profileSubjectsText}
                    onChange={(e) => setProfileSubjectsText(e.target.value)}
                    className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const marksNum = Number(profileMarks);
                    if (Number.isNaN(marksNum) || marksNum <= 0 || marksNum > 100) {
                      notify('Enter a valid percentage between 1 and 100.', 'warning');
                      return;
                    }
                    const subjectsArr = profileSubjectsText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    updateStudentProfile(studentProfile.id, {
                      qualifyingExam: profileQualExam.trim() || studentProfile.qualifyingExam,
                      boardOrUniversity: profileBoard.trim() || studentProfile.boardOrUniversity,
                      passingYear: Number(profilePassingYear) || studentProfile.passingYear,
                      stream: profileStream.trim() || studentProfile.stream,
                      percentageMarks: marksNum,
                      subjectsStudied: subjectsArr.length > 0 ? subjectsArr : studentProfile.subjectsStudied,
                    });
                  }}
                  className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                >
                  Save Academic Profile
                </button>
              </div>
            </div>

            {/* Password Reset, Account Recovery & Authentication Audit Trail */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-5 rounded-md border border-[#E2E8F0] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#0F294A]">Password Reset &amp; Account Recovery</h3>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Verify your identity via Mobile or Email OTP to reset your portal password and log the recovery event.
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Mobile', 'Email', 'Mobile & Email'] as const).map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setRecoveryChannel(ch)}
                      className={`min-h-[34px] px-2 py-1 text-[11px] font-semibold rounded border cursor-pointer ${
                        recoveryChannel === ch
                          ? 'bg-[#0F294A] text-white border-[#0F294A]'
                          : 'bg-white text-[#475569] border-[#CBD5E1]'
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>

                {!recoveryOtpSent ? (
                  <button
                    type="button"
                    onClick={() => {
                      setRecoveryOtpSent(true);
                      notify(`Recovery OTP sent via ${recoveryChannel} (Demo: 619402).`, 'info');
                    }}
                    className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                  >
                    Send {recoveryChannel} Recovery OTP
                  </button>
                ) : (
                  <div className="space-y-2.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] p-3">
                    <div className="text-[11px] font-semibold text-[#15803D]">
                      OTP dispatched via {recoveryChannel} (Demo: 619402)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={recoveryOtpCode}
                        onChange={(e) => setRecoveryOtpCode(e.target.value)}
                        placeholder="6-digit OTP"
                        className="min-h-[38px] rounded border border-[#86EFAC] bg-white px-2.5 py-1.5 text-xs font-mono"
                      />
                      <input
                        type="password"
                        value={recoveryNewPass}
                        onChange={(e) => setRecoveryNewPass(e.target.value)}
                        placeholder="New password (8+ chars)"
                        className="min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (recoveryOtpCode.trim().length !== 6 || recoveryNewPass.length < 8) {
                          notify('Enter 6-digit OTP and a new password of at least 8 characters.', 'warning');
                          return;
                        }
                        resetAccountPassword(studentProfile.email, recoveryChannel);
                        setRecoveryOtpSent(false);
                        setRecoveryNewPass('');
                      }}
                      className="w-full min-h-[38px] px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                    >
                      Confirm OTP &amp; Update Password
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-7 rounded-md border border-[#E2E8F0] overflow-hidden flex flex-col">
                <div className="px-4 py-3 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-[#C2571A]" />
                    <span>Account Authentication &amp; Security Audit Events</span>
                  </h3>
                  <span className="font-mono text-[11px] text-[#64748B]">
                    {myAuthAuditEvents.length} recent events
                  </span>
                </div>
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                        <th className="py-2 px-3">Timestamp (UTC)</th>
                        <th className="py-2 px-3">Event</th>
                        <th className="py-2 px-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {myAuthAuditEvents.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-6 text-center text-[#64748B]">
                            Sign in, update profile, or reset password to record security audit events.
                          </td>
                        </tr>
                      ) : (
                        myAuthAuditEvents.map((ev) => (
                          <tr key={ev.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2 px-3 font-mono text-[11px] text-[#64748B] whitespace-nowrap">
                              {ev.timestamp.slice(0, 19).replace('T', ' ')}
                            </td>
                            <td className="py-2 px-3 font-mono text-[11px] font-semibold text-[#0F294A] whitespace-nowrap">
                              {ev.action}
                            </td>
                            <td className="py-2 px-3 text-[#334155]">{ev.details}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Application Detail Inspection Modal (Dual Close Controls) */}
      {liveInspectApp && (
        <ModalDialog
          title={`Application Details — ${liveInspectApp.id}`}
          subtitle={`Submitted ${formatDateDDMMYYYY(liveInspectApp.submittedAt)} · AY ${formatSessionShort(liveInspectApp.sessionId)}`}
          onClose={() => setInspectApp(null)}
          maxWidthClass="max-w-2xl"
          closeLabel="Close"
          footerActions={
            <>
              {liveInspectApp.status === 'merit_selected' && (
                <button
                  type="button"
                  onClick={() => {
                    confirmStudentAdmission(liveInspectApp.id, 'UPI');
                    setInspectApp(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                >
                  Confirm Admission Seat
                </button>
              )}
              {['submitted', 'under_scrutiny', 'correction_required'].includes(liveInspectApp.status) && (
                <button
                  type="button"
                  onClick={() => {
                    setCorrectionAppId(liveInspectApp.id);
                    setCorrectionMarks(String(liveInspectApp.percentageMarks));
                    setCorrectionNote('');
                    setInspectApp(null);
                  }}
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
                >
                  Open Correction Window
                </button>
              )}
            </>
          }
        >
          <div className="p-5 sm:p-6 space-y-5 text-xs">
            {(() => {
              const primaryCourse = state.courses.find(
                (c) => c.id === (liveInspectApp.allottedCourseId ?? liveInspectApp.preferences[0]?.courseId)
              );
              return (
                <KeyDetailHighlights
                  compact
                  dateLabel="Submission Date"
                  dateValue={formatDateDDMMYYYY(liveInspectApp.submittedAt)}
                  deadlineValue={formatDateDDMMYYYY('2026-12-20')}
                  subjectLabel="Subjects Studied"
                  subjects={liveInspectApp.subjectsStudied}
                  feeItems={[
                    { label: 'Application Fee', amount: liveInspectApp.applicationFee, status: liveInspectApp.paymentStatus },
                    ...(primaryCourse ? [{ label: 'Course Admission Fee', amount: primaryCourse.admissionFee }] : []),
                  ]}
                  meritLabel="Qualifying Percentage"
                  meritValue={`${liveInspectApp.percentageMarks.toFixed(1)}% (${liveInspectApp.stream})`}
                />
              );
            })()}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-[#E2E8F0]">
              <div>
                <div className="text-[#64748B]">Lifecycle Status</div>
                <div className="mt-1">
                  <StatusText status={liveInspectApp.status} />
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Payment Status</div>
                <div className="mt-1">
                  <StatusText status={liveInspectApp.paymentStatus} />
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Qualifying Marks</div>
                <div className="mt-1 font-mono font-bold text-[#0F294A] tabular-nums">
                  {liveInspectApp.percentageMarks.toFixed(1)}% ({liveInspectApp.stream})
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Application Fee</div>
                <div className="mt-1 font-mono font-bold text-[#0F294A] tabular-nums">
                  INR {liveInspectApp.applicationFee.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#0F294A] mb-2">Institution & Course Preferences</h4>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                {liveInspectApp.preferences.map((pref) => {
                  const crs = state.courses.find((c) => c.id === pref.courseId);
                  const col = state.colleges.find((c) => c.id === pref.collegeId);
                  const uni = state.universities.find((u) => u.id === pref.universityId);
                  return (
                    <div key={pref.rank} className="p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[#0F172A]">
                          #{pref.rank} · {crs?.name ?? pref.courseId}
                        </div>
                        <div className="text-[#64748B]">
                          {col?.name} · {uni?.name}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-[#475569]">{pref.subjectCombination}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#0F294A] mb-2">
                Document Verification Status ({liveInspectApp.documents.length})
              </h4>
              <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-md">
                {liveInspectApp.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className={`px-3.5 py-3 space-y-2 ${doc.verified === 'Rejected' ? 'bg-[#FEF2F2]/70' : 'bg-white'}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-[#0F172A]">{doc.docType}</span>
                          <span className="text-[#CBD5E1]">·</span>
                          <StatusText status={doc.verified} />
                          {doc.reuploadedAt && doc.verified === 'Pending' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F294A]">
                              <RefreshCw className="w-3 h-3" />
                              Re-uploaded
                            </span>
                          )}
                        </div>
                        <div className="text-[#64748B] font-mono text-[11px] mt-0.5 truncate">
                          {doc.fileName} ({doc.sizeKb} KB) · Uploaded {doc.uploadedAt}
                        </div>
                      </div>
                      {doc.verified === 'Rejected' && (
                        <button
                          type="button"
                          onClick={() => openReuploadModal(liveInspectApp.id, doc)}
                          className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] cursor-pointer shrink-0"
                        >
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Re-upload</span>
                        </button>
                      )}
                    </div>
                    {doc.verified === 'Rejected' && doc.remarks && (
                      <div className="rounded bg-white border border-[#FECACA] px-2.5 py-1.5 text-[11px] text-[#991B1B]">
                        <strong>Rejection Reason:</strong> {doc.remarks}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {liveInspectApp.scrutinyRemarks && (
              <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 text-[#334155]">
                <strong className="text-[#0F294A]">Officer Scrutiny Remarks:</strong> {liveInspectApp.scrutinyRemarks}
              </div>
            )}
          </div>
        </ModalDialog>
      )}

      {/* Re-upload Rejected Document Modal (Dual Close Controls) */}
      {reuploadTarget && (
        <ModalDialog
          title={`Re-upload Rejected Document — ${reuploadTarget.doc.docType}`}
          subtitle={`Application ${reuploadTarget.appId} · Upload a clear PDF, JPG, or PNG file (max 2 MB)`}
          onClose={() => {
            setReuploadTarget(null);
            setReuploadFile(null);
            setReuploadNote('');
            setReuploadError('');
          }}
          maxWidthClass="max-w-lg"
          closeLabel="Close"
          footerActions={
            <button
              type="button"
              onClick={handleSubmitReupload}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Submit Replacement Document</span>
            </button>
          }
        >
          <div className="p-5 sm:p-6 space-y-4 text-xs">
            <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-1 text-[#991B1B]">
              <div className="font-bold flex items-center gap-1.5">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>Officer Rejection Reason</span>
              </div>
              <p className="leading-relaxed">
                {reuploadTarget.doc.remarks || 'Document did not pass officer verification. Upload a clear replacement copy.'}
              </p>
              <div className="font-mono text-[11px] text-[#7F1D1D] pt-0.5">
                Previous File: {reuploadTarget.doc.fileName} ({reuploadTarget.doc.sizeKb} KB)
              </div>
            </div>

            {reuploadError && (
              <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[#991B1B] font-medium">
                {reuploadError}
              </div>
            )}

            <div className="rounded-md border border-dashed border-[#94A3B8] bg-[#F8FAFC] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[#0F294A]">Select Replacement File *</div>
                  <div className="text-[11px] text-[#64748B]">Accepted: PDF, JPG, PNG · Max 2 MB (SRS TC-013)</div>
                </div>
                <button
                  type="button"
                  onClick={attachSampleReplacementDoc}
                  className="min-h-[36px] px-3 py-1.5 text-[11px] font-semibold text-[#0F294A] border border-[#0F294A] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                >
                  Fetch Verified DigiLocker Copy
                </button>
              </div>

              <label className="min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer">
                <FileUp className="w-4 h-4 text-[#C2571A]" />
                <span>{reuploadFile ? 'Choose a Different File' : 'Choose PDF / JPG / PNG from Device'}</span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => handleReuploadFilePick(e.target.files?.[0] ?? null)}
                />
              </label>

              {reuploadFile && (
                <div className="rounded bg-[#F0FDF4] border border-[#15803D]/30 px-3 py-2 flex items-center justify-between gap-2 text-[#166534]">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span className="font-mono font-semibold truncate">{reuploadFile.fileName}</span>
                  </div>
                  <span className="font-mono shrink-0">{reuploadFile.sizeKb} KB</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                Note to Verification Officer (Optional)
              </label>
              <textarea
                rows={2}
                value={reuploadNote}
                onChange={(e) => setReuploadNote(e.target.value)}
                placeholder="e.g. Uploaded full-page uncropped board marksheet with visible seal from DigiLocker."
                className="w-full rounded-md border border-[#CBD5E1] px-3 py-2 text-xs"
              />
            </div>
          </div>
        </ModalDialog>
      )}

      {/* Printable Modals */}
      {printReg && (
        <RegistrationSlipModal
          registration={printReg}
          student={studentProfile}
          university={state.universities.find((u) => u.id === printReg.universityId)}
          college={state.colleges.find((c) => c.id === printReg.collegeId)}
          course={state.courses.find((c) => c.id === printReg.courseId)}
          onClose={() => setPrintReg(null)}
        />
      )}
      {printAdmit && (
        <AdmitCardModal
          examApp={printAdmit}
          student={studentProfile}
          university={state.universities.find((u) => u.id === printAdmit.universityId)}
          college={state.colleges.find((c) => c.id === printAdmit.collegeId)}
          course={state.courses.find((c) => c.id === printAdmit.courseId)}
          onClose={() => setPrintAdmit(null)}
        />
      )}
      {printMarksheet && (
        <MarksheetModal
          examApp={printMarksheet}
          student={studentProfile}
          university={state.universities.find((u) => u.id === printMarksheet.universityId)}
          college={state.colleges.find((c) => c.id === printMarksheet.collegeId)}
          course={state.courses.find((c) => c.id === printMarksheet.courseId)}
          onClose={() => setPrintMarksheet(null)}
        />
      )}
      {printReceipt && (
        <ReceiptModal
          payment={printReceipt}
          university={state.universities.find((u) => u.id === printReceipt.universityId)}
          onClose={() => setPrintReceipt(null)}
        />
      )}
      {printAck && (
        <ApplicationAcknowledgementModal
          application={printAck}
          student={studentProfile}
          university={state.universities.find(
            (u) => u.id === (printAck.allottedUniversityId ?? printAck.preferences[0]?.universityId)
          )}
          college={state.colleges.find(
            (c) => c.id === (printAck.allottedCollegeId ?? printAck.preferences[0]?.collegeId)
          )}
          course={state.courses.find(
            (c) => c.id === (printAck.allottedCourseId ?? printAck.preferences[0]?.courseId)
          )}
          payment={state.payments.find((p) => p.referenceId === printAck.id)}
          onClose={() => setPrintAck(null)}
        />
      )}
    </div>
  );
};
