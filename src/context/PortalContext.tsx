import React, { createContext, useContext, useEffect, useState } from 'react';
import { buildDefaultAdmissionSteps, SEED_PORTAL_STATE } from '../data/seedData';
import { getNextSemesterLabel, getNextSessionId } from '../data/annualLifecycleSeed';
import { getDefaultStudentPhoto } from '../utils/studentPhotos';
import {
  DEFAULT_GRIEVANCE_SLA_POLICIES,
  getNextEscalationTier,
  getSlaDaysForTier,
  getTierFromEscalationLevel,
  isSlaCompliant,
} from '../utils/grievanceSla';
import {
  AcademicSession,
  AdmissionApplication,
  AdmissionDecisionReport,
  AnnualFeeSchedule,
  AnnualSeatRevision,
  ApplicationStatus,
  AuditLogEntry,
  BulkStudentImportRow,
  CategoryCutoffMarks,
  CategorySeatMatrix,
  College,
  Course,
  EligibilityRule,
  ExamApplication,
  ExamDecisionReport,
  GrievanceDecisionReport,
  GrievanceSlaPolicy,
  GrievanceTicket,
  Language,
  MasterChangeRequest,
  MeritList,
  NoticeCircular,
  PaymentTransaction,
  PortalNotification,
  PortalState,
  RefundRequest,
  RoleId,
  StudentProfile,
  StudentProgressionRecord,
  StudentRegistration,
  University,
  UserAccount,
} from '../types/portal';

const STORAGE_KEY = 'state_chancellor_portal_v6';

interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  text: string;
}

interface BulkImportSummary {
  importedCount: number;
  skippedCount: number;
  createdStudentIds: string[];
}

interface PortalContextValue {
  state: PortalState;
  currentUser: UserAccount | null;
  language: Language;
  setLanguage: (lang: Language) => void;
  selectedSessionId: string;
  setSelectedSessionId: (sessionId: string) => void;
  toast: ToastMessage | null;
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  loginAsRole: (role: RoleId) => void;
  loginByEmail: (
    identifier: string,
    otpChannel?: 'Mobile' | 'Email' | 'Mobile & Email' | 'Password + CAPTCHA'
  ) => { ok: boolean; error?: string };
  resetAccountPassword: (
    identifier: string,
    otpChannel: 'Mobile' | 'Email' | 'Mobile & Email'
  ) => { ok: boolean; error?: string; accountName?: string; email?: string; username?: string };
  registerStudentAccount: (input: {
    fullName: string;
    username?: string;
    apaarId?: string;
    fatherName: string;
    dob?: string;
    gender?: StudentProfile['gender'];
    aadhaarLast4?: string;
    email: string;
    mobile: string;
    district?: string;
    address?: string;
    category: StudentProfile['category'];
    qualifyingExam?: string;
    stream: string;
    percentageMarks: number;
    boardOrUniversity: string;
    otpChannel?: 'Mobile' | 'Email' | 'Mobile & Email';
  }) => UserAccount;
  syncStudentApaarDigiLocker: (studentId: string, customApaarId?: string) => void;
  updateStudentProfile: (
    studentId: string,
    updates: Partial<
      Pick<
        StudentProfile,
        | 'fullName'
        | 'fatherName'
        | 'dob'
        | 'gender'
        | 'category'
        | 'mobile'
        | 'address'
        | 'district'
        | 'apaarId'
        | 'qualifyingExam'
        | 'boardOrUniversity'
        | 'passingYear'
        | 'stream'
        | 'percentageMarks'
        | 'subjectsStudied'
        | 'email'
        | 'emailVerified'
        | 'mobileVerified'
      >
    >
  ) => void;
  logout: () => void;
  resetDemoData: () => void;
  submitApplication: (app: Omit<AdmissionApplication, 'id' | 'submittedAt' | 'correctionHistory'>) => {
    application: AdmissionApplication;
    payment: PaymentTransaction;
  };
  applyCorrectionToApplication: (appId: string, field: string, note: string, updatedMarks?: number) => void;
  verifyApplicationDocument: (
    appId: string,
    docId: string,
    decision: 'Verified' | 'Rejected',
    reason?: string
  ) => void;
  verifyAllApplicationDocuments: (appId: string) => number;
  reuploadRejectedDocument: (
    appId: string,
    docId: string,
    replacement: { fileName: string; mimeType: string; sizeKb: number; previewBase64?: string },
    studentNote?: string
  ) => void;
  updateApplicationScrutiny: (
    appId: string,
    status: ApplicationStatus,
    remarks: string,
    decisionReport?: AdmissionDecisionReport
  ) => void;
  bulkUpdateApplicationScrutiny: (appIds: string[], status: ApplicationStatus, remarks: string) => number;
  saveAdmissionDecisionReport: (appId: string, report: AdmissionDecisionReport) => void;
  generateMeritList: (courseId: string, listType: 'Provisional' | 'Final') => MeritList | null;
  publishMeritList: (meritListId: string) => void;
  confirmStudentAdmission: (
    appId: string,
    method: PaymentTransaction['method'],
    options?: { autoIssuePrn?: boolean }
  ) => StudentRegistration | null;
  approveAndGenerateRegistration: (appId: string) => StudentRegistration | null;
  bulkApproveRegistrations: (appIds: string[]) => number;
  submitExamForm: (input: {
    registration: StudentRegistration;
    semester: string;
    attendancePercent: number;
    method: PaymentTransaction['method'];
    subjects?: string[];
  }) => ExamApplication;
  submitRevaluationRequest: (examAppId: string, subject: string, reason: string) => void;
  updateExamApplication: (
    examAppId: string,
    updates: Partial<ExamApplication>,
    auditAction: string,
    auditDetails: string
  ) => void;
  bulkIssueAdmitCards: (examAppIds: string[]) => number;
  saveExamDecisionReport: (examAppId: string, report: ExamDecisionReport) => void;
  reconcilePayment: (paymentId: string, newStatus: PaymentTransaction['status']) => void;
  bulkReconcilePayments: (paymentIds: string[], newStatus: PaymentTransaction['status']) => number;
  simulateDuplicateCallback: (paymentId: string) => void;
  processRefundRequest: (refundId: string, decision: 'Approved' | 'Rejected' | 'Processed') => void;
  createRefundRequest: (paymentId: string, reason: string) => void;
  createGrievanceTicket: (input: {
    universityId: string;
    collegeId: string;
    category: GrievanceTicket['category'];
    subject: string;
    description: string;
    priority?: GrievanceTicket['priority'];
    studentId?: string;
    studentName?: string;
    sessionId?: string;
    attachmentName?: string;
  }) => GrievanceTicket;
  updateGrievanceTicket: (
    ticketId: string,
    updates: Partial<GrievanceTicket>,
    commentText?: string,
    isInternal?: boolean
  ) => void;
  escalateGrievanceTicket: (ticketId: string, reason: string, auto?: boolean) => void;
  autoEscalateOverdueGrievances: () => number;
  submitGrievanceFeedback: (
    ticketId: string,
    rating: number,
    comment: string,
    action: 'close' | 'reopen'
  ) => void;
  updateGrievanceSlaPolicy: (
    category: GrievanceTicket['category'],
    updates: Partial<Pick<GrievanceSlaPolicy, 'collegeDays' | 'universityDays' | 'stateDays'>>
  ) => void;
  bulkUpdateGrievances: (
    ticketIds: string[],
    updates: Partial<GrievanceTicket>,
    commentText?: string
  ) => number;
  saveGrievanceDecisionReport: (ticketId: string, report: GrievanceDecisionReport) => void;
  publishNotice: (notice: Omit<NoticeCircular, 'id' | 'publishedAt' | 'publishedBy' | 'active'>) => void;
  addInstitutionRecord: (
    type: 'university' | 'college' | 'course',
    record: University | College | Course
  ) => void;
  updateUniversity: (universityId: string, updates: Partial<University>) => void;
  updateCollege: (collegeId: string, updates: Partial<College>) => void;
  upsertAcademicSession: (session: AcademicSession) => void;
  updateCourse: (courseId: string, updates: Partial<Course>) => void;
  saveEligibilityRule: (
    rule: Omit<EligibilityRule, 'id' | 'version' | 'history' | 'updatedBy'> & { id?: string; version?: string },
    changeNote: string
  ) => void;
  submitMasterChangeRequest: (
    req: Omit<MasterChangeRequest, 'id' | 'requestedBy' | 'requestedRole' | 'requestedAt' | 'status'>
  ) => void;
  reviewMasterChangeRequest: (
    reqId: string,
    decision: 'Approved' | 'Rejected',
    remarks: string
  ) => void;
  toggleUserStatus: (userId: string) => void;
  bulkImportStudents: (rows: BulkStudentImportRow[]) => BulkImportSummary;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (notificationId: string) => void;
  getVisibleNotifications: () => PortalNotification[];
  getCourseSeatsForSession: (
    courseId: string,
    sessionId?: string
  ) => {
    totalSeats: number;
    categorySeats: CategorySeatMatrix;
    version: string;
    regulatoryRef?: string;
    effectiveDate?: string;
  };
  getCourseFeeForSession: (courseId: string, sessionId?: string) => AnnualFeeSchedule;
  promoteStudent: (
    progressionOrExamId: string,
    targetSessionId?: string
  ) => StudentProgressionRecord | null;
  bulkPromoteStudents: (ids: string[], targetSessionId?: string) => number;
  payPromotionFee: (progressionId: string, method: PaymentTransaction['method']) => void;
  reviseAnnualSeatIntake: (input: {
    courseId: string;
    sessionId: string;
    categorySeats: CategorySeatMatrix;
    regulatoryRef: string;
    remarks: string;
  }) => AnnualSeatRevision | null;
  reviseAnnualFeeSchedule: (input: {
    courseId: string;
    sessionId: string;
    applicationFee: number;
    tuitionFee: number;
    admissionFee: number;
    examFee: number;
    developmentFee: number;
    changeNote: string;
  }) => AnnualFeeSchedule | null;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function nextSeqFromIds(ids: string[], fallbackStart: number): number {
  let max = fallbackStart - 1;
  for (const id of ids) {
    const match = id.match(/(\d+)(?!.*\d)/);
    if (match) {
      const n = Number(match[1]);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return max + 1;
}

function loadInitialState(): PortalState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PortalState>;
      if (parsed && Array.isArray(parsed.universities) && Array.isArray(parsed.applications)) {
        const seedUsernameById = new Map(SEED_PORTAL_STATE.users.map((u) => [u.id, u.username]));
        const seedUniById = new Map(SEED_PORTAL_STATE.universities.map((u) => [u.id, u]));
        const seedColById = new Map(SEED_PORTAL_STATE.colleges.map((c) => [c.id, c]));
        const seedCrsById = new Map(SEED_PORTAL_STATE.courses.map((c) => [c.id, c]));
        const seedStuById = new Map(SEED_PORTAL_STATE.students.map((s) => [s.id, s]));

        const mergedUniversities = parsed.universities.map((u) => {
          const seedU = seedUniById.get(u.id);
          const merged = {
            ...(seedU ?? {}),
            ...u,
            admissionSteps:
              u.admissionSteps && u.admissionSteps.length > 0
                ? u.admissionSteps
                : seedU?.admissionSteps ?? buildDefaultAdmissionSteps(u.id, 'cap'),
          };
          if (!seedU) return merged;
          return {
            ...merged,
            name: seedU.name,
            code: seedU.code,
            city: seedU.city,
            district: seedU.district,
            address: seedU.address,
            universityType: seedU.universityType,
            brandColor: seedU.brandColor,
            directoryBadge: seedU.directoryBadge,
            listedCollegeCount: seedU.listedCollegeCount,
            listedProgrammeCount: seedU.listedProgrammeCount,
            presenceLabel: seedU.presenceLabel,
            presenceNote: seedU.presenceNote,
            admissionsLabel: seedU.admissionsLabel,
            departmentsCount: seedU.departmentsCount,
            established: seedU.established,
            viceChancellor: seedU.viceChancellor,
          };
        });
        const parsedUniIds = new Set(mergedUniversities.map((u) => u.id));
        const universitiesWithDirectory = [
          ...mergedUniversities,
          ...SEED_PORTAL_STATE.universities.filter((u) => !parsedUniIds.has(u.id)),
        ];

        const parsedColIds = new Set((parsed.colleges ?? []).map((c) => c.id));
        const mergedColleges = [
          ...(parsed.colleges ?? []).map((c) => {
            const seedC = seedColById.get(c.id);
            const stepMode =
              c.institutionType === 'Junior College / School'
                ? 'school'
                : c.institutionType === 'Skill & Vocational Institute'
                  ? 'skill'
                  : 'cap';
            return {
              ...(seedC ?? {}),
              ...c,
              admissionSteps:
                c.admissionSteps && c.admissionSteps.length > 0
                  ? c.admissionSteps
                  : seedC?.admissionSteps ?? buildDefaultAdmissionSteps(c.id, stepMode),
            };
          }),
          ...SEED_PORTAL_STATE.colleges.filter((c) => !parsedColIds.has(c.id)),
        ];

        const parsedCrsIds = new Set((parsed.courses ?? []).map((c) => c.id));
        const mergedCourses = [
          ...(parsed.courses ?? []).map((c) => ({
            ...(seedCrsById.get(c.id) ?? {}),
            ...c,
          })),
          ...SEED_PORTAL_STATE.courses.filter((c) => !parsedCrsIds.has(c.id)),
        ];

        const mergedStudents = Array.isArray(parsed.students)
          ? parsed.students.map((s, idx) => {
              const seedStu = seedStuById.get(s.id);
              const fallbackApaar = `${String(4200 + ((idx * 173) % 5600)).padStart(4, '0')}-${String(2100 + ((idx * 251) % 7700)).padStart(4, '0')}-${String(1300 + ((idx * 389) % 8500)).padStart(4, '0')}`;
              return {
                ...(seedStu ?? {}),
                ...s,
                apaarId: s.apaarId ?? seedStu?.apaarId ?? fallbackApaar,
                apaarStatus: s.apaarStatus ?? seedStu?.apaarStatus ?? 'Verified',
                digiLockerLinked: s.digiLockerLinked ?? seedStu?.digiLockerLinked ?? true,
                digiLockerHandle: s.digiLockerHandle ?? seedStu?.digiLockerHandle ?? `${s.email.split('@')[0]}@digilocker.gov.in`,
                abcCreditsEarned: s.abcCreditsEarned ?? seedStu?.abcCreditsEarned ?? 12,
                digiLockerDocs: s.digiLockerDocs ?? seedStu?.digiLockerDocs ?? [],
                photoUrl: s.photoUrl ?? seedStu?.photoUrl ?? getDefaultStudentPhoto(s.id, s.gender),
                admissionSessionId: s.admissionSessionId ?? seedStu?.admissionSessionId ?? 'SES-2026-27',
                currentSessionId: s.currentSessionId ?? seedStu?.currentSessionId ?? 'SES-2026-27',
                currentYearOrSemester: s.currentYearOrSemester ?? seedStu?.currentYearOrSemester ?? 'Semester I (1st Year)',
                cohortType: s.cohortType ?? seedStu?.cohortType ?? 'Fresh Intake',
              };
            })
          : SEED_PORTAL_STATE.students;

        return {
          ...SEED_PORTAL_STATE,
          ...parsed,
          universities: universitiesWithDirectory,
          colleges: mergedColleges,
          courses: mergedCourses,
          students: mergedStudents,
          users: Array.isArray(parsed.users)
            ? parsed.users.map((u) => ({
                ...u,
                username:
                  u.username ??
                  seedUsernameById.get(u.id) ??
                  u.email
                    .split('@')[0]
                    .toLowerCase()
                    .replace(/[^a-z0-9_]/g, '_'),
              }))
            : SEED_PORTAL_STATE.users,
          notifications: Array.isArray(parsed.notifications)
            ? parsed.notifications
            : SEED_PORTAL_STATE.notifications,
          masterChangeRequests: Array.isArray(parsed.masterChangeRequests)
            ? parsed.masterChangeRequests
            : SEED_PORTAL_STATE.masterChangeRequests,
          progressions: Array.isArray(parsed.progressions)
            ? parsed.progressions
            : SEED_PORTAL_STATE.progressions,
          seatRevisions: Array.isArray(parsed.seatRevisions)
            ? parsed.seatRevisions
            : SEED_PORTAL_STATE.seatRevisions,
          feeSchedules: Array.isArray(parsed.feeSchedules)
            ? parsed.feeSchedules
            : SEED_PORTAL_STATE.feeSchedules,
        };
      }
    }
  } catch {
    // Fallback to clean seed state
  }
  return SEED_PORTAL_STATE;
}

export const PortalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PortalState>(() => loadInitialState());
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('SES-2026-27');
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues for large base64 uploads
    }
  }, [state]);

  const notify = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setToast({ id, tone, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 4200);
  };

  const makeAudit = (
    actor: UserAccount | null,
    module: string,
    action: string,
    entityId: string,
    details: string
  ): AuditLogEntry => ({
    id: `AUD-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`,
    timestamp: new Date().toISOString(),
    actorId: actor?.id ?? 'PUBLIC',
    actorName: actor?.name ?? 'Public User',
    actorRole: actor?.role ?? 'student',
    module,
    action,
    entityId,
    details,
  });

  const makeNotification = (
    input: Omit<PortalNotification, 'id' | 'createdAt' | 'readByUserIds'>
  ): PortalNotification => ({
    ...input,
    id: `NTF-${Date.now().toString().slice(-5)}-${Math.floor(10 + Math.random() * 89)}`,
    createdAt: new Date().toISOString(),
    readByUserIds: [],
  });

  const loginAsRole = (role: RoleId) => {
    const user = state.users.find((u) => u.role === role && u.active) ?? state.users.find((u) => u.role === role);
    if (!user) return;
    const now = new Date().toISOString();
    const updatedUser = { ...user, lastLogin: now };
    setCurrentUser(updatedUser);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? updatedUser : u)),
      auditLogs: [
        makeAudit(updatedUser, 'Authentication', 'ROLE_LOGIN', updatedUser.id, `Signed in as ${updatedUser.designation}`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Signed in as ${updatedUser.name} (${updatedUser.designation})`, 'info');
  };

  const loginByEmail = (
    identifier: string,
    otpChannel: 'Mobile' | 'Email' | 'Mobile & Email' | 'Password + CAPTCHA' = 'Mobile & Email'
  ) => {
    const normalized = identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/\D/g, '');
    const user = state.users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.username && u.username.toLowerCase() === normalized) ||
        (digitsOnly.length >= 10 && u.mobile.replace(/\D/g, '').endsWith(digitsOnly.slice(-10)))
    );
    if (!user) {
      setState((prev) => ({
        ...prev,
        auditLogs: [
          makeAudit(null, 'Authentication', 'FAILED_LOGIN', normalized || 'unknown', 'Invalid credentials attempt logged (TC-002).'),
          ...prev.auditLogs,
        ],
      }));
      return { ok: false, error: 'Account not found. Check your User Name, Email, or 10-digit Mobile, or create a new Student account.' };
    }
    if (!user.active) {
      return { ok: false, error: 'This account has been deactivated by the Super Administrator.' };
    }
    const now = new Date().toISOString();
    const updatedUser = { ...user, lastLogin: now, otpVerified: true };
    setCurrentUser(updatedUser);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? updatedUser : u)),
      auditLogs: [
        makeAudit(
          updatedUser,
          'Authentication',
          otpChannel === 'Password + CAPTCHA' ? 'PASSWORD_LOGIN' : 'OTP_VERIFIED_LOGIN',
          updatedUser.id,
          `Authenticated via ${otpChannel} (${updatedUser.username || updatedUser.email}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Welcome back, ${updatedUser.name}.`, 'success');
    return { ok: true };
  };

  const resetAccountPassword: PortalContextValue['resetAccountPassword'] = (identifier, otpChannel) => {
    const normalized = identifier.trim().toLowerCase();
    const digitsOnly = identifier.replace(/\D/g, '');
    const user = state.users.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        (u.username && u.username.toLowerCase() === normalized) ||
        (digitsOnly.length >= 10 && u.mobile.replace(/\D/g, '').endsWith(digitsOnly.slice(-10)))
    );
    if (!user) {
      setState((prev) => ({
        ...prev,
        auditLogs: [
          makeAudit(
            null,
            'Authentication',
            'RECOVERY_FAILED',
            normalized || 'unknown',
            'Password reset / account recovery rejected: identifier not matched.'
          ),
          ...prev.auditLogs,
        ],
      }));
      return { ok: false, error: 'No registered account matches that User Name, Email, or Mobile number.' };
    }
    if (!user.active) {
      return { ok: false, error: 'Account is currently inactive. Contact the Helpdesk or Super Administrator.' };
    }

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === user.id ? { ...u, otpVerified: true } : u)),
      notifications: user.studentId
        ? [
            makeNotification({
              title: 'Password Reset & Account Recovery Completed',
              message: `Your portal credentials for ${user.username || user.email} were securely reset after ${otpChannel} OTP verification.`,
              category: 'Admin Notice',
              priority: 'Info',
              referenceId: user.id,
              targetRoles: ['student'],
              targetStudentId: user.studentId,
              actionNav: 'profile',
            }),
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [
        makeAudit(
          user,
          'Authentication',
          'PASSWORD_RESET_COMPLETED',
          user.id,
          `Account recovery & password reset verified via ${otpChannel} OTP for ${user.username || user.email}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Password reset verified via ${otpChannel} OTP for ${user.name}.`, 'success');
    return { ok: true, accountName: user.name, email: user.email, username: user.username };
  };

  const registerStudentAccount: PortalContextValue['registerStudentAccount'] = (input) => {
    const nextNum = nextSeqFromIds(state.students.map((s) => s.id), 1);
    const studentId = `STU-2026-${String(nextNum).padStart(3, '0')}`;
    const userId = `USR-STU-${String(nextNum).padStart(2, '0')}`;
    const now = new Date().toISOString();
    const otpChannel = input.otpChannel ?? 'Mobile & Email';
    const rawHandle = (input.username?.trim() || input.fullName.trim().split(/\s+/)[0] + '_' + nextNum)
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');
    const baseUsername = rawHandle.length >= 3 ? rawHandle : `student_${nextNum}`;
    const taken = new Set(state.users.map((u) => u.username?.toLowerCase()).filter(Boolean));
    const finalUsername = taken.has(baseUsername) ? `${baseUsername}_${nextNum}` : baseUsername;

    const newUser: UserAccount = {
      id: userId,
      username: finalUsername,
      name: input.fullName,
      email: input.email,
      mobile: input.mobile,
      role: 'student',
      designation: 'Registered Student Applicant',
      studentId,
      active: true,
      otpVerified: true,
      lastLogin: now,
    };

    const cleanedApaar = (input.apaarId ?? '').replace(/\D/g, '');
    const formattedApaar =
      cleanedApaar.length === 12
        ? `${cleanedApaar.slice(0, 4)}-${cleanedApaar.slice(4, 8)}-${cleanedApaar.slice(8, 12)}`
        : `${Math.floor(4000 + Math.random() * 5900)}-${Math.floor(1000 + Math.random() * 8900)}-${Math.floor(1000 + Math.random() * 8900)}`;

    const newStudent: StudentProfile = {
      id: studentId,
      userId,
      fullName: input.fullName,
      fatherName: input.fatherName,
      dob: input.dob || '2007-05-15',
      gender: input.gender || 'Female',
      category: input.category,
      email: input.email,
      mobile: input.mobile,
      address: input.address?.trim() || 'State Higher Education Applicant',
      district: input.district?.trim() || 'Capital District',
      aadhaarLast4:
        input.aadhaarLast4 && /^\d{4}$/.test(input.aadhaarLast4.trim())
          ? input.aadhaarLast4.trim()
          : String(Math.floor(1000 + Math.random() * 9000)),
      apaarId: formattedApaar,
      apaarStatus: 'Verified',
      apaarConsentDate: now.slice(0, 10),
      digiLockerLinked: true,
      digiLockerHandle: `${finalUsername}@digilocker.gov.in`,
      abcId: `ABC-${formattedApaar}`,
      abcCreditsEarned: 0,
      digiLockerDocs: [
        {
          id: `DL-${nextNum}-APAAR`,
          uri: `in.gov.abc-APAAR-${formattedApaar.replace(/-/g, '')}`,
          docType: 'APAAR ID Card',
          issuer: 'Ministry of Education · APAAR Registry (One Nation, One Student ID)',
          issuedOn: now.slice(0, 10),
          verified: true,
          syncedAt: now,
        },
        {
          id: `DL-${nextNum}-XII`,
          uri: `in.gov.board-XII-2026-${String(300000 + nextNum * 47)}`,
          docType: '12th Marksheet',
          issuer: input.boardOrUniversity,
          issuedOn: '2026-05-18',
          verified: true,
          syncedAt: now,
        },
      ],
      qualifyingExam: input.qualifyingExam?.trim() || '12th Senior Secondary',
      boardOrUniversity: input.boardOrUniversity,
      passingYear: 2026,
      stream: input.stream,
      percentageMarks: input.percentageMarks,
      subjectsStudied:
        input.stream.includes('Science')
          ? ['Physics', 'Chemistry', 'Mathematics', 'English']
          : input.stream === 'Commerce'
            ? ['Accountancy', 'Business Studies', 'Economics', 'English']
            : ['History', 'Political Science', 'Economics', 'English'],
      photoUrl: getDefaultStudentPhoto(studentId, input.gender || 'Female'),
      admissionSessionId: selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId,
      currentSessionId: selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId,
      currentYearOrSemester: 'Semester I (1st Year)',
      cohortType: 'Fresh Intake',
    };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      students: [...prev.students, newStudent],
      notifications: [
        makeNotification({
          title: 'Welcome to State Chancellor Portal — OTP Verified',
          message: `Account ${studentId} verified via ${otpChannel} OTP. Proceed to Common Admission Application to choose up to 3 University & Course preferences.`,
          category: 'Admission',
          priority: 'Action Required',
          dueDate: '2026-12-20',
          referenceId: studentId,
          targetRoles: ['student'],
          targetStudentId: studentId,
          actionNav: 'application',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          newUser,
          'Authentication',
          'STUDENT_REGISTERED',
          studentId,
          `${otpChannel} OTP-verified account created for ${input.fullName} (TC-001).`
        ),
        ...prev.auditLogs,
      ],
    }));
    setCurrentUser(newUser);
    notify(`Student account ${studentId} registered and verified via ${otpChannel} OTP.`, 'success');
    return newUser;
  };

  const syncStudentApaarDigiLocker: PortalContextValue['syncStudentApaarDigiLocker'] = (
    studentId,
    customApaarId
  ) => {
    const stu = state.students.find((s) => s.id === studentId);
    if (!stu) return;
    const now = new Date().toISOString();
    const cleaned = (customApaarId ?? stu.apaarId ?? '').replace(/\D/g, '');
    const formattedApaar =
      cleaned.length === 12
        ? `${cleaned.slice(0, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8, 12)}`
        : stu.apaarId || `${Math.floor(4000 + Math.random() * 5900)}-${Math.floor(1000 + Math.random() * 8900)}-${Math.floor(1000 + Math.random() * 8900)}`;

    const existingTypes = new Set((stu.digiLockerDocs ?? []).map((d) => d.docType));
    const fetchedDocs = [...(stu.digiLockerDocs ?? [])];

    if (!existingTypes.has('APAAR ID Card')) {
      fetchedDocs.push({
        id: `DL-${studentId}-APAAR`,
        uri: `in.gov.abc-APAAR-${formattedApaar.replace(/-/g, '')}`,
        docType: 'APAAR ID Card',
        issuer: 'Ministry of Education · APAAR Registry (One Nation, One Student ID)',
        issuedOn: now.slice(0, 10),
        verified: true,
        syncedAt: now,
      });
    }
    if (!existingTypes.has('10th Marksheet')) {
      fetchedDocs.push({
        id: `DL-${studentId}-X`,
        uri: `in.gov.board-X-2024-${formattedApaar.slice(-4)}`,
        docType: '10th Marksheet',
        issuer: stu.boardOrUniversity,
        issuedOn: '2024-05-14',
        verified: true,
        syncedAt: now,
      });
    }
    if (!existingTypes.has('12th Marksheet')) {
      fetchedDocs.push({
        id: `DL-${studentId}-XII`,
        uri: `in.gov.board-XII-2026-${formattedApaar.slice(-4)}`,
        docType: '12th Marksheet',
        issuer: stu.boardOrUniversity,
        issuedOn: '2026-05-18',
        verified: true,
        syncedAt: now,
      });
    }
    const stuExam = state.examApplications.find((e) => e.studentId === studentId && e.status === 'Result Published');
    if (stuExam && !existingTypes.has('Semester Result')) {
      fetchedDocs.push({
        id: `DL-${studentId}-RES`,
        uri: `in.gov.nad-SEM-${stuExam.id}`,
        docType: 'Semester Result',
        issuer: 'State University Controller of Examinations · NAD/ABC',
        issuedOn: now.slice(0, 10),
        verified: true,
        syncedAt: now,
        creditsAwarded: 24,
      });
    }

    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              apaarId: formattedApaar,
              apaarStatus: 'Verified',
              apaarConsentDate: s.apaarConsentDate || now.slice(0, 10),
              digiLockerLinked: true,
              digiLockerHandle: s.digiLockerHandle || `${s.email.split('@')[0]}@digilocker.gov.in`,
              abcId: s.abcId || `ABC-${formattedApaar}`,
              abcCreditsEarned: Math.max(s.abcCreditsEarned ?? 0, stuExam ? 24 : 12),
              digiLockerDocs: fetchedDocs,
            }
          : s
      ),
      auditLogs: [
        makeAudit(
          currentUser,
          'APAAR / DigiLocker',
          'APAAR_DIGILOCKER_SYNC',
          studentId,
          `Verified 12-digit APAAR ID (${formattedApaar}) & fetched ${fetchedDocs.length} DigiLocker/ABC records.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`APAAR ID (${formattedApaar}) & DigiLocker vault synced (${fetchedDocs.length} verified records).`, 'success');
  };

  const updateStudentProfile: PortalContextValue['updateStudentProfile'] = (studentId, updates) => {
    setState((prev) => ({
      ...prev,
      students: prev.students.map((s) => (s.id === studentId ? { ...s, ...updates } : s)),
      users:
        updates.mobile || updates.fullName
          ? prev.users.map((u) =>
              u.studentId === studentId
                ? {
                    ...u,
                    ...(updates.mobile ? { mobile: updates.mobile } : {}),
                    ...(updates.fullName ? { name: updates.fullName } : {}),
                  }
                : u
            )
          : prev.users,
      auditLogs: [
        makeAudit(
          currentUser,
          'Student Services',
          'PROFILE_UPDATED',
          studentId,
          `Updated student personal/address/academic fields (${Object.keys(updates).join(', ')}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    if (currentUser && currentUser.studentId === studentId && (updates.mobile || updates.fullName)) {
      setCurrentUser({
        ...currentUser,
        ...(updates.mobile ? { mobile: updates.mobile } : {}),
        ...(updates.fullName ? { name: updates.fullName } : {}),
      });
    }
    notify('Profile details saved and logged to your academic identity record.', 'success');
  };

  const logout = () => {
    if (currentUser) {
      setState((prev) => ({
        ...prev,
        auditLogs: [
          makeAudit(currentUser, 'Authentication', 'LOGOUT', currentUser.id, 'User signed out cleanly.'),
          ...prev.auditLogs,
        ],
      }));
    }
    setCurrentUser(null);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(SEED_PORTAL_STATE);
    if (currentUser) {
      const fresh = SEED_PORTAL_STATE.users.find((u) => u.role === currentUser.role) ?? null;
      setCurrentUser(fresh);
    }
    notify('Portal restored to initial multi-tenant seed records.', 'info');
  };

  const submitApplication: PortalContextValue['submitApplication'] = (appInput) => {
    const nextAppNum = nextSeqFromIds(state.applications.map((a) => a.id), 101);
    const appNumber = `APP-2026-${String(nextAppNum).padStart(5, '0')}`;
    const nextTxnNum = nextSeqFromIds(state.payments.map((p) => p.id), 9100);
    const txnId = `TXN-2026-${nextTxnNum}`;
    const now = new Date().toISOString();
    const firstPref = appInput.preferences[0];
    const primaryCourse = state.courses.find((c) => c.id === firstPref?.courseId);

    const newApp: AdmissionApplication = {
      ...appInput,
      id: appNumber,
      submittedAt: now,
      status: 'submitted',
      paymentStatus: 'Verified',
      paymentTxnId: txnId,
      allottedUniversityId: firstPref?.universityId,
      allottedCollegeId: firstPref?.collegeId,
      allottedCourseId: firstPref?.courseId,
      correctionHistory: [],
    };

    const newPayment: PaymentTransaction = {
      id: txnId,
      idempotencyKey: `IDEM-${appNumber}-APPFEE`,
      studentId: newApp.studentId,
      studentName: newApp.studentName,
      universityId: firstPref?.universityId ?? 'UNI-001',
      collegeId: firstPref?.collegeId ?? 'COL-001',
      referenceId: appNumber,
      purpose: 'Application Fee',
      amount: newApp.applicationFee,
      method: 'UPI',
      gatewayRef: `GOVPAY-${Math.floor(90000000 + Math.random() * 9999999)}`,
      status: 'Verified',
      createdAt: now,
      duplicateAttemptsBlocked: 0,
    };

    setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
      payments: [newPayment, ...prev.payments],
      notifications: [
        makeNotification({
          title: `Application ${appNumber} Submitted & Fee Verified`,
          message: `Your application for ${primaryCourse?.name ?? 'selected programme'} has been received with receipt ${txnId}. Track scrutiny updates in Dashboard.`,
          category: 'Admission',
          priority: 'Info',
          subjectOrCourse: primaryCourse?.name,
          feeAmount: newApp.applicationFee,
          referenceId: appNumber,
          targetRoles: ['student', 'admission_officer', 'college_admin'],
          targetStudentId: newApp.studentId,
          universityId: newApp.allottedUniversityId,
          collegeId: newApp.allottedCollegeId,
          actionNav: 'dashboard',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Admissions',
          'APPLICATION_SUBMITTED',
          appNumber,
          `Submitted application with verified gateway payment ${txnId} (INR ${newApp.applicationFee}).`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(`Application ${appNumber} submitted with verified receipt ${txnId}.`, 'success');
    return { application: newApp, payment: newPayment };
  };

  const applyCorrectionToApplication = (appId: string, field: string, note: string, updatedMarks?: number) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              percentageMarks: typeof updatedMarks === 'number' && !Number.isNaN(updatedMarks) ? updatedMarks : a.percentageMarks,
              status: a.status === 'correction_required' ? 'under_scrutiny' : a.status,
              correctionHistory: [...a.correctionHistory, { date: now, field, note }],
            }
          : a
      ),
      notifications: [
        makeNotification({
          title: `Correction Submitted for ${appId}`,
          message: `Updated ${field}: ${note}. Application moved back to Under Scrutiny for officer review.`,
          category: 'Admission',
          priority: 'Action Required',
          referenceId: appId,
          targetRoles: ['admission_officer', 'college_admin', 'student'],
          actionNav: 'scrutiny',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(currentUser, 'Admissions', 'APPLICATION_CORRECTED', appId, `Correction submitted for ${field}: ${note}`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Correction recorded for ${appId} with full change history.`, 'success');
  };

  const verifyApplicationDocument = (
    appId: string,
    docId: string,
    decision: 'Verified' | 'Rejected',
    reason?: string
  ) => {
    const targetApp = state.applications.find((a) => a.id === appId);
    if (!targetApp) return;
    const targetDoc = targetApp.documents.find((d) => d.id === docId);
    if (!targetDoc) return;

    const now = new Date().toISOString();
    const reviewer = currentUser?.name ?? 'Admission Officer';
    const trimmedReason = reason?.trim() || 'Document did not meet verification requirements. Please re-upload a clear copy.';
    const course = state.courses.find(
      (c) => c.id === (targetApp.allottedCourseId ?? targetApp.preferences[0]?.courseId)
    );

    const updatedDocs = targetApp.documents.map((d) =>
      d.id === docId
        ? {
            ...d,
            verified: decision,
            remarks: decision === 'Rejected' ? trimmedReason : undefined,
            reviewedBy: reviewer,
            reviewedAt: now,
          }
        : d
    );

    const hasRejected = updatedDocs.some((d) => d.verified === 'Rejected');
    const nextStatus: ApplicationStatus =
      decision === 'Rejected' && !['registered', 'rejected'].includes(targetApp.status)
        ? 'correction_required'
        : !hasRejected && targetApp.status === 'correction_required'
          ? 'under_scrutiny'
          : targetApp.status;

    const nextRemarks =
      decision === 'Rejected'
        ? `Document rejected (${targetDoc.docType}): ${trimmedReason}`
        : targetApp.scrutinyRemarks;

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              status: nextStatus,
              scrutinyRemarks: nextRemarks,
              documents: updatedDocs,
            }
          : a
      ),
      notifications:
        decision === 'Rejected'
          ? [
              makeNotification({
                title: `Action Required: ${targetDoc.docType} Rejected — Please Re-upload (${appId})`,
                message: `${reviewer} rejected your ${targetDoc.docType}: "${trimmedReason}". Upload a corrected document from My Applications to continue admission scrutiny.`,
                category: 'Document Verification',
                priority: 'Urgent',
                dueDate: '2026-12-13',
                subjectOrCourse: `${course?.name ?? 'Admission Application'} · ${targetDoc.docType}`,
                referenceId: appId,
                targetRoles: ['student'],
                targetStudentId: targetApp.studentId,
                universityId: targetApp.allottedUniversityId ?? targetApp.preferences[0]?.universityId,
                collegeId: targetApp.allottedCollegeId ?? targetApp.preferences[0]?.collegeId,
                actionNav: 'dashboard',
              }),
              ...prev.notifications,
            ]
          : prev.notifications,
      auditLogs: [
        makeAudit(
          currentUser,
          'Document Verification',
          decision === 'Rejected' ? 'DOCUMENT_REJECTED' : 'DOCUMENT_VERIFIED',
          `${appId}/${targetDoc.docType}`,
          decision === 'Rejected'
            ? `Rejected ${targetDoc.docType} (${targetDoc.fileName}) with reason: ${trimmedReason}. Student notified.`
            : `Verified ${targetDoc.docType} (${targetDoc.fileName}) for ${targetApp.studentName}.`
        ),
        ...prev.auditLogs,
      ],
    }));

    if (decision === 'Rejected') {
      notify(
        `${targetDoc.docType} rejected and ${targetApp.studentName} notified to re-upload.`,
        'warning'
      );
    } else {
      notify(`${targetDoc.docType} marked Verified for ${appId}.`, 'success');
    }
  };

  const verifyAllApplicationDocuments = (appId: string): number => {
    const targetApp = state.applications.find((a) => a.id === appId);
    if (!targetApp) return 0;
    const pendingCount = targetApp.documents.filter((d) => d.verified === 'Pending').length;
    if (pendingCount === 0) {
      notify('No pending documents to verify on this application.', 'info');
      return 0;
    }

    const now = new Date().toISOString();
    const reviewer = currentUser?.name ?? 'Admission Officer';

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              documents: a.documents.map((d) =>
                d.verified === 'Pending'
                  ? { ...d, verified: 'Verified', remarks: undefined, reviewedBy: reviewer, reviewedAt: now }
                  : d
              ),
            }
          : a
      ),
      auditLogs: [
        makeAudit(
          currentUser,
          'Document Verification',
          'DOCUMENTS_BATCH_VERIFIED',
          appId,
          `Verified ${pendingCount} pending supporting documents for ${targetApp.studentName}.`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(`Verified ${pendingCount} pending document${pendingCount === 1 ? '' : 's'} for ${appId}.`, 'success');
    return pendingCount;
  };

  const reuploadRejectedDocument = (
    appId: string,
    docId: string,
    replacement: { fileName: string; mimeType: string; sizeKb: number; previewBase64?: string },
    studentNote?: string
  ) => {
    const targetApp = state.applications.find((a) => a.id === appId);
    if (!targetApp) return;
    const targetDoc = targetApp.documents.find((d) => d.id === docId);
    if (!targetDoc) return;

    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const course = state.courses.find(
      (c) => c.id === (targetApp.allottedCourseId ?? targetApp.preferences[0]?.courseId)
    );

    const updatedDocs = targetApp.documents.map((d) =>
      d.id === docId
        ? {
            ...d,
            fileName: replacement.fileName,
            mimeType: replacement.mimeType,
            sizeKb: replacement.sizeKb,
            uploadedAt: today,
            reuploadedAt: now,
            verified: 'Pending' as const,
            remarks: studentNote?.trim()
              ? `Student re-upload note: ${studentNote.trim()}`
              : 'Re-uploaded by student; awaiting officer re-verification.',
            previewBase64: replacement.previewBase64 ?? d.previewBase64,
          }
        : d
    );

    const stillHasRejected = updatedDocs.some((d) => d.verified === 'Rejected');
    const nextStatus: ApplicationStatus =
      !stillHasRejected && targetApp.status === 'correction_required' ? 'under_scrutiny' : targetApp.status;

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              status: nextStatus,
              documents: updatedDocs,
              scrutinyRemarks: stillHasRejected
                ? a.scrutinyRemarks
                : `Student re-uploaded ${targetDoc.docType} (${replacement.fileName}); queued for officer verification.`,
              correctionHistory: [
                ...a.correctionHistory,
                {
                  date: today,
                  field: `Document Re-upload (${targetDoc.docType})`,
                  note: `Replaced "${targetDoc.fileName}" with "${replacement.fileName}"${studentNote?.trim() ? ` — ${studentNote.trim()}` : ''}`,
                },
              ],
            }
          : a
      ),
      notifications: [
        makeNotification({
          title: `Document Re-uploaded for Review: ${targetDoc.docType} (${appId})`,
          message: `${targetApp.studentName} uploaded replacement file "${replacement.fileName}" (${replacement.sizeKb} KB) for ${targetDoc.docType}. Application is ready for officer checklist re-verification.`,
          category: 'Document Verification',
          priority: 'Action Required',
          dueDate: '2026-12-13',
          subjectOrCourse: `${course?.name ?? 'Admission Scrutiny'} · ${targetDoc.docType}`,
          referenceId: appId,
          targetRoles: ['admission_officer', 'college_admin', 'university_admin', 'super_admin'],
          universityId: targetApp.allottedUniversityId ?? targetApp.preferences[0]?.universityId,
          collegeId: targetApp.allottedCollegeId ?? targetApp.preferences[0]?.collegeId,
          actionNav: 'scrutiny',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Document Verification',
          'DOCUMENT_REUPLOADED',
          `${appId}/${targetDoc.docType}`,
          `Student replaced rejected ${targetDoc.docType} with ${replacement.fileName} (${replacement.sizeKb} KB).`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(
      `Re-uploaded ${targetDoc.docType} (${replacement.fileName}). Admission Officer notified for re-verification.`,
      'success'
    );
  };

  const updateApplicationScrutiny = (
    appId: string,
    status: ApplicationStatus,
    remarks: string,
    decisionReport?: AdmissionDecisionReport
  ) => {
    const targetApp = state.applications.find((a) => a.id === appId);
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              status,
              scrutinyRemarks: remarks,
              decisionReport: decisionReport ?? a.decisionReport,
              documents:
                status === 'eligible'
                  ? a.documents.map((d) => ({ ...d, verified: 'Verified' }))
                  : a.documents,
            }
          : a
      ),
      notifications: targetApp
        ? [
            makeNotification({
              title: `Scrutiny Update: ${appId} Marked ${status.replace(/_/g, ' ')}`,
              message: remarks,
              category: 'Admission',
              priority: status === 'correction_required' || status === 'rejected' ? 'Urgent' : 'Info',
              referenceId: appId,
              targetRoles: ['student'],
              targetStudentId: targetApp.studentId,
              actionNav: 'dashboard',
            }),
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [
        makeAudit(currentUser, 'Scrutiny', `STATUS_${status.toUpperCase()}`, appId, remarks),
        ...prev.auditLogs,
      ],
    }));
    notify(`Application ${appId} updated to ${status.replace(/_/g, ' ')}.`, 'success');
  };

  const bulkUpdateApplicationScrutiny = (appIds: string[], status: ApplicationStatus, remarks: string): number => {
    const idSet = new Set(appIds);
    const affected = state.applications.filter((a) => idSet.has(a.id));
    if (affected.length === 0) return 0;

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        idSet.has(a.id)
          ? {
              ...a,
              status,
              scrutinyRemarks: remarks,
              documents:
                status === 'eligible'
                  ? a.documents.map((d) => ({ ...d, verified: 'Verified' }))
                  : a.documents,
            }
          : a
      ),
      notifications: [
        makeNotification({
          title: `Bulk Scrutiny Completed (${affected.length} Applications)`,
          message: `${affected.length} applications updated to "${status.replace(/_/g, ' ')}" — ${remarks}`,
          category: 'Bulk & System',
          priority: 'Info',
          referenceId: `BULK-SCR-${affected.length}`,
          targetRoles: ['admission_officer', 'college_admin', 'university_admin', 'super_admin'],
          actionNav: 'scrutiny',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Scrutiny',
          `BULK_STATUS_${status.toUpperCase()}`,
          `${affected.length} APPS`,
          `Bulk updated ${affected.length} applications to ${status}: ${remarks}`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Bulk action completed: ${affected.length} applications marked ${status.replace(/_/g, ' ')}.`, 'success');
    return affected.length;
  };

  const saveAdmissionDecisionReport = (appId: string, report: AdmissionDecisionReport) => {
    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) => (a.id === appId ? { ...a, decisionReport: report } : a)),
      auditLogs: [
        makeAudit(
          currentUser,
          'Scrutiny',
          'DECISION_EVALUATION_RUN',
          appId,
          `Ran calibrated gemini-decision-1 eligibility & document check.`
        ),
        ...prev.auditLogs,
      ],
    }));
  };

  const generateMeritList = (courseId: string, listType: 'Provisional' | 'Final'): MeritList | null => {
    const course = state.courses.find((c) => c.id === courseId);
    if (!course) {
      notify('Selected course could not be found in current tenant scope.', 'error');
      return null;
    }
    const rule = state.eligibilityRules.find((r) => r.courseId === courseId);
    const eligibleApps = state.applications.filter(
      (a) =>
        (a.allottedCourseId === courseId || a.preferences.some((p) => p.courseId === courseId)) &&
        ['eligible', 'merit_selected', 'waitlisted', 'admission_confirmed', 'registered', 'under_scrutiny'].includes(a.status) &&
        a.percentageMarks >= (a.category === 'General' ? (rule?.minMarksGeneral ?? 45) : (rule?.minMarksReserved ?? 40))
    );

    const scored = eligibleApps
      .map((a) => {
        const bonus = a.subjectsStudied.includes('Mathematics') && course.code === 'BSC-CS' ? 1.05 : 1.0;
        const meritScore = Math.min(100, Number((a.percentageMarks * bonus).toFixed(2)));
        return { app: a, meritScore };
      })
      .sort((x, y) => y.meritScore - x.meritScore || y.app.percentageMarks - x.app.percentageMarks);

    const availableSeats = Math.max(1, course.totalSeats - course.filledSeats);
    const entries = scored.map((item, index) => ({
      applicationId: item.app.id,
      studentId: item.app.studentId,
      studentName: item.app.studentName,
      category: item.app.category,
      percentageMarks: item.app.percentageMarks,
      meritScore: item.meritScore,
      rank: index + 1,
      allocationStatus:
        item.app.status === 'admission_confirmed' || item.app.status === 'registered'
          ? ('Confirmed' as const)
          : index < availableSeats
            ? ('Selected' as const)
            : ('Waitlisted' as const),
    }));

    const selectedEntries = entries.filter((e) => e.allocationStatus !== 'Waitlisted');
    const genPool = selectedEntries.filter((e) => e.category === 'General');
    const resPool = selectedEntries.filter((e) => e.category !== 'General');
    const cutoffGeneral =
      genPool.length > 0
        ? genPool[genPool.length - 1].meritScore
        : entries.find((e) => e.category === 'General')?.meritScore ?? (rule?.minMarksGeneral ?? 55);
    const cutoffReserved =
      resPool.length > 0
        ? resPool[resPool.length - 1].meritScore
        : entries.find((e) => e.category !== 'General')?.meritScore ?? (rule?.minMarksReserved ?? 45);

    const targetSessionId =
      selectedSessionId === 'ALL'
        ? (state.sessions.find((s) => s.active)?.id ?? 'SES-2026-27')
        : selectedSessionId;
    const yrPrefix = targetSessionId.replace('SES-', '').slice(0, 4) || '2026';

    const ml: MeritList = {
      id: `ML-${yrPrefix}-${course.code}-${String(state.meritLists.length + 1).padStart(2, '0')}`,
      sessionId: targetSessionId,
      universityId: course.universityId,
      collegeId: course.collegeId,
      courseId,
      listType,
      status: 'Draft',
      cutoffGeneral,
      cutoffReserved,
      entries,
    };

    setState((prev) => ({
      ...prev,
      meritLists: [ml, ...prev.meritLists],
      auditLogs: [
        makeAudit(
          currentUser,
          'Merit Engine',
          'MERIT_LIST_GENERATED',
          ml.id,
          `Generated ${listType} merit list for ${course.name} (${entries.length} ranked applicants).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`${listType} Merit List ${ml.id} generated (${entries.length} candidates).`, 'success');
    return ml;
  };

  const publishMeritList = (meritListId: string) => {
    const ml = state.meritLists.find((m) => m.id === meritListId);
    if (!ml) return;
    const course = state.courses.find((c) => c.id === ml.courseId);
    const now = new Date().toISOString();
    const selectedMap = new Map(ml.entries.map((e) => [e.applicationId, e]));

    setState((prev) => ({
      ...prev,
      meritLists: prev.meritLists.map((m) =>
        m.id === meritListId
          ? { ...m, status: 'Published', publishedAt: now, approvedBy: currentUser?.name ?? 'Admission Officer' }
          : m
      ),
      applications: prev.applications.map((a) => {
        const entry = selectedMap.get(a.id);
        if (!entry || a.status === 'registered' || a.status === 'admission_confirmed') return a;
        return {
          ...a,
          meritScore: entry.meritScore,
          meritRank: entry.rank,
          status: entry.allocationStatus === 'Waitlisted' ? 'waitlisted' : 'merit_selected',
        };
      }),
      notifications: [
        makeNotification({
          title: `${ml.listType} Merit List Published — ${course?.name ?? ml.courseId}`,
          message: `Merit List ${ml.id} (${ml.entries.length} ranked candidates, Gen cutoff ${ml.cutoffGeneral}%) is now live for seat confirmation.`,
          category: 'Merit & Seat',
          priority: 'Urgent',
          dueDate: '2026-12-18',
          subjectOrCourse: course?.name,
          feeAmount: course?.admissionFee,
          referenceId: ml.id,
          targetRoles: 'ALL',
          universityId: ml.universityId,
          collegeId: ml.collegeId,
          actionNav: 'merit',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(currentUser, 'Merit Engine', 'MERIT_LIST_PUBLISHED', meritListId, `Published merit list to student portal.`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Merit List ${meritListId} published. Shortlisted students can now confirm admission.`, 'success');
  };

  const confirmStudentAdmission: PortalContextValue['confirmStudentAdmission'] = (
    appId,
    method,
    options = { autoIssuePrn: true }
  ) => {
    const app = state.applications.find((a) => a.id === appId);
    if (!app) return null;
    const course = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
    if (!course) return null;
    const uni = state.universities.find((u) => u.id === course.universityId);

    const idempotencyKey = `IDEM-${appId}-ADMFEE`;
    const alreadyPaid = state.payments.find((p) => p.idempotencyKey === idempotencyKey && p.status === 'Verified');
    if (alreadyPaid) {
      notify('Admission fee already verified for this application. Duplicate charge blocked.', 'warning');
      return state.registrations.find((r) => r.applicationId === appId) ?? null;
    }

    const activeFeeSchedule = getCourseFeeForSession(course.id, app.sessionId);
    const payableAdmissionFee = activeFeeSchedule.admissionFee || course.admissionFee;
    const now = new Date().toISOString();
    const nextTxnNum = nextSeqFromIds(state.payments.map((p) => p.id), 9200);
    const txn: PaymentTransaction = {
      id: `TXN-2026-${nextTxnNum}`,
      idempotencyKey,
      studentId: app.studentId,
      studentName: app.studentName,
      universityId: course.universityId,
      collegeId: course.collegeId,
      sessionId: app.sessionId,
      feeVersion: activeFeeSchedule.version,
      referenceId: appId,
      purpose: 'Admission Fee',
      amount: payableAdmissionFee,
      method,
      gatewayRef: `GOVPAY-${Math.floor(90000000 + Math.random() * 9999999)}`,
      status: 'Verified',
      createdAt: now,
      duplicateAttemptsBlocked: 0,
    };

    const shouldAutoPrn = options?.autoIssuePrn !== false;
    let newReg: StudentRegistration | null = null;
    if (shouldAutoPrn) {
      const seq = nextSeqFromIds(state.registrations.map((r) => r.registrationNumber), 101);
      const regNo = `REG-${uni?.code ?? 'SCU'}-2026-${String(seq).padStart(6, '0')}`;
      newReg = {
        id: `REGREC-${String(seq).padStart(3, '0')}`,
        registrationNumber: regNo,
        applicationId: app.id,
        studentId: app.studentId,
        studentName: app.studentName,
        universityId: course.universityId,
        collegeId: course.collegeId,
        courseId: course.id,
        sessionId: app.sessionId,
        subjects: course.subjects,
        issuedAt: now,
        approvedBy: 'Automated University Registrar Cell',
        status: 'Active',
      };
    }

    setState((prev) => ({
      ...prev,
      payments: [txn, ...prev.payments],
      registrations: newReg ? [newReg, ...prev.registrations] : prev.registrations,
      courses: prev.courses.map((c) => (c.id === course.id ? { ...c, filledSeats: Math.min(c.totalSeats, c.filledSeats + 1) } : c)),
      students: newReg
        ? prev.students.map((stu) => {
            if (stu.id !== app.studentId) return stu;
            const slipRecord = {
              id: `DL-REG-${Date.now()}`,
              uri: `in.gov.statechancellor-REG-${newReg!.registrationNumber}`,
              docType: 'Admission Allotment' as const,
              issuer: `${uni?.name ?? 'State University Registrar'} (${newReg!.registrationNumber})`,
              issuedOn: now.slice(0, 10),
              verified: true,
              syncedAt: now,
            };
            const existingDocs = stu.digiLockerDocs ?? [];
            return {
              ...stu,
              currentSessionId: app.sessionId,
              currentYearOrSemester: 'Semester I',
              digiLockerLinked: true,
              digiLockerDocs: [slipRecord, ...existingDocs.filter((d) => !d.uri.includes(newReg!.registrationNumber))],
            };
          })
        : prev.students,
      applications: prev.applications.map((a) =>
        a.id === appId
          ? {
              ...a,
              status: newReg ? 'registered' : 'admission_confirmed',
              registrationNumber: newReg ? newReg.registrationNumber : a.registrationNumber,
              allottedCourseId: course.id,
              allottedCollegeId: course.collegeId,
              allottedUniversityId: course.universityId,
            }
          : a
      ),
      notifications: [
        makeNotification({
          title: newReg
            ? `Admission Confirmed & PRN Issued — ${newReg.registrationNumber}`
            : `Admission Confirmed — ${app.studentName} (${appId})`,
          message: newReg
            ? `Enrollment fee INR ${payableAdmissionFee.toLocaleString('en-IN')} (${activeFeeSchedule.version}) verified. Registration Slip deposited in DigiLocker Vault.`
            : `Seat confirmed in ${course.name} with verified fee INR ${payableAdmissionFee.toLocaleString('en-IN')}. Queued for Registrar enrolment sign-off.`,
          category: 'Admission',
          priority: newReg ? 'Info' : 'Action Required',
          subjectOrCourse: course.name,
          feeAmount: payableAdmissionFee,
          referenceId: newReg ? newReg.registrationNumber : appId,
          targetRoles: ['student', 'registrar', 'college_admin'],
          targetStudentId: app.studentId,
          universityId: course.universityId,
          collegeId: course.collegeId,
          actionNav: newReg ? 'dashboard' : 'registrar',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Admissions',
          newReg ? 'ADMISSION_CONFIRMED_AND_REGISTERED' : 'ADMISSION_CONFIRMED',
          newReg ? newReg.registrationNumber : appId,
          `Confirmed seat in ${course.name} with rate-locked fee ${txn.id} (INR ${payableAdmissionFee}, ${activeFeeSchedule.version})${newReg ? ` and issued PRN ${newReg.registrationNumber}` : ''}.`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(
      newReg
        ? `Admission confirmed! PRN ${newReg.registrationNumber} issued & Registration Slip added to DigiLocker Vault.`
        : `Admission confirmed for ${appId}. Pending Registrar enrollment number generation.`,
      'success'
    );
    return newReg;
  };

  const approveAndGenerateRegistration = (appId: string): StudentRegistration | null => {
    const app = state.applications.find((a) => a.id === appId);
    if (!app) return null;
    const uni = state.universities.find((u) => u.id === (app.allottedUniversityId ?? 'UNI-001'));
    const course = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
    if (!uni || !course) return null;

    const seq = nextSeqFromIds(state.registrations.map((r) => r.registrationNumber), 101);
    const regNo = `REG-${uni.code}-2026-${String(seq).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newReg: StudentRegistration = {
      id: `REGREC-${String(seq).padStart(3, '0')}`,
      registrationNumber: regNo,
      applicationId: app.id,
      studentId: app.studentId,
      studentName: app.studentName,
      universityId: uni.id,
      collegeId: course.collegeId,
      courseId: course.id,
      sessionId: app.sessionId,
      subjects: course.subjects,
      issuedAt: now,
      approvedBy: currentUser?.name ?? 'University Registrar',
      status: 'Active',
    };

    setState((prev) => ({
      ...prev,
      registrations: [newReg, ...prev.registrations],
      students: prev.students.map((stu) => {
        if (stu.id !== app.studentId) return stu;
        const slipRecord = {
          id: `DL-REG-${Date.now()}`,
          uri: `in.gov.statechancellor-REG-${regNo}`,
          docType: 'Admission Allotment' as const,
          issuer: `${uni.name} (${regNo})`,
          issuedOn: now.slice(0, 10),
          verified: true,
          syncedAt: now,
        };
        return {
          ...stu,
          currentSessionId: app.sessionId,
          digiLockerLinked: true,
          digiLockerDocs: [slipRecord, ...(stu.digiLockerDocs ?? [])],
        };
      }),
      applications: prev.applications.map((a) =>
        a.id === appId ? { ...a, status: 'registered', registrationNumber: regNo } : a
      ),
      notifications: [
        makeNotification({
          title: `University Registration Issued — ${regNo}`,
          message: `Registrar approved enrolment for ${app.studentName} in ${course.name}. Official Registration Slip saved to DigiLocker Vault.`,
          category: 'Admission',
          priority: 'Info',
          subjectOrCourse: `${course.name} · ${course.subjects.slice(0, 2).join(', ')}`,
          referenceId: regNo,
          targetRoles: ['student', 'registrar'],
          targetStudentId: app.studentId,
          universityId: uni.id,
          collegeId: course.collegeId,
          actionNav: 'dashboard',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Registration',
          'REGISTRATION_ISSUED',
          regNo,
          `Generated collision-free university enrollment number for ${app.studentName} (TC-009).`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(`University Registration ${regNo} issued for ${app.studentName}.`, 'success');
    return newReg;
  };

  const bulkApproveRegistrations = (appIds: string[]): number => {
    const idSet = new Set(appIds);
    const pendingApps = state.applications.filter((a) => idSet.has(a.id) && a.status === 'admission_confirmed');
    if (pendingApps.length === 0) return 0;

    let seq = nextSeqFromIds(state.registrations.map((r) => r.registrationNumber), 101);
    const now = new Date().toISOString();
    const newRegs: StudentRegistration[] = [];
    const regMap = new Map<string, string>();

    for (const app of pendingApps) {
      const uni = state.universities.find((u) => u.id === (app.allottedUniversityId ?? 'UNI-001'));
      const course = state.courses.find((c) => c.id === (app.allottedCourseId ?? app.preferences[0]?.courseId));
      if (!uni || !course) continue;
      const regNo = `REG-${uni.code}-2026-${String(seq).padStart(6, '0')}`;
      newRegs.push({
        id: `REGREC-${String(seq).padStart(3, '0')}`,
        registrationNumber: regNo,
        applicationId: app.id,
        studentId: app.studentId,
        studentName: app.studentName,
        universityId: uni.id,
        collegeId: course.collegeId,
        courseId: course.id,
        sessionId: app.sessionId,
        subjects: course.subjects,
        issuedAt: now,
        approvedBy: currentUser?.name ?? 'University Registrar',
        status: 'Active',
      });
      regMap.set(app.id, regNo);
      seq += 1;
    }

    if (newRegs.length === 0) return 0;

    setState((prev) => ({
      ...prev,
      registrations: [...newRegs, ...prev.registrations],
      applications: prev.applications.map((a) =>
        regMap.has(a.id) ? { ...a, status: 'registered', registrationNumber: regMap.get(a.id) } : a
      ),
      notifications: [
        makeNotification({
          title: `Bulk Registration Sign-Off Complete (${newRegs.length} Students)`,
          message: `Generated ${newRegs.length} collision-free University Enrolment Numbers and released printable Registration Slips.`,
          category: 'Bulk & System',
          priority: 'Info',
          referenceId: `BULK-REG-${newRegs.length}`,
          targetRoles: ['registrar', 'university_admin', 'super_admin', 'student'],
          actionNav: 'registrar',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Registration',
          'BULK_REGISTRATION_ISSUED',
          `${newRegs.length} REGS`,
          `Bulk generated ${newRegs.length} unique University Registration Numbers.`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(`Issued ${newRegs.length} unique University Registration Numbers in batch.`, 'success');
    return newRegs.length;
  };

  const submitExamForm: PortalContextValue['submitExamForm'] = ({ registration, semester, attendancePercent, method, subjects }) => {
    const course = state.courses.find((c) => c.id === registration.courseId);
    const now = new Date().toISOString();
    const nextExamNum = nextSeqFromIds(state.examApplications.map((e) => e.id), 1);
    const examId = `EXM-2026-${String(nextExamNum).padStart(3, '0')}`;
    const nextTxnNum = nextSeqFromIds(state.payments.map((p) => p.id), 9500);
    const txnId = `TXN-2026-${nextTxnNum}`;

    const payment: PaymentTransaction = {
      id: txnId,
      idempotencyKey: `IDEM-${examId}-EXMFEE`,
      studentId: registration.studentId,
      studentName: registration.studentName,
      universityId: registration.universityId,
      collegeId: registration.collegeId,
      referenceId: examId,
      purpose: 'Examination Fee',
      amount: course?.examFee ?? 1000,
      method,
      gatewayRef: `GOVPAY-${Math.floor(90000000 + Math.random() * 9999999)}`,
      status: 'Verified',
      createdAt: now,
      duplicateAttemptsBlocked: 0,
    };

    const examApp: ExamApplication = {
      id: examId,
      studentId: registration.studentId,
      studentName: registration.studentName,
      registrationNumber: registration.registrationNumber,
      universityId: registration.universityId,
      collegeId: registration.collegeId,
      courseId: registration.courseId,
      semester,
      examSession: 'Spring 2027 End-Semester Exam',
      subjects: subjects && subjects.length > 0 ? subjects : registration.subjects,
      attendancePercent,
      feeStatus: 'Verified',
      feeTxnId: txnId,
      status: 'Submitted',
      remarks: 'Submitted via Student Examination Portal.',
    };

    setState((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      examApplications: [examApp, ...prev.examApplications],
      notifications: [
        makeNotification({
          title: `Exam Form ${examId} Submitted (${semester})`,
          message: `Examination fee INR ${(course?.examFee ?? 1000).toLocaleString('en-IN')} verified. Queued for Controller of Examinations Admit Card approval.`,
          category: 'Examination',
          priority: 'Info',
          subjectOrCourse: `${course?.name ?? 'Course'} · ${semester}`,
          feeAmount: course?.examFee ?? 1000,
          referenceId: examId,
          targetRoles: ['student', 'exam_controller'],
          targetStudentId: registration.studentId,
          universityId: registration.universityId,
          actionNav: 'exams',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(currentUser, 'Examinations', 'EXAM_FORM_SUBMITTED', examId, `Exam form submitted for ${semester} (${registration.registrationNumber}).`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Examination form ${examId} submitted with verified fee receipt ${txnId}.`, 'success');
    return examApp;
  };

  const submitRevaluationRequest = (examAppId: string, subject: string, reason: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      examApplications: prev.examApplications.map((ex) =>
        ex.id === examAppId
          ? {
              ...ex,
              revaluationRequest: {
                requestedAt: now,
                subject,
                reason,
                status: 'Pending',
              },
            }
          : ex
      ),
      notifications: [
        makeNotification({
          title: `Revaluation Request Lodged — ${subject}`,
          message: `Re-evaluation application submitted on ${examAppId}. Track controller updates in Examinations.`,
          category: 'Examination',
          priority: 'Action Required',
          subjectOrCourse: subject,
          referenceId: examAppId,
          targetRoles: ['exam_controller', 'student'],
          actionNav: 'exam_controller',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(currentUser, 'Examinations', 'REVALUATION_REQUESTED', examAppId, `Requested revaluation for ${subject}.`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Revaluation request lodged for ${subject}.`, 'success');
  };

  const updateExamApplication = (
    examAppId: string,
    updates: Partial<ExamApplication>,
    auditAction: string,
    auditDetails: string
  ) => {
    const target = state.examApplications.find((e) => e.id === examAppId);
    setState((prev) => ({
      ...prev,
      examApplications: prev.examApplications.map((ex) => (ex.id === examAppId ? { ...ex, ...updates } : ex)),
      notifications: target
        ? [
            makeNotification({
              title: `Examination Update — ${examAppId}`,
              message: auditDetails,
              category: 'Examination',
              priority: 'Info',
              dueDate: updates.admitCardNumber ? '2026-12-14' : undefined,
              referenceId: examAppId,
              targetRoles: ['student'],
              targetStudentId: target.studentId,
              actionNav: 'exams',
            }),
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [makeAudit(currentUser, 'Examinations', auditAction, examAppId, auditDetails), ...prev.auditLogs],
    }));
    notify(auditDetails, 'success');
  };

  const bulkIssueAdmitCards = (examAppIds: string[]): number => {
    const idSet = new Set(examAppIds);
    const eligible = state.examApplications.filter(
      (ex) => idSet.has(ex.id) && !ex.admitCardNumber && ex.feeStatus === 'Verified'
    );
    if (eligible.length === 0) {
      notify('No eligible exam forms without admit cards selected.', 'warning');
      return 0;
    }

    const updatesMap = new Map<string, Partial<ExamApplication>>();
    for (const ex of eligible) {
      const uni = state.universities.find((u) => u.id === ex.universityId);
      const col = state.colleges.find((c) => c.id === ex.collegeId);
      const admitNo = `ADM-${uni?.code ?? 'UNI'}-26W-${Math.floor(10000 + Math.random() * 89999)}`;
      updatesMap.set(ex.id, {
        status: 'Admit Card Issued',
        admitCardNumber: admitNo,
        examCentre: `Block-A Examination Hall, ${col?.name ?? 'University Campus'}`,
        examDateRange: '14 Dec 2026 – 22 Dec 2026',
      });
    }

    setState((prev) => ({
      ...prev,
      examApplications: prev.examApplications.map((ex) =>
        updatesMap.has(ex.id) ? { ...ex, ...updatesMap.get(ex.id) } : ex
      ),
      notifications: [
        makeNotification({
          title: `Bulk Admit Cards Issued (${eligible.length} Students)`,
          message: `Approved ${eligible.length} verified exam forms and allocated Block-A Examination Centres for 14 Dec – 22 Dec 2026.`,
          category: 'Examination',
          priority: 'Info',
          dueDate: '2026-12-14',
          referenceId: `BULK-ADM-${eligible.length}`,
          targetRoles: ['exam_controller', 'student', 'university_admin', 'super_admin'],
          actionNav: 'exam_controller',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Examinations',
          'BULK_ADMIT_CARDS_ISSUED',
          `${eligible.length} ADMIT CARDS`,
          `Bulk issued ${eligible.length} examination admit cards.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Bulk issued ${eligible.length} examination Admit Cards.`, 'success');
    return eligible.length;
  };

  const saveExamDecisionReport = (examAppId: string, report: ExamDecisionReport) => {
    setState((prev) => ({
      ...prev,
      examApplications: prev.examApplications.map((ex) => (ex.id === examAppId ? { ...ex, decisionReport: report } : ex)),
      auditLogs: [
        makeAudit(currentUser, 'Examinations', 'EXAM_DECISION_RUN', examAppId, 'Executed calibrated gemini-decision-1 examination eligibility check.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const reconcilePayment = (paymentId: string, newStatus: PaymentTransaction['status']) => {
    const pay = state.payments.find((p) => p.id === paymentId);
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === paymentId ? { ...p, status: newStatus } : p)),
      applications:
        pay && newStatus === 'Verified'
          ? prev.applications.map((a) => (a.paymentTxnId === paymentId ? { ...a, paymentStatus: 'Verified' } : a))
          : prev.applications,
      notifications: pay
        ? [
            makeNotification({
              title: `Fee Transaction ${paymentId} Marked ${newStatus}`,
              message: `${pay.purpose} of INR ${pay.amount.toLocaleString('en-IN')} (${pay.gatewayRef}) reconciled to ${newStatus}.`,
              category: 'Fee & Finance',
              priority: 'Info',
              feeAmount: pay.amount,
              referenceId: paymentId,
              targetRoles: ['student', 'finance_officer'],
              targetStudentId: pay.studentId,
              actionNav: 'payments',
            }),
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [
        makeAudit(currentUser, 'Finance', `PAYMENT_${newStatus.toUpperCase()}`, paymentId, `Reconciled transaction status to ${newStatus}.`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Transaction ${paymentId} marked as ${newStatus}.`, 'success');
  };

  const bulkReconcilePayments = (paymentIds: string[], newStatus: PaymentTransaction['status']): number => {
    const idSet = new Set(paymentIds);
    const affected = state.payments.filter((p) => idSet.has(p.id) && p.status !== newStatus);
    if (affected.length === 0) return 0;

    const totalAmt = affected.reduce((sum, p) => sum + p.amount, 0);
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (idSet.has(p.id) ? { ...p, status: newStatus } : p)),
      applications:
        newStatus === 'Verified'
          ? prev.applications.map((a) => (a.paymentTxnId && idSet.has(a.paymentTxnId) ? { ...a, paymentStatus: 'Verified' } : a))
          : prev.applications,
      notifications: [
        makeNotification({
          title: `Bulk Fee Reconciliation Complete (${affected.length} Txns)`,
          message: `Reconciled ${affected.length} transactions totalling INR ${totalAmt.toLocaleString('en-IN')} to ${newStatus}.`,
          category: 'Fee & Finance',
          priority: 'Info',
          feeAmount: totalAmt,
          referenceId: `BULK-FIN-${affected.length}`,
          targetRoles: ['finance_officer', 'super_admin', 'department_admin'],
          actionNav: 'finance',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Finance',
          `BULK_PAYMENT_${newStatus.toUpperCase()}`,
          `${affected.length} TXNS`,
          `Bulk reconciled ${affected.length} payment transactions (INR ${totalAmt.toLocaleString('en-IN')}) to ${newStatus}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Bulk reconciled ${affected.length} transactions (INR ${totalAmt.toLocaleString('en-IN')}).`, 'success');
    return affected.length;
  };

  const simulateDuplicateCallback = (paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId ? { ...p, duplicateAttemptsBlocked: p.duplicateAttemptsBlocked + 1 } : p
      ),
      auditLogs: [
        makeAudit(
          currentUser,
          'Finance',
          'DUPLICATE_CALLBACK_BLOCKED',
          paymentId,
          'Idempotency key match intercepted duplicate gateway callback (TC-006).'
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Duplicate callback on ${paymentId} blocked idempotently — zero duplicate posting.`, 'info');
  };

  const processRefundRequest = (refundId: string, decision: 'Approved' | 'Rejected' | 'Processed') => {
    const req = state.refunds.find((r) => r.id === refundId);
    setState((prev) => ({
      ...prev,
      refunds: prev.refunds.map((r) =>
        r.id === refundId ? { ...r, status: decision, reviewedBy: currentUser?.name ?? 'Finance Officer' } : r
      ),
      payments:
        decision === 'Processed' && req
          ? prev.payments.map((p) => (p.id === req.paymentId ? { ...p, status: 'Refunded' } : p))
          : prev.payments,
      notifications: req
        ? [
            makeNotification({
              title: `Refund ${refundId} Marked ${decision}`,
              message: `Refund of INR ${req.amount.toLocaleString('en-IN')} against ${req.paymentId} has been ${decision.toLowerCase()}.`,
              category: 'Fee & Finance',
              priority: 'Info',
              feeAmount: req.amount,
              referenceId: refundId,
              targetRoles: ['student', 'finance_officer'],
              targetStudentId: req.studentId,
              actionNav: 'payments',
            }),
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [
        makeAudit(currentUser, 'Finance', `REFUND_${decision.toUpperCase()}`, refundId, `Refund request marked ${decision}.`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Refund request ${refundId} updated to ${decision}.`, 'success');
  };

  const createRefundRequest = (paymentId: string, reason: string) => {
    const payment = state.payments.find((p) => p.id === paymentId);
    if (!payment) return;
    const nextRefNum = nextSeqFromIds(state.refunds.map((r) => r.id), 1);
    const id = `REF-2026-${String(nextRefNum).padStart(3, '0')}`;
    const newRefund: RefundRequest = {
      id,
      paymentId,
      studentId: payment.studentId,
      studentName: payment.studentName,
      amount: payment.amount,
      reason,
      status: 'Pending',
      requestedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      refunds: [newRefund, ...prev.refunds],
      notifications: [
        makeNotification({
          title: `New Refund Request ${id}`,
          message: `${payment.studentName} requested INR ${payment.amount.toLocaleString('en-IN')} refund on ${paymentId}.`,
          category: 'Fee & Finance',
          priority: 'Action Required',
          feeAmount: payment.amount,
          referenceId: id,
          targetRoles: ['finance_officer', 'super_admin'],
          actionNav: 'finance',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(currentUser, 'Finance', 'REFUND_REQUESTED', id, `Refund requested for ${paymentId}: ${reason}`),
        ...prev.auditLogs,
      ],
    }));
    notify(`Refund request ${id} submitted to Finance Officer.`, 'success');
  };

  const createGrievanceTicket: PortalContextValue['createGrievanceTicket'] = (input) => {
    const nextGrvNum = nextSeqFromIds(state.grievances.map((g) => g.id), 417);
    const id = `GRV-2026-${String(nextGrvNum).padStart(4, '0')}`;
    const now = new Date();
    const policies = state.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;
    const collegeDays = getSlaDaysForTier(policies, input.category, 0);
    const slaHours = collegeDays * 24;
    const deadline = new Date(now.getTime() + slaHours * 3600 * 1000);
    const matchedPolicy = policies.find((p) => p.category === input.category);
    const queue =
      matchedPolicy?.defaultQueue ??
      (input.category === 'Payment & Refund' || input.category === 'Fees / Scholarships'
        ? 'finance_reconciliation'
        : input.category === 'Examination'
          ? 'examination_branch'
          : input.category === 'Certificates / DigiLocker' || input.category === 'Registration'
            ? 'university_cell'
            : 'college_desk');

    const ticket: GrievanceTicket = {
      id,
      studentId: input.studentId ?? currentUser?.studentId ?? 'STU-2026-001',
      studentName: input.studentName ?? currentUser?.name ?? 'Ananya Verma',
      universityId: input.universityId,
      collegeId: input.collegeId,
      sessionId: input.sessionId ?? (selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId),
      category: input.category,
      subject: input.subject,
      description: input.description,
      assignedQueue: queue,
      assignedToName: 'Dr. P. K. Mohanty (College Nodal Officer)',
      assignedToRole: 'College Nodal Officer',
      priority: input.priority ?? 'Medium',
      status: 'Submitted',
      escalationLevel: 0,
      attachmentName: input.attachmentName,
      createdAt: now.toISOString(),
      slaDeadline: deadline.toISOString(),
      slaHoursRemaining: slaHours,
      comments: [],
    };

    setState((prev) => ({
      ...prev,
      grievances: [ticket, ...prev.grievances],
      notifications: [
        makeNotification({
          title: `Grievance Registered — ${id}`,
          message: `${input.subject} (${input.category}) mapped to College Nodal Desk with ${collegeDays}-day SLA.`,
          category: 'Grievance',
          priority: 'Action Required',
          dueDate: deadline.toISOString().slice(0, 10),
          subjectOrCourse: input.category,
          referenceId: id,
          targetRoles: ['helpdesk_operator', 'college_admin', 'student'],
          targetStudentId: ticket.studentId,
          universityId: ticket.universityId,
          collegeId: ticket.collegeId,
          actionNav: 'helpdesk',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Helpdesk',
          'GRIEVANCE_CREATED',
          id,
          `Logged ticket: ${input.subject} (${input.category}, ${collegeDays}d College SLA).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Grievance ticket ${id} registered with ${collegeDays}-day College SLA.`, 'success');
    return ticket;
  };

  const updateGrievanceTicket: PortalContextValue['updateGrievanceTicket'] = (
    ticketId,
    updates,
    commentText,
    isInternal = false
  ) => {
    const target = state.grievances.find((g) => g.id === ticketId);
    const nowIso = new Date().toISOString();
    const enrichedUpdates: Partial<GrievanceTicket> = {
      ...updates,
      ...(updates.status === 'Resolved' ? { resolvedAt: nowIso } : {}),
      ...(updates.status === 'Closed' ? { closedAt: nowIso } : {}),
    };

    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) => {
        if (g.id !== ticketId) return g;
        const comments = commentText
          ? [
              ...g.comments,
              {
                id: `CMT-${Date.now()}`,
                authorName: currentUser?.name ?? 'Helpdesk Officer',
                authorRole: currentUser?.role ?? 'helpdesk_operator',
                message: commentText,
                createdAt: nowIso,
                isInternal,
              },
            ]
          : g.comments;
        return { ...g, ...enrichedUpdates, comments };
      }),
      notifications:
        target && !isInternal
          ? [
              makeNotification({
                title: `Grievance ${ticketId} Updated (${updates.status ?? target.status})`,
                message: commentText || `Ticket status changed to ${updates.status ?? target.status}.`,
                category: 'Grievance',
                priority: updates.status === 'Escalated' ? 'Urgent' : 'Info',
                referenceId: ticketId,
                targetRoles: ['student', 'helpdesk_operator'],
                targetStudentId: target.studentId,
                actionNav: 'grievances',
              }),
              ...prev.notifications,
            ]
          : prev.notifications,
      auditLogs: [
        makeAudit(
          currentUser,
          'Helpdesk',
          isInternal ? 'GRIEVANCE_INTERNAL_NOTE' : 'GRIEVANCE_UPDATED',
          ticketId,
          `Updated ticket ${updates.status ? `status=${updates.status}` : ''} ${updates.assignedToName ? `assignee=${updates.assignedToName}` : ''}`.trim()
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(isInternal ? `Internal officer note saved on ${ticketId}.` : `Ticket ${ticketId} updated.`, 'success');
  };

  const escalateGrievanceTicket: PortalContextValue['escalateGrievanceTicket'] = (
    ticketId,
    reason,
    auto = false
  ) => {
    const target = state.grievances.find((g) => g.id === ticketId);
    if (!target) return;
    const next = getNextEscalationTier(target.escalationLevel);
    if (!next) {
      notify(`Ticket ${ticketId} is already at the highest State Chancellor escalation tier.`, 'warning');
      return;
    }

    const fromTier = getTierFromEscalationLevel(target.escalationLevel);
    const policies = state.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;
    const nextDays = getSlaDaysForTier(policies, target.category, next.nextLevel);
    const now = new Date();
    const newDeadline = new Date(now.getTime() + nextDays * 24 * 3600 * 1000);
    const nextAssignee =
      next.nextLevel === 1
        ? 'Prof. Meera Nair (University Grievance Committee)'
        : 'IAS Rajeshwar Prasad (State Chancellor Escalation Cell)';
    const nextRole = next.nextLevel === 1 ? 'University Nodal Officer' : 'State Chancellor Nodal Officer';
    const escEntry = {
      fromTier,
      toTier: next.tier,
      escalatedAt: now.toISOString(),
      escalatedBy: auto ? 'Automated SLA Escalation Engine' : currentUser?.name ?? 'Nodal Officer',
      reason: reason.trim() || `Escalated from ${fromTier} to ${next.tier} level.`,
      auto,
    };

    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) =>
        g.id === ticketId
          ? {
              ...g,
              status: 'Escalated',
              priority: next.nextLevel === 2 ? 'Critical' : 'High',
              escalationLevel: next.nextLevel,
              assignedQueue: next.queue,
              assignedToName: nextAssignee,
              assignedToRole: nextRole,
              slaDeadline: newDeadline.toISOString(),
              slaHoursRemaining: nextDays * 24,
              escalationHistory: [...(g.escalationHistory ?? []), escEntry],
              comments: [
                ...g.comments,
                {
                  id: `CMT-ESC-${Date.now()}`,
                  authorName: escEntry.escalatedBy,
                  authorRole: currentUser?.role ?? 'helpdesk_operator',
                  message: `Escalated from ${fromTier} → ${next.tier} (${nextDays}-day SLA): ${escEntry.reason}`,
                  createdAt: now.toISOString(),
                },
              ],
            }
          : g
      ),
      notifications: [
        makeNotification({
          title: `Grievance Escalated to ${next.tier} — ${ticketId}`,
          message: `${target.subject} escalated from ${fromTier} to ${next.tier} desk.`,
          category: 'Grievance',
          priority: 'Urgent',
          referenceId: ticketId,
          targetRoles: ['student', 'helpdesk_operator', 'university_admin', 'super_admin'],
          targetStudentId: target.studentId,
          actionNav: 'helpdesk',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Helpdesk',
          auto ? 'GRIEVANCE_AUTO_ESCALATED' : 'GRIEVANCE_ESCALATED',
          ticketId,
          `${fromTier} → ${next.tier}: ${escEntry.reason}`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Ticket ${ticketId} escalated from ${fromTier} to ${next.tier} (${nextDays}-day SLA).`, 'warning');
  };

  const autoEscalateOverdueGrievances: PortalContextValue['autoEscalateOverdueGrievances'] = () => {
    const policies = state.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;
    const overdueCandidates = state.grievances.filter(
      (g) =>
        g.status !== 'Resolved' &&
        g.status !== 'Closed' &&
        (g.escalationLevel ?? 0) < 2 &&
        !isSlaCompliant(g, policies)
    );
    if (overdueCandidates.length === 0) {
      notify('No unresolved overdue tickets eligible for next-tier SLA auto-escalation.', 'info');
      return 0;
    }
    overdueCandidates.forEach((t) => {
      escalateGrievanceTicket(
        t.id,
        'Auto-escalated due to SLA breach beyond configured institutional threshold.',
        true
      );
    });
    return overdueCandidates.length;
  };

  const submitGrievanceFeedback: PortalContextValue['submitGrievanceFeedback'] = (
    ticketId,
    rating,
    comment,
    action
  ) => {
    const nowIso = new Date().toISOString();
    const cleanRating = Math.min(5, Math.max(1, Math.round(rating)));
    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) => {
        if (g.id !== ticketId) return g;
        if (action === 'reopen') {
          return {
            ...g,
            status: 'Reopened',
            studentFeedback: {
              rating: cleanRating,
              comment: comment.trim() || 'Student requested reopening for follow-up review.',
              submittedAt: nowIso,
            },
            comments: [
              ...g.comments,
              {
                id: `CMT-REOPEN-${Date.now()}`,
                authorName: g.studentName,
                authorRole: 'student',
                message: `Reopened by student (${cleanRating}/5★): ${comment.trim() || 'Resolution did not fully resolve the issue.'}`,
                createdAt: nowIso,
              },
            ],
          };
        }
        return {
          ...g,
          status: 'Closed',
          closedAt: nowIso,
          studentFeedback: {
            rating: cleanRating,
            comment: comment.trim() || 'Satisfied with resolution.',
            submittedAt: nowIso,
          },
          comments: [
            ...g.comments,
            {
              id: `CMT-CLOSE-${Date.now()}`,
              authorName: g.studentName,
              authorRole: 'student',
              message: `Closed by student with ${cleanRating}/5★ satisfaction rating${comment.trim() ? `: ${comment.trim()}` : '.'}`,
              createdAt: nowIso,
            },
          ],
        };
      }),
      auditLogs: [
        makeAudit(
          currentUser,
          'Helpdesk',
          action === 'reopen' ? 'GRIEVANCE_REOPENED' : 'GRIEVANCE_CLOSED_WITH_FEEDBACK',
          ticketId,
          `Student rated ${cleanRating}/5★ and marked ticket ${action === 'reopen' ? 'Reopened' : 'Closed'}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(
      action === 'reopen'
        ? `Ticket ${ticketId} reopened and returned to Nodal Desk.`
        : `Thank you! Ticket ${ticketId} closed with ${cleanRating}/5★ rating.`,
      action === 'reopen' ? 'warning' : 'success'
    );
  };

  const updateGrievanceSlaPolicy: PortalContextValue['updateGrievanceSlaPolicy'] = (
    category,
    updates
  ) => {
    setState((prev) => {
      const currentList = prev.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;
      const nextPolicies = currentList.map((p) =>
        p.category === category ? { ...p, ...updates } : p
      );
      return {
        ...prev,
        grievanceSlaPolicies: nextPolicies,
        auditLogs: [
          makeAudit(
            currentUser,
            'Helpdesk',
            'SLA_POLICY_UPDATED',
            category,
            `Updated SLA days for ${category}: ${JSON.stringify(updates)}`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    notify(`Updated SLA policy timeline for ${category}.`, 'success');
  };

  const bulkUpdateGrievances = (
    ticketIds: string[],
    updates: Partial<GrievanceTicket>,
    commentText?: string
  ): number => {
    const idSet = new Set(ticketIds);
    const affected = state.grievances.filter((g) => idSet.has(g.id));
    if (affected.length === 0) return 0;

    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) => {
        if (!idSet.has(g.id)) return g;
        const comments = commentText
          ? [
              ...g.comments,
              {
                id: `CMT-${Date.now()}-${Math.floor(Math.random() * 100)}`,
                authorName: currentUser?.name ?? 'Helpdesk Officer',
                authorRole: currentUser?.role ?? 'helpdesk_operator',
                message: commentText,
                createdAt: new Date().toISOString(),
              },
            ]
          : g.comments;
        return { ...g, ...updates, comments };
      }),
      notifications: [
        makeNotification({
          title: `Bulk Grievance Update (${affected.length} Tickets)`,
          message: `Updated ${affected.length} tickets to ${updates.status ?? 'updated state'}.`,
          category: 'Grievance',
          priority: updates.status === 'Escalated' ? 'Urgent' : 'Info',
          referenceId: `BULK-GRV-${affected.length}`,
          targetRoles: ['helpdesk_operator', 'super_admin', 'department_admin'],
          actionNav: 'helpdesk',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Helpdesk',
          'BULK_GRIEVANCE_UPDATED',
          `${affected.length} TICKETS`,
          `Bulk updated ${affected.length} grievances (${updates.status ?? 'modified'}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Bulk updated ${affected.length} grievance tickets.`, 'success');
    return affected.length;
  };

  const saveGrievanceDecisionReport = (ticketId: string, report: GrievanceDecisionReport) => {
    setState((prev) => ({
      ...prev,
      grievances: prev.grievances.map((g) => (g.id === ticketId ? { ...g, decisionReport: report } : g)),
      auditLogs: [
        makeAudit(currentUser, 'Helpdesk', 'GRIEVANCE_TRIAGE_RUN', ticketId, 'Executed calibrated gemini-decision-1 auto-routing and SLA urgency scoring.'),
        ...prev.auditLogs,
      ],
    }));
  };

  const publishNotice: PortalContextValue['publishNotice'] = (noticeInput) => {
    const nextNum = nextSeqFromIds(state.notices.map((n) => n.id), 1);
    const activeSes =
      noticeInput.sessionId ?? (selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId);
    const yrTag = activeSes.replace('SES-', '').slice(0, 4) || '2026';
    const id = `NOT-${yrTag}-${String(nextNum).padStart(2, '0')}`;
    const audience = noticeInput.targetAudience ?? 'All';
    const targetRoles: PortalNotification['targetRoles'] =
      audience === 'Students'
        ? ['student']
        : audience === 'Colleges'
          ? ['college_admin', 'admission_officer', 'university_admin']
          : audience === 'Exam Cell'
            ? ['exam_controller', 'registrar', 'student']
            : 'ALL';

    const newNotice: NoticeCircular = {
      ...noticeInput,
      id,
      sessionId: activeSes,
      targetAudience: audience,
      priority: noticeInput.priority ?? 'Important',
      publishedAt: new Date().toISOString().slice(0, 10),
      publishedBy: currentUser?.designation ?? 'Portal Administrator',
      active: true,
    };
    setState((prev) => ({
      ...prev,
      notices: [newNotice, ...prev.notices],
      notifications: [
        makeNotification({
          title: `[${activeSes.replace('SES-', '')}] ${noticeInput.title}`,
          message: noticeInput.summary,
          category:
            noticeInput.category === 'Examination'
              ? 'Examination'
              : noticeInput.category === 'Finance'
                ? 'Fee & Finance'
                : noticeInput.category === 'Merit List'
                  ? 'Merit & Seat'
                  : 'Admin Notice',
          priority:
            noticeInput.priority === 'Urgent'
              ? 'Urgent'
              : noticeInput.priority === 'Important'
                ? 'Action Required'
                : 'Info',
          dueDate: noticeInput.dueDate,
          referenceId: id,
          targetRoles,
          universityId: noticeInput.universityId,
          collegeId: noticeInput.collegeId,
          actionNav: 'notices',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Notifications',
          'NOTICE_PUBLISHED',
          id,
          `Published ${noticeInput.scope} circular (${activeSes} · ${audience}): ${noticeInput.title}`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Circular ${id} broadcast to ${audience} for ${activeSes.replace('SES-', '')}.`, 'success');
  };

  const distributeSeatsByPolicy = (total: number): CategorySeatMatrix => {
    const safeTotal = Math.max(5, Math.round(total));
    const obc = Math.round(safeTotal * 0.27);
    const sc = Math.round(safeTotal * 0.15);
    const st = Math.round(safeTotal * 0.08);
    const ews = Math.round(safeTotal * 0.1);
    const open = Math.max(1, safeTotal - (obc + sc + st + ews));
    return { open, obc, sc, st, ews };
  };

  const syncCollegeRollupFromCourses = (colleges: College[], courses: Course[], targetCollegeId: string): College[] => {
    const colCourses = courses.filter((c) => c.collegeId === targetCollegeId);
    if (colCourses.length === 0) return colleges;

    const sumSeats: CategorySeatMatrix = { open: 0, obc: 0, sc: 0, st: 0, ews: 0 };
    const cutoffTotals: CategoryCutoffMarks = { open: 0, obc: 0, sc: 0, st: 0, ews: 0 };
    let cutoffCount = 0;

    for (const c of colCourses) {
      const s = c.categorySeats ?? distributeSeatsByPolicy(c.totalSeats);
      sumSeats.open += s.open;
      sumSeats.obc += s.obc;
      sumSeats.sc += s.sc;
      sumSeats.st += s.st;
      sumSeats.ews += s.ews;
      if (c.categoryCutoffs) {
        cutoffTotals.open += c.categoryCutoffs.open;
        cutoffTotals.obc += c.categoryCutoffs.obc;
        cutoffTotals.sc += c.categoryCutoffs.sc;
        cutoffTotals.st += c.categoryCutoffs.st;
        cutoffTotals.ews += c.categoryCutoffs.ews;
        cutoffCount += 1;
      }
    }

    const avgCutoffs: CategoryCutoffMarks | undefined =
      cutoffCount > 0
        ? {
            open: Number((cutoffTotals.open / cutoffCount).toFixed(1)),
            obc: Number((cutoffTotals.obc / cutoffCount).toFixed(1)),
            sc: Number((cutoffTotals.sc / cutoffCount).toFixed(1)),
            st: Number((cutoffTotals.st / cutoffCount).toFixed(1)),
            ews: Number((cutoffTotals.ews / cutoffCount).toFixed(1)),
          }
        : undefined;

    return colleges.map((col) => {
      if (col.id !== targetCollegeId) return col;
      const existingBranches = col.trainingBranches ?? [];
      const mergedBranches = Array.from(new Set([...existingBranches, ...colCourses.map((c) => c.name)]));
      return {
        ...col,
        categorySeats: sumSeats,
        categoryCutoffs: avgCutoffs ?? col.categoryCutoffs,
        trainingBranches: mergedBranches,
      };
    });
  };

  const addInstitutionRecord: PortalContextValue['addInstitutionRecord'] = (type, record) => {
    setState((prev) => {
      if (type === 'university') {
        const rawUni = record as University;
        const uni: University = {
          ...rawUni,
          admissionSteps:
            rawUni.admissionSteps && rawUni.admissionSteps.length > 0
              ? rawUni.admissionSteps
              : buildDefaultAdmissionSteps(rawUni.id, 'cap'),
        };
        return {
          ...prev,
          universities: [...prev.universities, uni],
          auditLogs: [makeAudit(currentUser, 'Master Data', 'UNIVERSITY_ADDED', uni.id, `Added university ${uni.name}`), ...prev.auditLogs],
        };
      }
      if (type === 'college') {
        const rawCol = record as College;
        const stepMode =
          rawCol.institutionType === 'Junior College / School'
            ? 'school'
            : rawCol.institutionType === 'Skill & Vocational Institute'
              ? 'skill'
              : 'cap';
        const col: College = {
          ...rawCol,
          categorySeats: rawCol.categorySeats ?? distributeSeatsByPolicy(60),
          categoryCutoffs: rawCol.categoryCutoffs ?? { open: 75, obc: 69, sc: 62, st: 58, ews: 71 },
          admissionSteps:
            rawCol.admissionSteps && rawCol.admissionSteps.length > 0
              ? rawCol.admissionSteps
              : buildDefaultAdmissionSteps(rawCol.id, stepMode),
        };
        return {
          ...prev,
          colleges: [...prev.colleges, col],
          auditLogs: [makeAudit(currentUser, 'Master Data', 'COLLEGE_ADDED', col.id, `Added ${col.category} institute ${col.name}`), ...prev.auditLogs],
        };
      }
      const rawCrs = record as Course;
      const seats = rawCrs.categorySeats ?? distributeSeatsByPolicy(rawCrs.totalSeats);
      const totalFromSeats = seats.open + seats.obc + seats.sc + seats.st + seats.ews;
      const crs: Course = {
        ...rawCrs,
        categorySeats: seats,
        totalSeats: totalFromSeats,
        categoryCutoffs: rawCrs.categoryCutoffs ?? { open: 78, obc: 72, sc: 64, st: 60, ews: 74 },
      };
      const nextCourses = [...prev.courses, crs];
      const nextColleges = syncCollegeRollupFromCourses(prev.colleges, nextCourses, crs.collegeId);
      return {
        ...prev,
        colleges: nextColleges,
        courses: nextCourses,
        auditLogs: [makeAudit(currentUser, 'Master Data', 'COURSE_ADDED', crs.id, `Added ${crs.level} branch/course ${crs.name} (${crs.totalSeats} seats)`), ...prev.auditLogs],
      };
    });
    notify(`New ${type} record saved to master directory.`, 'success');
  };

  const updateUniversity: PortalContextValue['updateUniversity'] = (universityId, updates) => {
    setState((prev) => ({
      ...prev,
      universities: prev.universities.map((u) => (u.id === universityId ? { ...u, ...updates } : u)),
      auditLogs: [
        makeAudit(
          currentUser,
          'Master Data',
          'UNIVERSITY_UPDATED',
          universityId,
          `Updated university master record (${Object.keys(updates).join(', ')}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`University ${universityId} master record updated.`, 'success');
  };

  const updateCollege: PortalContextValue['updateCollege'] = (collegeId, updates) => {
    setState((prev) => ({
      ...prev,
      colleges: prev.colleges.map((c) => (c.id === collegeId ? { ...c, ...updates } : c)),
      auditLogs: [
        makeAudit(
          currentUser,
          'Master Data',
          'COLLEGE_UPDATED',
          collegeId,
          `Updated institute master record (${Object.keys(updates).join(', ')}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Institute ${collegeId} master record updated.`, 'success');
  };

  const upsertAcademicSession: PortalContextValue['upsertAcademicSession'] = (session) => {
    const exists = state.sessions.some((s) => s.id === session.id);
    setState((prev) => ({
      ...prev,
      sessions: exists
        ? prev.sessions.map((s) =>
            s.id === session.id ? session : session.active ? { ...s, active: false } : s
          )
        : [session, ...prev.sessions.map((s) => (session.active ? { ...s, active: false } : s))],
      auditLogs: [
        makeAudit(
          currentUser,
          'Master Data',
          exists ? 'SESSION_UPDATED' : 'SESSION_CREATED',
          session.id,
          `${exists ? 'Updated' : 'Configured'} academic session ${session.label} (Apps=${session.applicationOpen ? 'Open' : 'Closed'}, Correction=${session.correctionWindowOpen ? 'Open' : 'Closed'}).`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Academic session ${session.label} saved.`, 'success');
  };

  const updateCourse: PortalContextValue['updateCourse'] = (courseId, updates) => {
    setState((prev) => {
      const target = prev.courses.find((c) => c.id === courseId);
      if (!target) return prev;

      let nextUpdates = { ...updates };
      if (updates.categorySeats) {
        const s = updates.categorySeats;
        const sum = s.open + s.obc + s.sc + s.st + s.ews;
        nextUpdates = {
          ...nextUpdates,
          totalSeats: Math.max(target.filledSeats, sum),
        };
      } else if (typeof updates.totalSeats === 'number' && updates.totalSeats !== target.totalSeats) {
        nextUpdates = {
          ...nextUpdates,
          categorySeats: distributeSeatsByPolicy(Math.max(target.filledSeats, updates.totalSeats)),
        };
      }

      const nextCourses = prev.courses.map((c) => (c.id === courseId ? { ...c, ...nextUpdates } : c));
      const nextColleges = syncCollegeRollupFromCourses(prev.colleges, nextCourses, target.collegeId);

      return {
        ...prev,
        colleges: nextColleges,
        courses: nextCourses,
        auditLogs: [
          makeAudit(
            currentUser,
            'Master Data',
            'COURSE_UPDATED',
            courseId,
            `Updated branch/course configuration (${Object.keys(nextUpdates).join(', ')}).`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    notify(`Branch / Programme ${courseId} updated and institute seat matrix synced.`, 'success');
  };

  const saveEligibilityRule: PortalContextValue['saveEligibilityRule'] = (ruleInput, changeNote) => {
    const existing = ruleInput.id
      ? state.eligibilityRules.find((r) => r.id === ruleInput.id)
      : state.eligibilityRules.find(
          (r) =>
            r.courseId === ruleInput.courseId &&
            (r.sessionId ?? 'SES-2026-27') === (ruleInput.sessionId ?? 'SES-2026-27')
        );

    const bumpVersion = (currentVer: string, sessionId?: string): string => {
      const match = currentVer.match(/v(\d+)\.(\d+)/i);
      const sesShort = (sessionId ?? 'SES-2026-27').replace('SES-', '');
      if (match) {
        return `v${match[1]}.${Number(match[2]) + 1} (${sesShort})`;
      }
      return `v1.1 (${sesShort})`;
    };

    const actorLabel = currentUser ? `${currentUser.name} (${currentUser.designation})` : 'Academic Council';

    if (existing) {
      const nextVersion = ruleInput.version?.trim() || bumpVersion(existing.version, ruleInput.sessionId ?? existing.sessionId);
      const archivedEntry = {
        version: existing.version,
        effectiveDate: existing.effectiveDate,
        minMarksGeneral: existing.minMarksGeneral,
        minMarksReserved: existing.minMarksReserved,
        qualifyingExam: existing.qualifyingExam,
        requiredStreams: existing.requiredStreams,
        requiredSubjects: existing.requiredSubjects,
        updatedBy: existing.updatedBy ?? 'Academic Council',
        changeNote: changeNote.trim() || `Superseded by ${nextVersion}`,
      };
      const updatedRule: EligibilityRule = {
        ...existing,
        ...ruleInput,
        id: existing.id,
        version: nextVersion,
        updatedBy: actorLabel,
        history: [archivedEntry, ...(existing.history ?? [])],
      };

      setState((prev) => ({
        ...prev,
        eligibilityRules: prev.eligibilityRules.map((r) => (r.id === existing.id ? updatedRule : r)),
        auditLogs: [
          makeAudit(
            currentUser,
            'Eligibility Rules',
            'RULE_VERSION_PUBLISHED',
            existing.id,
            `Published ${nextVersion} (eff. ${updatedRule.effectiveDate}) for ${updatedRule.courseId}. Note: ${changeNote || 'Rule criteria updated.'}`
          ),
          ...prev.auditLogs,
        ],
      }));
      notify(`Eligibility rule updated to ${nextVersion} (previous version archived).`, 'success');
    } else {
      const seq = nextSeqFromIds(state.eligibilityRules.map((r) => r.id), 1);
      const id = `RULE-${String(seq).padStart(3, '0')}`;
      const sesShort = (ruleInput.sessionId ?? 'SES-2026-27').replace('SES-', '');
      const version = ruleInput.version?.trim() || `v1.0 (${sesShort})`;
      const createdRule: EligibilityRule = {
        ...ruleInput,
        id,
        version,
        updatedBy: actorLabel,
        history: [],
      };
      setState((prev) => ({
        ...prev,
        eligibilityRules: [createdRule, ...prev.eligibilityRules],
        auditLogs: [
          makeAudit(
            currentUser,
            'Eligibility Rules',
            'RULE_CREATED',
            id,
            `Configured ${version} (eff. ${createdRule.effectiveDate}) for ${createdRule.courseId}.`
          ),
          ...prev.auditLogs,
        ],
      }));
      notify(`Eligibility rule ${id} (${version}) published.`, 'success');
    }
  };

  const submitMasterChangeRequest: PortalContextValue['submitMasterChangeRequest'] = (reqInput) => {
    const seq = nextSeqFromIds(state.masterChangeRequests.map((m) => m.id), 1);
    const id = `MCR-2026-${String(seq).padStart(3, '0')}`;
    const newReq: MasterChangeRequest = {
      ...reqInput,
      id,
      requestedBy: currentUser?.name ?? 'Authorized Officer',
      requestedRole: currentUser?.role ?? 'university_admin',
      requestedAt: new Date().toISOString(),
      status: 'Pending',
    };
    setState((prev) => ({
      ...prev,
      masterChangeRequests: [newReq, ...prev.masterChangeRequests],
      notifications: [
        makeNotification({
          title: `Master-Data Approval Requested (${id})`,
          message: `${newReq.title} submitted by ${newReq.requestedBy}.`,
          category: 'Admin Notice',
          priority: 'Action Required',
          referenceId: id,
          targetRoles: ['super_admin', 'department_admin'],
          actionNav: 'master_data',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Master Data',
          'MASTER_CHANGE_SUBMITTED',
          id,
          `Submitted ${reqInput.entityType} ${reqInput.actionType} request: ${reqInput.title}`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Controlled master-data change request ${id} queued for approval.`, 'success');
  };

  const reviewMasterChangeRequest: PortalContextValue['reviewMasterChangeRequest'] = (
    reqId,
    decision,
    remarks
  ) => {
    const req = state.masterChangeRequests.find((m) => m.id === reqId);
    if (!req) return;
    const reviewer = currentUser ? `${currentUser.name} (${currentUser.designation})` : 'Approving Authority';
    const now = new Date().toISOString();

    setState((prev) => {
      let nextCourses = prev.courses;
      let nextColleges = prev.colleges;
      if (decision === 'Approved' && req.appliedDelta) {
        if (req.appliedDelta.courseId && req.appliedDelta.seatIncrease) {
          nextCourses = prev.courses.map((c) =>
            c.id === req.appliedDelta?.courseId
              ? { ...c, totalSeats: c.totalSeats + (req.appliedDelta?.seatIncrease ?? 0) }
              : c
          );
        }
        if (req.appliedDelta.collegeId && req.appliedDelta.approveCollege) {
          nextColleges = prev.colleges.map((c) =>
            c.id === req.appliedDelta?.collegeId ? { ...c, approvalStatus: 'Approved', active: true } : c
          );
        }
      }

      return {
        ...prev,
        courses: nextCourses,
        colleges: nextColleges,
        masterChangeRequests: prev.masterChangeRequests.map((m) =>
          m.id === reqId
            ? {
                ...m,
                status: decision,
                reviewedBy: reviewer,
                reviewedAt: now,
                reviewRemarks: remarks.trim() || `${decision} via controlled master-data approval workflow.`,
              }
            : m
        ),
        auditLogs: [
          makeAudit(
            currentUser,
            'Master Data',
            decision === 'Approved' ? 'MASTER_CHANGE_APPROVED' : 'MASTER_CHANGE_REJECTED',
            reqId,
            `${decision} master-data request "${req.title}". ${remarks.trim()}`
          ),
          ...prev.auditLogs,
        ],
      };
    });
    notify(
      decision === 'Approved'
        ? `Change request ${reqId} approved and applied to master records.`
        : `Change request ${reqId} rejected with audit remarks.`,
      decision === 'Approved' ? 'success' : 'warning'
    );
  };

  const toggleUserStatus = (userId: string) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, active: !u.active } : u)),
      auditLogs: [makeAudit(currentUser, 'RBAC Governance', 'USER_STATUS_TOGGLED', userId, 'Toggled user active status.'), ...prev.auditLogs],
    }));
    notify('User account status updated.', 'info');
  };

  const bulkImportStudents = (rows: BulkStudentImportRow[]): BulkImportSummary => {
    const existingEmails = new Set(state.students.map((s) => s.email.toLowerCase()));
    let stuSeq = nextSeqFromIds(state.students.map((s) => s.id), 1);
    let appSeq = nextSeqFromIds(state.applications.map((a) => a.id), 101);
    let txnSeq = nextSeqFromIds(state.payments.map((p) => p.id), 9300);
    const now = new Date().toISOString();
    const today = now.slice(0, 10);

    const newUsers: UserAccount[] = [];
    const newStudents: StudentProfile[] = [];
    const newApplications: AdmissionApplication[] = [];
    const newPayments: PaymentTransaction[] = [];
    const createdStudentIds: string[] = [];
    let skippedCount = 0;

    for (const row of rows) {
      const normalizedEmail = row.email.trim().toLowerCase();
      if (!row.fullName.trim() || !normalizedEmail || existingEmails.has(normalizedEmail)) {
        skippedCount += 1;
        continue;
      }

      const course =
        state.courses.find((c) => c.code.toLowerCase() === row.courseCode.trim().toLowerCase()) ??
        state.courses.find((c) => c.id.toLowerCase() === row.courseCode.trim().toLowerCase()) ??
        state.courses[0];

      if (!course) {
        skippedCount += 1;
        continue;
      }

      existingEmails.add(normalizedEmail);
      const studentId = `STU-2026-${String(stuSeq).padStart(3, '0')}`;
      const userId = `USR-STU-${String(stuSeq).padStart(2, '0')}`;
      const appId = `APP-2026-${String(appSeq).padStart(5, '0')}`;
      const txnId = `TXN-2026-${txnSeq}`;
      const feeStatus = row.feeStatus ?? 'Verified';

      newUsers.push({
        id: userId,
        name: row.fullName.trim(),
        email: normalizedEmail,
        mobile: row.mobile.trim(),
        role: 'student',
        designation: 'Bulk Imported Student Applicant',
        studentId,
        active: true,
        otpVerified: true,
        lastLogin: now,
      });

      newStudents.push({
        id: studentId,
        userId,
        fullName: row.fullName.trim(),
        fatherName: row.fatherName.trim() || 'Guardian Recorded',
        dob: row.dob || '2007-04-12',
        gender: row.gender,
        category: row.category,
        email: normalizedEmail,
        mobile: row.mobile.trim(),
        address: `${row.district || 'State Capital'} Academic Zone`,
        district: row.district.trim() || 'Capital District',
        aadhaarLast4: String(1000 + ((stuSeq * 571) % 8999)),
        abcId: `ABC-${String(2100 + stuSeq * 13).slice(0, 4)}-${String(4300 + stuSeq * 19).slice(0, 4)}-${String(1100 + stuSeq * 7).slice(0, 4)}`,
        qualifyingExam: course.level === 'PG' ? 'B.Sc. / B.A. Graduation' : '12th Senior Secondary',
        boardOrUniversity: row.boardOrUniversity.trim() || 'State Education Board',
        passingYear: 2026,
        stream: row.stream.trim() || 'Science',
        percentageMarks: Number(row.percentageMarks.toFixed(1)),
        subjectsStudied:
          row.subjectsStudied.length > 0 ? row.subjectsStudied : course.subjects.slice(0, 4),
      });

      newApplications.push({
        id: appId,
        studentId,
        studentName: row.fullName.trim(),
        sessionId: 'SES-2026-27',
        category: row.category,
        qualifyingExam: course.level === 'PG' ? 'B.Sc. / B.A. Graduation' : '12th Senior Secondary',
        boardOrUniversity: row.boardOrUniversity.trim() || 'State Education Board',
        stream: row.stream.trim() || 'Science',
        percentageMarks: Number(row.percentageMarks.toFixed(1)),
        subjectsStudied:
          row.subjectsStudied.length > 0 ? row.subjectsStudied : course.subjects.slice(0, 4),
        preferences: [
          {
            rank: 1,
            universityId: course.universityId,
            collegeId: course.collegeId,
            courseId: course.id,
            subjectCombination: course.subjects.slice(0, 3).join(' + '),
          },
        ],
        documents: [
          { id: `DOC-${appSeq}-1`, docType: 'Photograph', fileName: `${studentId.toLowerCase()}_photo.jpg`, mimeType: 'image/jpeg', sizeKb: 96, uploadedAt: today, verified: 'Pending' },
          { id: `DOC-${appSeq}-2`, docType: 'Signature', fileName: `${studentId.toLowerCase()}_sign.png`, mimeType: 'image/png', sizeKb: 34, uploadedAt: today, verified: 'Pending' },
          { id: `DOC-${appSeq}-3`, docType: '10th Marksheet', fileName: `${studentId.toLowerCase()}_10th.pdf`, mimeType: 'application/pdf', sizeKb: 420, uploadedAt: today, verified: 'Pending' },
          { id: `DOC-${appSeq}-4`, docType: '12th Marksheet', fileName: `${studentId.toLowerCase()}_12th.pdf`, mimeType: 'application/pdf', sizeKb: 510, uploadedAt: today, verified: 'Pending' },
        ],
        status: 'submitted',
        paymentStatus: feeStatus,
        paymentTxnId: txnId,
        applicationFee: course.applicationFee,
        submittedAt: now,
        allottedUniversityId: course.universityId,
        allottedCollegeId: course.collegeId,
        allottedCourseId: course.id,
        scrutinyRemarks: 'Imported via Bulk Student Intake Utility; queued for scrutiny.',
        correctionHistory: [],
      });

      newPayments.push({
        id: txnId,
        idempotencyKey: `IDEM-${appId}-APPFEE`,
        studentId,
        studentName: row.fullName.trim(),
        universityId: course.universityId,
        collegeId: course.collegeId,
        referenceId: appId,
        purpose: 'Application Fee',
        amount: course.applicationFee,
        method: 'NetBanking',
        gatewayRef: `BULKPAY-${Math.floor(10000000 + Math.random() * 89999999)}`,
        status: feeStatus,
        createdAt: now,
        duplicateAttemptsBlocked: 0,
      });

      createdStudentIds.push(studentId);
      stuSeq += 1;
      appSeq += 1;
      txnSeq += 1;
    }

    if (newStudents.length > 0) {
      const totalFees = newPayments.reduce((s, p) => s + p.amount, 0);
      setState((prev) => ({
        ...prev,
        users: [...prev.users, ...newUsers],
        students: [...newStudents, ...prev.students],
        applications: [...newApplications, ...prev.applications],
        payments: [...newPayments, ...prev.payments],
        notifications: [
          makeNotification({
            title: `Bulk Student Import Completed (${newStudents.length} Records)`,
            message: `Imported ${newStudents.length} students & admission applications (${skippedCount} skipped). Total application fee batch: INR ${totalFees.toLocaleString('en-IN')}.`,
            category: 'Bulk & System',
            priority: 'Info',
            feeAmount: totalFees,
            referenceId: `BULK-IMP-${newStudents.length}`,
            targetRoles: ['super_admin', 'department_admin', 'university_admin', 'college_admin', 'admission_officer'],
            actionNav: 'scrutiny',
          }),
          ...prev.notifications,
        ],
        auditLogs: [
          makeAudit(
            currentUser,
            'Bulk Operations',
            'BULK_STUDENTS_IMPORTED',
            `${newStudents.length} STUDENTS`,
            `Bulk imported ${newStudents.length} student profiles, applications, and fee entries (${skippedCount} skipped).`
          ),
          ...prev.auditLogs,
        ],
      }));
      notify(`Successfully imported ${newStudents.length} students and created their applications.`, 'success');
    } else {
      notify('No new students were imported (all rows skipped or duplicate emails).', 'warning');
    }

    return { importedCount: newStudents.length, skippedCount, createdStudentIds };
  };

  const markNotificationRead = (notificationId: string) => {
    const uid = currentUser?.id;
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId && !n.readByUserIds.includes(uid)
          ? { ...n, readByUserIds: [...n.readByUserIds, uid] }
          : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    const uid = currentUser?.id;
    if (!uid) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.readByUserIds.includes(uid) ? n : { ...n, readByUserIds: [...n.readByUserIds, uid] }
      ),
    }));
    notify('All notifications marked as read.', 'info');
  };

  const dismissNotification = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== notificationId),
    }));
  };

  const getVisibleNotifications = (): PortalNotification[] => {
    if (!currentUser) return [];
    return state.notifications.filter((n) => {
      if (n.targetRoles !== 'ALL' && !n.targetRoles.includes(currentUser.role)) return false;
      if (currentUser.role === 'student' && n.targetStudentId && n.targetStudentId !== currentUser.studentId) {
        return false;
      }
      if (currentUser.collegeId && n.collegeId && n.collegeId !== currentUser.collegeId) return false;
      if (currentUser.universityId && n.universityId && n.universityId !== currentUser.universityId) return false;
      return true;
    });
  };

  const getCourseSeatsForSession: PortalContextValue['getCourseSeatsForSession'] = (
    courseId,
    sessionId
  ) => {
    const targetSes =
      sessionId && sessionId !== 'ALL'
        ? sessionId
        : selectedSessionId !== 'ALL'
          ? selectedSessionId
          : 'SES-2026-27';
    const matching = state.seatRevisions.filter(
      (r) => r.courseId === courseId && r.sessionId === targetSes
    );
    const latest = matching[0];
    if (latest) {
      return {
        totalSeats: latest.totalSeats,
        categorySeats: latest.categorySeats,
        version: latest.version,
        regulatoryRef: latest.regulatoryRef,
        effectiveDate: latest.effectiveDate,
      };
    }
    const crs = state.courses.find((c) => c.id === courseId);
    const fallbackSeats = crs?.categorySeats ?? distributeSeatsByPolicy(crs?.totalSeats ?? 60);
    return {
      totalSeats: crs?.totalSeats ?? 60,
      categorySeats: fallbackSeats,
      version: 'v1.0',
    };
  };

  const getCourseFeeForSession: PortalContextValue['getCourseFeeForSession'] = (
    courseId,
    sessionId
  ) => {
    const targetSes =
      sessionId && sessionId !== 'ALL'
        ? sessionId
        : selectedSessionId !== 'ALL'
          ? selectedSessionId
          : 'SES-2026-27';
    const matching = state.feeSchedules.filter(
      (f) => f.courseId === courseId && f.sessionId === targetSes
    );
    if (matching[0]) return matching[0];
    const crs = state.courses.find((c) => c.id === courseId);
    const admFee = crs?.admissionFee ?? 4000;
    const tuitionFee = Math.round((admFee * 1.45) / 50) * 50;
    const devFee = Math.round((admFee * 0.25) / 50) * 50;
    const examFee = crs?.examFee ?? 1100;
    return {
      id: `FEE-${courseId}-${targetSes}`,
      courseId,
      universityId: crs?.universityId ?? 'UNI-001',
      sessionId: targetSes,
      version: `v${targetSes.replace('SES-', '').slice(0, 4)}.1`,
      applicationFee: crs?.applicationFee ?? 500,
      tuitionFee,
      admissionFee: admFee,
      examFee,
      developmentFee: devFee,
      totalAnnualFee: admFee + tuitionFee + examFee + devFee,
      effectiveDate: `${targetSes.replace('SES-', '').slice(0, 4)}-05-15`,
      updatedBy: 'State Fee Fixation Committee',
      changeNote: 'Standard institutional schedule.',
    };
  };

  const promoteStudent: PortalContextValue['promoteStudent'] = (
    progressionOrExamId,
    targetSessionId
  ) => {
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const existingProg = state.progressions.find(
      (p) => p.id === progressionOrExamId || p.qualifyingExamId === progressionOrExamId
    );
    const exam = state.examApplications.find(
      (e) => e.id === (existingProg?.qualifyingExamId ?? progressionOrExamId)
    );

    if (!existingProg && !exam) {
      notify('Unable to locate student examination or progression record.', 'error');
      return null;
    }

    if (existingProg?.status === 'Promoted') {
      notify(`${existingProg.studentName} is already promoted to ${existingProg.toSemester}.`, 'info');
      return existingProg;
    }

    if (exam && exam.publishedScore?.resultStatus === 'Re-appear') {
      notify(`Cannot promote ${exam.studentName} — exam result is marked Re-appear.`, 'warning');
      return null;
    }

    const fromSessionId = existingProg?.fromSessionId ?? exam?.sessionId ?? 'SES-2025-26';
    const resolvedTargetSes = targetSessionId ?? existingProg?.toSessionId ?? getNextSessionId(fromSessionId);
    const courseId = existingProg?.courseId ?? exam?.courseId ?? 'CRS-001';
    const studentId = existingProg?.studentId ?? exam?.studentId ?? '';
    const studentName = existingProg?.studentName ?? exam?.studentName ?? 'Student';
    const regNo = existingProg?.registrationNumber ?? exam?.registrationNumber ?? '';
    const uniId = existingProg?.universityId ?? exam?.universityId ?? 'UNI-001';
    const colId = existingProg?.collegeId ?? exam?.collegeId ?? 'COL-001';
    const fromSem = existingProg?.fromSemester ?? exam?.semester ?? 'Semester I';
    const toSem = existingProg?.toSemester ?? getNextSemesterLabel(fromSem);
    const sgpa = existingProg?.sgpa ?? exam?.publishedScore?.sgpa ?? 7.8;
    const feeSch = getCourseFeeForSession(courseId, resolvedTargetSes);
    const feeDemandAmount = feeSch.tuitionFee + feeSch.developmentFee;

    const nextPayNum = nextSeqFromIds(state.payments.map((p) => p.id), 9100);
    const yrTag = resolvedTargetSes.replace('SES-', '').slice(0, 4) || '2026';
    const payId = `TXN-${yrTag}-PRM${nextPayNum}`;

    const demandPayment: PaymentTransaction = {
      id: payId,
      idempotencyKey: `IDEMP-${payId}-${studentId}`,
      studentId,
      studentName,
      universityId: uniId,
      collegeId: colId,
      sessionId: resolvedTargetSes,
      feeVersion: feeSch.version,
      referenceId: regNo || progressionOrExamId,
      purpose: 'Annual Promotion / Tuition Fee',
      amount: feeDemandAmount,
      method: 'UPI',
      gatewayRef: `DEMAND-${yrTag}-${nextPayNum}`,
      status: 'Pending',
      createdAt: now,
      duplicateAttemptsBlocked: 0,
    };

    const nextProgNum = nextSeqFromIds(state.progressions.map((p) => p.id), 100);
    const promotedRecord: StudentProgressionRecord = existingProg
      ? {
          ...existingProg,
          toSessionId: resolvedTargetSes,
          toSemester: toSem,
          status: 'Promoted',
          promotedAt: today,
          promotedBy: currentUser?.name ?? 'Controller of Examinations',
          feeDemandAmount,
          feeVersion: feeSch.version,
          feePaymentId: payId,
          feePaymentStatus: 'Pending',
        }
      : {
          id: `PRG-${yrTag}-${String(nextProgNum).padStart(3, '0')}`,
          studentId,
          studentName,
          registrationNumber: regNo,
          universityId: uniId,
          collegeId: colId,
          courseId,
          fromSessionId,
          toSessionId: resolvedTargetSes,
          fromSemester: fromSem,
          toSemester: toSem,
          qualifyingExamId: exam?.id ?? progressionOrExamId,
          sgpa,
          resultStatus: exam?.publishedScore?.resultStatus ?? 'Pass',
          status: 'Promoted',
          promotedAt: today,
          promotedBy: currentUser?.name ?? 'Controller of Examinations',
          feeDemandAmount,
          feeVersion: feeSch.version,
          feePaymentId: payId,
          feePaymentStatus: 'Pending',
        };

    setState((prev) => ({
      ...prev,
      progressions: existingProg
        ? prev.progressions.map((p) => (p.id === existingProg.id ? promotedRecord : p))
        : [promotedRecord, ...prev.progressions],
      students: prev.students.map((s) =>
        s.id === studentId
          ? {
              ...s,
              currentSessionId: resolvedTargetSes,
              currentYearOrSemester: toSem,
              cohortType: 'Promoted Senior',
              abcCreditsEarned: (s.abcCreditsEarned ?? 12) + 20,
            }
          : s
      ),
      examApplications: prev.examApplications.map((e) =>
        e.id === promotedRecord.qualifyingExamId
          ? { ...e, promotedToSessionId: resolvedTargetSes, promotedAt: today }
          : e
      ),
      payments: [demandPayment, ...prev.payments],
      notifications: [
        makeNotification({
          title: `Promoted to ${toSem} (${resolvedTargetSes.replace('SES-', '')}) — Annual Fee Demand Ready`,
          message: `Congratulations ${studentName}! Based on your SGPA ${sgpa.toFixed(2)}, you have been promoted from ${fromSem} to ${toSem}. Settle your ${resolvedTargetSes.replace('SES-', '')} annual promotion fee (INR ${feeDemandAmount.toLocaleString('en-IN')}, Schedule ${feeSch.version}) under Payments.`,
          category: 'Examination',
          priority: 'Action Required',
          feeAmount: feeDemandAmount,
          referenceId: payId,
          targetRoles: ['student'],
          targetStudentId: studentId,
          universityId: uniId,
          collegeId: colId,
          actionNav: 'payments',
        }),
        ...prev.notifications,
      ],
      auditLogs: [
        makeAudit(
          currentUser,
          'Academic Progression',
          'STUDENT_PROMOTED',
          promotedRecord.id,
          `Promoted ${studentName} (${fromSem} → ${toSem}, ${resolvedTargetSes}) with fee demand ${payId} (INR ${feeDemandAmount}, ${feeSch.version}).`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(
      `${studentName} promoted to ${toSem} (${resolvedTargetSes.replace('SES-', '')}) with fee schedule ${feeSch.version}.`,
      'success'
    );
    return promotedRecord;
  };

  const bulkPromoteStudents: PortalContextValue['bulkPromoteStudents'] = (ids, targetSessionId) => {
    let count = 0;
    for (const id of ids) {
      const res = promoteStudent(id, targetSessionId);
      if (res) count += 1;
    }
    if (count > 0) {
      notify(`Bulk promoted ${count} passed student(s) into the next academic term.`, 'success');
    }
    return count;
  };

  const payPromotionFee: PortalContextValue['payPromotionFee'] = (progressionId, method) => {
    const prog = state.progressions.find((p) => p.id === progressionId);
    if (!prog) return;
    const now = new Date().toISOString();
    const existingPay = prog.feePaymentId
      ? state.payments.find((p) => p.id === prog.feePaymentId)
      : undefined;

    const payId = existingPay?.id ?? `TXN-PRM-${Date.now().toString().slice(-6)}`;
    const newOrUpdatedPayment: PaymentTransaction = existingPay
      ? {
          ...existingPay,
          method,
          status: 'Verified',
          gatewayRef: `PGW-PRM-${Math.floor(100000 + Math.random() * 899999)}`,
        }
      : {
          id: payId,
          idempotencyKey: `IDEMP-${payId}`,
          studentId: prog.studentId,
          studentName: prog.studentName,
          universityId: prog.universityId,
          collegeId: prog.collegeId,
          sessionId: prog.toSessionId,
          feeVersion: prog.feeVersion ?? 'v2026.1',
          referenceId: prog.registrationNumber,
          purpose: 'Annual Promotion / Tuition Fee',
          amount: prog.feeDemandAmount,
          method,
          gatewayRef: `PGW-PRM-${Math.floor(100000 + Math.random() * 899999)}`,
          status: 'Verified',
          createdAt: now,
          duplicateAttemptsBlocked: 0,
        };

    setState((prev) => ({
      ...prev,
      progressions: prev.progressions.map((p) =>
        p.id === progressionId ? { ...p, feePaymentId: payId, feePaymentStatus: 'Verified' } : p
      ),
      payments: existingPay
        ? prev.payments.map((p) => (p.id === existingPay.id ? newOrUpdatedPayment : p))
        : [newOrUpdatedPayment, ...prev.payments],
      auditLogs: [
        makeAudit(
          currentUser,
          'Finance',
          'PROMOTION_FEE_SETTLED',
          payId,
          `Settled promotion fee INR ${prog.feeDemandAmount} (${prog.feeVersion ?? 'v2026.1'}) for ${prog.studentName} via ${method}.`
        ),
        ...prev.auditLogs,
      ],
    }));
    notify(`Promotion fee settled (${payId}). Receipt locked to ${prog.feeVersion ?? 'current schedule'}.`, 'success');
  };

  const reviseAnnualSeatIntake: PortalContextValue['reviseAnnualSeatIntake'] = (input) => {
    const crs = state.courses.find((c) => c.id === input.courseId);
    if (!crs) return null;
    const totalSeats =
      input.categorySeats.open +
      input.categorySeats.obc +
      input.categorySeats.sc +
      input.categorySeats.st +
      input.categorySeats.ews;
    const existingForYear = state.seatRevisions.filter(
      (r) => r.courseId === input.courseId && r.sessionId === input.sessionId
    );
    const yrPrefix = input.sessionId.replace('SES-', '').slice(0, 4) || '2026';
    const nextMinor = existingForYear.length + 1;
    const version = `v${yrPrefix}.${nextMinor}`;
    const today = new Date().toISOString().slice(0, 10);

    const rev: AnnualSeatRevision = {
      id: `SEAT-${input.courseId}-${input.sessionId.replace('SES-', '')}-V${nextMinor}`,
      courseId: input.courseId,
      collegeId: crs.collegeId,
      universityId: crs.universityId,
      sessionId: input.sessionId,
      version,
      categorySeats: input.categorySeats,
      totalSeats,
      effectiveDate: today,
      regulatoryRef: input.regulatoryRef.trim() || `DHE-REV/${yrPrefix}/${crs.code}`,
      revisedBy: currentUser?.name ?? 'Super Administrator',
      remarks: input.remarks.trim() || `Category-wise seat revision for ${input.sessionId}.`,
    };

    const activeSessionId = state.sessions.find((s) => s.active)?.id ?? 'SES-2026-27';

    setState((prev) => {
      const updatedCourses =
        input.sessionId === activeSessionId
          ? prev.courses.map((c) =>
              c.id === input.courseId
                ? { ...c, totalSeats, categorySeats: input.categorySeats }
                : c
            )
          : prev.courses;
      const updatedColleges =
        input.sessionId === activeSessionId
          ? syncCollegeRollupFromCourses(prev.colleges, updatedCourses, crs.collegeId)
          : prev.colleges;
      return {
        ...prev,
        seatRevisions: [rev, ...prev.seatRevisions],
        courses: updatedCourses,
        colleges: updatedColleges,
        auditLogs: [
          makeAudit(
            currentUser,
            'Seat Matrix',
            'ANNUAL_SEAT_REVISION',
            rev.id,
            `Revised ${crs.name} (${input.sessionId}) intake to ${totalSeats} seats (${version}, Ref: ${rev.regulatoryRef}).`
          ),
          ...prev.auditLogs,
        ],
      };
    });

    notify(`Seat intake revised to ${totalSeats} seats for ${crs.code} (${input.sessionId.replace('SES-', '')} · ${version}).`, 'success');
    return rev;
  };

  const reviseAnnualFeeSchedule: PortalContextValue['reviseAnnualFeeSchedule'] = (input) => {
    const crs = state.courses.find((c) => c.id === input.courseId);
    if (!crs) return null;
    const existingForYear = state.feeSchedules.filter(
      (f) => f.courseId === input.courseId && f.sessionId === input.sessionId
    );
    const yrPrefix = input.sessionId.replace('SES-', '').slice(0, 4) || '2026';
    const nextMinor = existingForYear.length + 1;
    const version = `v${yrPrefix}.${nextMinor}`;
    const today = new Date().toISOString().slice(0, 10);
    const totalAnnualFee =
      input.admissionFee + input.tuitionFee + input.examFee + input.developmentFee;

    const schedule: AnnualFeeSchedule = {
      id: `FEE-${input.courseId}-${input.sessionId.replace('SES-', '')}-V${nextMinor}`,
      courseId: input.courseId,
      universityId: crs.universityId,
      sessionId: input.sessionId,
      version,
      applicationFee: input.applicationFee,
      tuitionFee: input.tuitionFee,
      admissionFee: input.admissionFee,
      examFee: input.examFee,
      developmentFee: input.developmentFee,
      totalAnnualFee,
      effectiveDate: today,
      updatedBy: currentUser?.name ?? 'Super Administrator',
      changeNote: input.changeNote.trim() || `Annual fee schedule revision for ${input.sessionId}.`,
    };

    const activeSessionId = state.sessions.find((s) => s.active)?.id ?? 'SES-2026-27';

    setState((prev) => ({
      ...prev,
      feeSchedules: [schedule, ...prev.feeSchedules],
      courses:
        input.sessionId === activeSessionId
          ? prev.courses.map((c) =>
              c.id === input.courseId
                ? {
                    ...c,
                    applicationFee: input.applicationFee,
                    admissionFee: input.admissionFee,
                    examFee: input.examFee,
                  }
                : c
            )
          : prev.courses,
      auditLogs: [
        makeAudit(
          currentUser,
          'Fee Governance',
          'ANNUAL_FEE_VERSION_PUBLISHED',
          schedule.id,
          `Published ${version} fee schedule for ${crs.name} (${input.sessionId}): Annual Total INR ${totalAnnualFee}. Historical receipts remain locked.`
        ),
        ...prev.auditLogs,
      ],
    }));

    notify(
      `Published ${version} fee schedule for ${crs.code} (${input.sessionId.replace('SES-', '')}). Historical payments remain rate-locked.`,
      'success'
    );
    return schedule;
  };

  return (
    <PortalContext.Provider
      value={{
        state,
        currentUser,
        language,
        setLanguage,
        selectedSessionId,
        setSelectedSessionId,
        toast,
        notify,
        loginAsRole,
        loginByEmail,
        resetAccountPassword,
        registerStudentAccount,
        syncStudentApaarDigiLocker,
        updateStudentProfile,
        logout,
        resetDemoData,
        submitApplication,
        applyCorrectionToApplication,
        verifyApplicationDocument,
        verifyAllApplicationDocuments,
        reuploadRejectedDocument,
        updateApplicationScrutiny,
        bulkUpdateApplicationScrutiny,
        saveAdmissionDecisionReport,
        generateMeritList,
        publishMeritList,
        confirmStudentAdmission,
        approveAndGenerateRegistration,
        bulkApproveRegistrations,
        submitExamForm,
        submitRevaluationRequest,
        updateExamApplication,
        bulkIssueAdmitCards,
        saveExamDecisionReport,
        reconcilePayment,
        bulkReconcilePayments,
        simulateDuplicateCallback,
        processRefundRequest,
        createRefundRequest,
        createGrievanceTicket,
        updateGrievanceTicket,
        escalateGrievanceTicket,
        autoEscalateOverdueGrievances,
        submitGrievanceFeedback,
        updateGrievanceSlaPolicy,
        bulkUpdateGrievances,
        saveGrievanceDecisionReport,
        publishNotice,
        addInstitutionRecord,
        updateUniversity,
        updateCollege,
        upsertAcademicSession,
        updateCourse,
        saveEligibilityRule,
        submitMasterChangeRequest,
        reviewMasterChangeRequest,
        toggleUserStatus,
        bulkImportStudents,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        getVisibleNotifications,
        getCourseSeatsForSession,
        getCourseFeeForSession,
        promoteStudent,
        bulkPromoteStudents,
        payPromotionFee,
        reviseAnnualSeatIntake,
        reviseAnnualFeeSchedule,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
};

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
