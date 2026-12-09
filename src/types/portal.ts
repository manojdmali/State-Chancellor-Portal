export type Language = 'en' | 'hi';

export type RoleId =
  | 'student'
  | 'college_admin'
  | 'university_admin'
  | 'admission_officer'
  | 'exam_controller'
  | 'finance_officer'
  | 'registrar'
  | 'department_admin'
  | 'super_admin'
  | 'helpdesk_operator';

export interface UserAccount {
  id: string;
  username?: string;
  name: string;
  email: string;
  mobile: string;
  role: RoleId;
  designation: string;
  universityId?: string;
  collegeId?: string;
  studentId?: string;
  active: boolean;
  otpVerified: boolean;
  lastLogin: string;
}

export interface CategorySeatMatrix {
  open: number;
  obc: number;
  sc: number;
  st: number;
  ews: number;
}

export interface CategoryCutoffMarks {
  open: number;
  obc: number;
  sc: number;
  st: number;
  ews: number;
}

export interface DigiLockerRecord {
  id: string;
  uri: string;
  docType:
    | 'APAAR ID Card'
    | '10th Marksheet'
    | '12th Marksheet'
    | 'Category Certificate'
    | 'Migration Certificate'
    | 'Admission Allotment'
    | 'Semester Result';
  issuer: string;
  issuedOn: string;
  verified: boolean;
  syncedAt: string;
  creditsAwarded?: number;
}

export interface AdmissionStepConfig {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'Completed' | 'Active' | 'Scheduled' | 'Paused';
  mandatory: boolean;
  responsibleRole: string;
  seatLockRule?: string;
}

export interface University {
  id: string;
  code: string;
  aisheCode?: string;
  naacGrade?: string;
  universityType?: 'State Public University' | 'State Technical University' | 'Affiliating General University';
  brandColor?: string;
  name: string;
  city: string;
  district?: string;
  directoryBadge?: string;
  listedCollegeCount?: number;
  listedProgrammeCount?: number;
  presenceLabel?: string;
  presenceNote?: string;
  admissionsLabel?: string;
  address?: string;
  email?: string;
  phone?: string;
  website?: string;
  established: number;
  viceChancellor: string;
  facultyCount?: number;
  departmentsCount?: number;
  admissionSteps?: AdmissionStepConfig[];
  approvalStatus: 'Approved' | 'Pending';
  active: boolean;
}

export interface College {
  id: string;
  code: string;
  aisheCode?: string;
  universityId: string;
  name: string;
  institutionType?: 'Degree College' | 'Engineering & Polytechnic' | 'Junior College / School' | 'Skill & Vocational Institute';
  category: 'Constituent' | 'Affiliated' | 'Autonomous' | 'Government Aided' | 'Private / Minority';
  naacGrade?: string;
  brandColor?: string;
  principalName?: string;
  facultyCount?: number;
  trainingBranches?: string[];
  categorySeats?: CategorySeatMatrix;
  categoryCutoffs?: CategoryCutoffMarks;
  admissionSteps?: AdmissionStepConfig[];
  counsellingMode?:
    | 'Centralized CAP Rounds'
    | 'Direct Merit Counselling'
    | 'Entrance + Interview'
    | 'Skill Apprenticeship Intake';
  minorityQuotaPercent?: number;
  managementQuotaPercent?: number;
  hostelCapacity?: number;
  scholarshipCodes?: string[];
  facilities?: string[];
  website?: string;
  district: string;
  address?: string;
  email: string;
  phone?: string;
  academicUnits?: string[];
  approvalStatus: 'Approved' | 'Pending';
  active: boolean;
}

export interface AcademicSession {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  applicationOpen: boolean;
  correctionWindowOpen: boolean;
  active: boolean;
}

export interface EligibilityRuleHistoryEntry {
  version: string;
  effectiveDate: string;
  minMarksGeneral: number;
  minMarksReserved: number;
  qualifyingExam?: string;
  requiredStreams: string[];
  requiredSubjects?: string[];
  updatedBy: string;
  changeNote: string;
}

export interface EligibilityRule {
  id: string;
  courseId: string;
  universityId?: string;
  sessionId?: string;
  version: string;
  effectiveDate: string;
  qualifyingExam?: string;
  minMarksGeneral: number;
  minMarksReserved: number;
  requiredStreams: string[];
  requiredSubjects?: string[];
  mandatoryDocuments: string[];
  meritFormula: string;
  otherRules?: string;
  updatedBy?: string;
  history?: EligibilityRuleHistoryEntry[];
}

export interface Course {
  id: string;
  code: string;
  branchCode?: string;
  universityId: string;
  collegeId: string;
  department: string;
  name: string;
  level: 'UG' | 'PG' | 'Diploma' | 'PhD' | 'Integrated' | 'Jr. College / HSC';
  durationYears: number;
  subjects: string[];
  subjectCombinations?: string[];
  facultyLead?: string;
  facultyCount?: number;
  totalSeats: number;
  filledSeats: number;
  categorySeats?: CategorySeatMatrix;
  categoryCutoffs?: CategoryCutoffMarks;
  applicationFee: number;
  admissionFee: number;
  examFee: number;
}

export interface MasterChangeRequest {
  id: string;
  entityType: 'University' | 'College' | 'Session' | 'Course' | 'EligibilityRule';
  actionType: 'Create' | 'Update' | 'StatusChange';
  targetEntityId?: string;
  title: string;
  summary: string;
  requestedBy: string;
  requestedRole: RoleId;
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewRemarks?: string;
  appliedDelta?: {
    seatIncrease?: number;
    courseId?: string;
    collegeId?: string;
    approveCollege?: boolean;
    toggleActive?: boolean;
  };
}

export interface StudentProfile {
  id: string;
  userId: string;
  fullName: string;
  fatherName: string;
  dob: string;
  gender: 'Female' | 'Male' | 'Other';
  category: 'General' | 'OBC' | 'SC' | 'ST' | 'EWS';
  email: string;
  mobile: string;
  emailVerified?: boolean;
  mobileVerified?: boolean;
  address: string;
  district: string;
  aadhaarLast4: string;
  apaarId?: string;
  apaarStatus?: 'Verified' | 'Linked' | 'Pending eKYC';
  apaarConsentDate?: string;
  digiLockerLinked?: boolean;
  digiLockerHandle?: string;
  abcId: string;
  abcCreditsEarned?: number;
  digiLockerDocs?: DigiLockerRecord[];
  qualifyingExam: string;
  boardOrUniversity: string;
  passingYear: number;
  stream: string;
  percentageMarks: number;
  subjectsStudied: string[];
  photoUrl?: string;
  admissionSessionId?: string;
  currentSessionId?: string;
  currentYearOrSemester?: string;
  cohortType?: 'Fresh Intake' | 'Promoted Senior';
}

export interface UploadedDocument {
  id: string;
  docType: 'Photograph' | 'Signature' | '10th Marksheet' | '12th Marksheet' | 'Category Certificate' | 'Migration Certificate';
  fileName: string;
  mimeType: string;
  sizeKb: number;
  uploadedAt: string;
  verified: 'Pending' | 'Verified' | 'Rejected';
  remarks?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reuploadedAt?: string;
  previewBase64?: string;
}

export interface ApplicationPreference {
  rank: number;
  universityId: string;
  collegeId: string;
  courseId: string;
  subjectCombination: string;
}

export type ApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_scrutiny'
  | 'correction_required'
  | 'eligible'
  | 'merit_selected'
  | 'waitlisted'
  | 'admission_confirmed'
  | 'registered'
  | 'rejected';

export interface DecisionNoulAnswer {
  type: 'noul';
  noul: number;
  confidence: number;
}

export interface DecisionChoiceAnswer {
  type: 'choice';
  choice: string;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface DecisionScoreAnswer {
  type: 'score';
  score: number;
  legend: Record<string, string>;
  probabilities: Record<string, number>;
  confidence: number;
}

export interface AdmissionDecisionReport {
  evaluatedAt: string;
  model: string;
  rubricScaleMax: number;
  answers: {
    academic_eligibility_met?: DecisionNoulAnswer;
    documents_complete_and_valid?: DecisionNoulAnswer;
    recommended_disposition?: DecisionChoiceAnswer;
    readiness_rubric?: DecisionScoreAnswer;
  };
}

export interface GrievanceDecisionReport {
  evaluatedAt: string;
  model: string;
  rubricScaleMax: number;
  answers: {
    target_queue?: DecisionChoiceAnswer;
    sla_urgency_rubric?: DecisionScoreAnswer;
    requires_immediate_escalation?: DecisionNoulAnswer;
  };
}

export interface ExamDecisionReport {
  evaluatedAt: string;
  model: string;
  rubricScaleMax: number;
  answers: {
    eligibility_standing_met?: DecisionNoulAnswer;
    revaluation_warranted?: DecisionNoulAnswer;
    exam_disposition?: DecisionChoiceAnswer;
    exception_risk_rubric?: DecisionScoreAnswer;
  };
}

export interface AdmissionApplication {
  id: string;
  studentId: string;
  studentName: string;
  sessionId: string;
  category: StudentProfile['category'];
  qualifyingExam: string;
  boardOrUniversity: string;
  stream: string;
  percentageMarks: number;
  subjectsStudied: string[];
  preferences: ApplicationPreference[];
  documents: UploadedDocument[];
  status: ApplicationStatus;
  paymentStatus: 'Unpaid' | 'Verified' | 'Pending' | 'Failed';
  paymentTxnId?: string;
  applicationFee: number;
  submittedAt: string;
  meritScore?: number;
  meritRank?: number;
  allottedCourseId?: string;
  allottedCollegeId?: string;
  allottedUniversityId?: string;
  registrationNumber?: string;
  scrutinyRemarks?: string;
  correctionHistory: Array<{ date: string; field: string; note: string }>;
  decisionReport?: AdmissionDecisionReport;
}

export interface MeritListEntry {
  applicationId: string;
  studentId: string;
  studentName: string;
  category: string;
  percentageMarks: number;
  meritScore: number;
  rank: number;
  allocationStatus: 'Selected' | 'Waitlisted' | 'Confirmed';
}

export interface MeritList {
  id: string;
  sessionId: string;
  universityId: string;
  collegeId: string;
  courseId: string;
  listType: 'Provisional' | 'Final';
  status: 'Draft' | 'Published';
  publishedAt?: string;
  approvedBy?: string;
  cutoffGeneral: number;
  cutoffReserved: number;
  entries: MeritListEntry[];
}

export interface StudentRegistration {
  id: string;
  registrationNumber: string;
  applicationId: string;
  studentId: string;
  studentName: string;
  universityId: string;
  collegeId: string;
  courseId: string;
  sessionId: string;
  subjects: string[];
  issuedAt: string;
  approvedBy: string;
  status: 'Active' | 'Correction Requested' | 'Verified';
}

export interface PaymentTransaction {
  id: string;
  idempotencyKey: string;
  studentId: string;
  studentName: string;
  universityId: string;
  collegeId: string;
  sessionId?: string;
  feeVersion?: string;
  referenceId: string;
  purpose:
    | 'Application Fee'
    | 'Admission Fee'
    | 'Examination Fee'
    | 'Revaluation Fee'
    | 'Annual Promotion / Tuition Fee';
  amount: number;
  method: 'UPI' | 'NetBanking' | 'Debit Card' | 'Challan';
  gatewayRef: string;
  status: 'Verified' | 'Pending' | 'Failed' | 'Refunded';
  createdAt: string;
  duplicateAttemptsBlocked: number;
}

export interface RefundRequest {
  id: string;
  paymentId: string;
  studentId: string;
  studentName: string;
  amount: number;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Processed';
  requestedAt: string;
  reviewedBy?: string;
}

export interface ExamApplication {
  id: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  universityId: string;
  collegeId: string;
  courseId: string;
  sessionId?: string;
  semester: string;
  examSession: string;
  subjects: string[];
  attendancePercent: number;
  feeStatus: 'Verified' | 'Pending' | 'Failed';
  feeTxnId?: string;
  status: 'Submitted' | 'Approved' | 'Admit Card Issued' | 'Result Published' | 'Held';
  admitCardNumber?: string;
  examCentre?: string;
  examDateRange?: string;
  publishedScore?: {
    totalMarks: number;
    maxMarks: number;
    sgpa: number;
    grade: string;
    resultStatus: 'Pass' | 'Promoted' | 'Re-appear';
  };
  revaluationRequest?: {
    requestedAt: string;
    subject: string;
    reason: string;
    status: 'Pending' | 'Approved for Re-check' | 'Marks Updated' | 'No Change';
  };
  promotedToSessionId?: string;
  promotedAt?: string;
  remarks?: string;
  decisionReport?: ExamDecisionReport;
}

export interface NoticeCircular {
  id: string;
  title: string;
  titleHi?: string;
  scope: 'State Department' | 'University' | 'College';
  universityId?: string;
  collegeId?: string;
  sessionId?: string;
  targetAudience?: 'All' | 'Students' | 'Colleges' | 'Exam Cell';
  category: 'Admission' | 'Merit List' | 'Examination' | 'Finance' | 'Promotion' | 'General';
  priority?: 'Urgent' | 'Important' | 'Standard';
  dueDate?: string;
  publishedAt: string;
  publishedBy: string;
  summary: string;
  active: boolean;
}

export interface StudentProgressionRecord {
  id: string;
  studentId: string;
  studentName: string;
  registrationNumber: string;
  universityId: string;
  collegeId: string;
  courseId: string;
  fromSessionId: string;
  toSessionId: string;
  fromSemester: string;
  toSemester: string;
  qualifyingExamId: string;
  sgpa: number;
  resultStatus: 'Pass' | 'Promoted' | 'Re-appear';
  status: 'Eligible' | 'Promoted' | 'Detained';
  promotedAt?: string;
  promotedBy?: string;
  feeDemandAmount: number;
  feeVersion?: string;
  feePaymentId?: string;
  feePaymentStatus: 'Pending' | 'Verified';
}

export interface AnnualSeatRevision {
  id: string;
  courseId: string;
  collegeId: string;
  universityId: string;
  sessionId: string;
  version: string;
  categorySeats: CategorySeatMatrix;
  totalSeats: number;
  effectiveDate: string;
  regulatoryRef: string;
  revisedBy: string;
  remarks: string;
}

export interface AnnualFeeSchedule {
  id: string;
  courseId: string;
  universityId: string;
  sessionId: string;
  version: string;
  applicationFee: number;
  tuitionFee: number;
  admissionFee: number;
  examFee: number;
  developmentFee: number;
  totalAnnualFee: number;
  effectiveDate: string;
  updatedBy: string;
  changeNote: string;
}

export interface GrievanceComment {
  id: string;
  authorName: string;
  authorRole: RoleId;
  message: string;
  createdAt: string;
  isInternal?: boolean;
}

export interface GrievanceSlaPolicy {
  category: GrievanceTicket['category'];
  collegeDays: number;
  universityDays: number;
  stateDays: number;
  defaultQueue: string;
}

export interface GrievanceEscalationEntry {
  fromTier: string;
  toTier: string;
  escalatedAt: string;
  escalatedBy: string;
  reason: string;
  auto?: boolean;
}

export interface GrievanceTicket {
  id: string;
  studentId: string;
  studentName: string;
  universityId: string;
  collegeId: string;
  sessionId?: string;
  category:
    | 'Admission'
    | 'Payment & Refund'
    | 'Fees / Scholarships'
    | 'Document Verification'
    | 'Certificates / DigiLocker'
    | 'Examination'
    | 'Registration'
    | 'Campus / Academic'
    | 'Technical';
  subject: string;
  description: string;
  assignedQueue: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  status:
    | 'Submitted'
    | 'Assigned'
    | 'Open'
    | 'In Progress'
    | 'Escalated'
    | 'Resolved'
    | 'Closed'
    | 'Reopened';
  createdAt: string;
  slaDeadline: string;
  slaHoursRemaining: number;
  comments: GrievanceComment[];
  assignedToName?: string;
  assignedToRole?: string;
  escalationLevel?: number; // 0 = College, 1 = University, 2 = State Chancellor
  escalationHistory?: GrievanceEscalationEntry[];
  attachmentName?: string;
  resolutionProofRef?: string;
  resolutionSummary?: string;
  resolvedAt?: string;
  closedAt?: string;
  studentFeedback?: { rating: number; comment: string; submittedAt: string };
  decisionReport?: GrievanceDecisionReport;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  actorRole: RoleId;
  module: string;
  action: string;
  entityId: string;
  details: string;
}

export interface PortalNotification {
  id: string;
  title: string;
  message: string;
  category:
    | 'Examination'
    | 'Important Dates'
    | 'Admin Notice'
    | 'Document Verification'
    | 'Admission'
    | 'Fee & Finance'
    | 'Merit & Seat'
    | 'Grievance'
    | 'Bulk & System';
  priority: 'Urgent' | 'Action Required' | 'Info';
  createdAt: string;
  dueDate?: string;
  subjectOrCourse?: string;
  feeAmount?: number;
  referenceId?: string;
  targetRoles: RoleId[] | 'ALL';
  targetStudentId?: string;
  universityId?: string;
  collegeId?: string;
  actionNav?: string;
  readByUserIds: string[];
}

export interface BulkStudentImportRow {
  fullName: string;
  fatherName: string;
  dob: string;
  gender: StudentProfile['gender'];
  category: StudentProfile['category'];
  email: string;
  mobile: string;
  district: string;
  boardOrUniversity: string;
  stream: string;
  percentageMarks: number;
  subjectsStudied: string[];
  courseCode: string;
  feeStatus?: 'Verified' | 'Pending';
}

export interface PortalState {
  universities: University[];
  colleges: College[];
  sessions: AcademicSession[];
  courses: Course[];
  eligibilityRules: EligibilityRule[];
  users: UserAccount[];
  students: StudentProfile[];
  applications: AdmissionApplication[];
  meritLists: MeritList[];
  registrations: StudentRegistration[];
  payments: PaymentTransaction[];
  refunds: RefundRequest[];
  examApplications: ExamApplication[];
  notices: NoticeCircular[];
  grievances: GrievanceTicket[];
  grievanceSlaPolicies?: GrievanceSlaPolicy[];
  notifications: PortalNotification[];
  masterChangeRequests: MasterChangeRequest[];
  progressions: StudentProgressionRecord[];
  seatRevisions: AnnualSeatRevision[];
  feeSchedules: AnnualFeeSchedule[];
  auditLogs: AuditLogEntry[];
}

