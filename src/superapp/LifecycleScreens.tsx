import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  FileCheck2,
  FileText,
  Fingerprint,
  GraduationCap,
  Lock,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { formatSessionShort } from '../data/annualLifecycleSeed';
import { getSemestersForCourse, getSubjectsForCourseSemester, resolveAdmitCardPapers } from '../data/semesterSubjects';
import {
  AdmissionApplication,
  DigiLockerRecord,
  ExamApplication,
  PaymentTransaction,
  StudentProfile,
  StudentRegistration,
  UploadedDocument,
} from '../types/portal';
import { formatDateDDMMYYYY } from '../utils/dateFormat';
import { evaluateStudentEligibility, resolveEligibilityRule } from '../utils/eligibilityValidator';
import { StatusText } from '../components/StatusText';
import {
  AdmitCardModal,
  ApplicationAcknowledgementModal,
  DigiLockerCertificateModal,
  MarksheetModal,
  RegistrationSlipModal,
} from '../components/student/PrintableSlips';
import { BackBar, type AppApi } from './screens';

export interface DraftApplicationItem {
  id: string;
  sessionId: string;
  universityId: string;
  collegeId: string;
  courseId: string;
  savedAt: string;
}

export function computeProfileCompletion(student: StudentProfile): {
  percent: number;
  missing: string[];
  isReadyForAdmission: boolean;
} {
  const checks: { label: string; ok: boolean }[] = [
    { label: 'Full Name', ok: student.fullName.trim().length >= 3 },
    { label: 'Father / Guardian Name', ok: student.fatherName.trim().length >= 3 },
    { label: 'Date of Birth', ok: Boolean(student.dob) },
    { label: 'Mobile OTP Verified', ok: Boolean(student.mobile && student.mobileVerified !== false) },
    { label: 'Email OTP Verified', ok: Boolean(student.email && student.emailVerified !== false) },
    { label: 'APAAR / ABC ID Linked', ok: Boolean(student.apaarId && student.abcId) },
    { label: 'Reservation Category', ok: Boolean(student.category) },
    { label: 'Prior Board / University', ok: student.boardOrUniversity.trim().length >= 2 },
    { label: 'Passing Year & Marks %', ok: student.passingYear >= 2015 && student.percentageMarks > 0 },
    { label: 'Subjects Studied', ok: (student.subjectsStudied?.length ?? 0) >= 2 },
  ];
  const passed = checks.filter((c) => c.ok).length;
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  const percent = Math.round((passed / checks.length) * 100);
  return {
    percent,
    missing,
    isReadyForAdmission: missing.length === 0,
  };
}

function getActiveStudentForSuperApp(
  students: StudentProfile[],
  personaId: AppApi['personaId'],
  currentStudentId?: string
): StudentProfile {
  if (currentStudentId) {
    const found = students.find((s) => s.id === currentStudentId);
    if (found) return found;
  }
  if (personaId === 'new') {
    return students.find((s) => s.id === 'STU-2026-002') ?? students[0];
  }
  return students.find((s) => s.id === 'STU-2026-001') ?? students[0];
}

/* ============================================================================
 * 1. PROFILE & CONTACT VERIFICATION BUILDER (STAGES 1 & 2)
 * ========================================================================== */
export function SuperProfileBuilderScreen({
  api,
  studentId,
  onSelectStudentId,
}: {
  api: AppApi;
  studentId?: string;
  onSelectStudentId?: (id: string) => void;
}) {
  const { state, updateStudentProfile, syncStudentApaarDigiLocker, registerStudentAccount } = usePortal();
  const student = getActiveStudentForSuperApp(state.students, api.personaId, studentId);
  const completion = computeProfileCompletion(student);

  const [mode, setMode] = useState<'builder' | 'register'>('builder');
  const [step, setStep] = useState<'verify' | 'personal' | 'academic'>('verify');

  // OTP state
  const [mobileOtpSent, setMobileOtpSent] = useState(false);
  const [mobileOtp, setMobileOtp] = useState('482910');
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('739204');
  const [apaarInput, setApaarInput] = useState(student.apaarId ?? '4821-9034-6172');

  // Personal & Academic editable state
  const [fullName, setFullName] = useState(student.fullName);
  const [fatherName, setFatherName] = useState(student.fatherName);
  const [dob, setDob] = useState(student.dob);
  const [gender, setGender] = useState<StudentProfile['gender']>(student.gender);
  const [category, setCategory] = useState<StudentProfile['category']>(student.category);
  const [mobile, setMobile] = useState(student.mobile);
  const [email, setEmail] = useState(student.email);
  const [district, setDistrict] = useState(student.district);
  const [boardOrUniversity, setBoardOrUniversity] = useState(student.boardOrUniversity);
  const [passingYear, setPassingYear] = useState(String(student.passingYear));
  const [stream, setStream] = useState(student.stream);
  const [percentageMarks, setPercentageMarks] = useState(String(student.percentageMarks));
  const [subjectsCsv, setSubjectsCsv] = useState((student.subjectsStudied ?? []).join(', '));

  // New student account registration state
  const [regName, setRegName] = useState('');
  const [regFather, setRegFather] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regApaar, setRegApaar] = useState('');

  useEffect(() => {
    setFullName(student.fullName);
    setFatherName(student.fatherName);
    setDob(student.dob);
    setGender(student.gender);
    setCategory(student.category);
    setMobile(student.mobile);
    setEmail(student.email);
    setDistrict(student.district);
    setBoardOrUniversity(student.boardOrUniversity);
    setPassingYear(String(student.passingYear));
    setStream(student.stream);
    setPercentageMarks(String(student.percentageMarks));
    setSubjectsCsv((student.subjectsStudied ?? []).join(', '));
    setApaarInput(student.apaarId ?? '');
  }, [student.id, student.fullName, student.apaarId, student.percentageMarks, student.emailVerified, student.mobileVerified]);

  const handleSaveProfile = () => {
    const subjects = subjectsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateStudentProfile(student.id, {
      fullName: fullName.trim() || student.fullName,
      fatherName: fatherName.trim() || student.fatherName,
      dob,
      gender,
      category,
      mobile: mobile.trim() || student.mobile,
      email: email.trim() || student.email,
      district: district.trim() || student.district,
      boardOrUniversity: boardOrUniversity.trim() || student.boardOrUniversity,
      passingYear: Number(passingYear) || student.passingYear,
      stream,
      percentageMarks: Math.min(100, Math.max(30, Number(percentageMarks) || student.percentageMarks)),
      subjectsStudied: subjects.length > 0 ? subjects : student.subjectsStudied,
    });
    api.notify('Student profile saved & synced across portal.');
  };

  return (
    <div>
      <BackBar title="Profile & Verification" onBack={api.back} />
      <div className="p-4 space-y-3">
        {/* Completion Banner */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <img src={student.photoUrl ?? api.photo} alt="" className="h-12 w-12 rounded-full object-cover border border-[#CBD5E1] shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#0F294A] truncate">{student.fullName}</div>
              <div className="text-[11px] font-mono text-[#64748B] truncate">
                {student.id} · APAAR {student.apaarId ?? 'Unlinked'}
              </div>
              <div className="text-[11px] text-[#475569] mt-0.5">
                Completion: <span className="font-mono font-bold text-[#0F294A]">{completion.percent}%</span>
                {' · '}
                <span className={completion.isReadyForAdmission ? 'text-[#15803D] font-semibold' : 'text-[#B45309] font-semibold'}>
                  {completion.isReadyForAdmission ? 'Admission Ready' : `${completion.missing.length} pending`}
                </span>
              </div>
            </div>
          </div>
          <div className="h-2 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className={`h-full transition-all ${completion.isReadyForAdmission ? 'bg-[#15803D]' : 'bg-[#C2571A]'}`}
              style={{ width: `${completion.percent}%` }}
            />
          </div>
          <div className="flex gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setMode('builder')}
              className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'builder' ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              My Profile Builder
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 min-h-[36px] rounded-lg text-xs font-semibold cursor-pointer ${
                mode === 'register' ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'
              }`}
            >
              New Registration
            </button>
          </div>
        </div>

        {mode === 'register' ? (
          <form
            className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!regName.trim() || !regEmail.trim() || !regMobile.trim()) {
                api.notify('Enter Full Name, Email, and 10-digit Mobile to register.');
                return;
              }
              const account = registerStudentAccount({
                fullName: regName.trim(),
                fatherName: regFather.trim() || 'Guardian on Record',
                email: regEmail.trim(),
                mobile: regMobile.trim(),
                apaarId: regApaar.trim() || undefined,
                category: 'General',
                stream: 'Science (PCM)',
                percentageMarks: 86.5,
                boardOrUniversity: 'CBSE',
                otpChannel: 'Mobile & Email',
              });
              if (account.studentId) {
                updateStudentProfile(account.studentId, { emailVerified: true, mobileVerified: true });
                onSelectStudentId?.(account.studentId);
              }
              setMode('builder');
              api.notify(`Account created for ${regName.trim()} with Mobile & Email OTP verified.`);
            }}
          >
            <div className="text-xs font-semibold text-[#0F294A]">Stage 1 · New Student Registration</div>
            <p className="text-[11px] text-[#64748B]">
              Create a new verified student account with Mobile &amp; Email OTP and APAAR/ABC ID linking.
            </p>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Full Name
              <input className="field mt-1" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="e.g. Subham Patnaik" required />
            </label>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Father / Guardian Name
              <input className="field mt-1" value={regFather} onChange={(e) => setRegFather(e.target.value)} placeholder="e.g. Bikash Patnaik" />
            </label>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Email Address
              <input type="email" className="field mt-1" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="student@example.edu.in" required />
            </label>
            <label className="block text-xs font-semibold text-[#0F172A]">
              Mobile Number
              <input className="field mt-1 font-mono" value={regMobile} onChange={(e) => setRegMobile(e.target.value)} placeholder="9876543210" required />
            </label>
            <label className="block text-xs font-semibold text-[#0F172A]">
              12-Digit APAAR ID (Optional — auto-issued if blank)
              <input className="field mt-1 font-mono" value={regApaar} onChange={(e) => setRegApaar(e.target.value)} placeholder="XXXX-XXXX-XXXX" />
            </label>
            <button type="submit" className="w-full min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer">
              Verify OTP &amp; Create Account
            </button>
          </form>
        ) : (
          <>
            {/* Sub-step Tabs */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'verify', label: '1. OTP & APAAR' },
                  { id: 'personal', label: '2. Personal' },
                  { id: 'academic', label: '3. Academic' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStep(t.id)}
                  className={`min-h-[38px] rounded-lg text-[11px] font-semibold cursor-pointer ${
                    step === t.id ? 'bg-[#0F294A] text-white' : 'bg-white border border-[#E2E8F0] text-[#475569]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {step === 'verify' && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                {/* Mobile OTP */}
                <div className="border-b border-[#E2E8F0] pb-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[#0F294A]">Mobile Verification</div>
                      <div className="text-[11px] font-mono text-[#64748B]">+91 {student.mobile}</div>
                    </div>
                    {student.mobileVerified !== false ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> OTP Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileOtpSent(true);
                          api.notify('6-digit Mobile OTP sent (demo: 482910).');
                        }}
                        className="h-8 px-2.5 rounded-md bg-[#EEF4FA] text-[#0F294A] text-[11px] font-semibold cursor-pointer"
                      >
                        Send OTP
                      </button>
                    )}
                  </div>
                  {mobileOtpSent && student.mobileVerified === false && (
                    <div className="flex gap-2">
                      <input className="field font-mono text-xs" value={mobileOtp} onChange={(e) => setMobileOtp(e.target.value)} maxLength={6} />
                      <button
                        type="button"
                        onClick={() => {
                          updateStudentProfile(student.id, { mobileVerified: true });
                          setMobileOtpSent(false);
                          api.notify('Mobile number verified via OTP.');
                        }}
                        className="px-3 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                  )}
                </div>

                {/* Email OTP */}
                <div className="border-b border-[#E2E8F0] pb-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F294A]">Email Verification</div>
                      <div className="text-[11px] text-[#64748B] truncate">{student.email}</div>
                    </div>
                    {student.emailVerified !== false ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" /> OTP Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEmailOtpSent(true);
                          api.notify('6-digit Email OTP sent (demo: 739204).');
                        }}
                        className="h-8 px-2.5 rounded-md bg-[#EEF4FA] text-[#0F294A] text-[11px] font-semibold cursor-pointer shrink-0"
                      >
                        Send OTP
                      </button>
                    )}
                  </div>
                  {emailOtpSent && student.emailVerified === false && (
                    <div className="flex gap-2">
                      <input className="field font-mono text-xs" value={emailOtp} onChange={(e) => setEmailOtp(e.target.value)} maxLength={6} />
                      <button
                        type="button"
                        onClick={() => {
                          updateStudentProfile(student.id, { emailVerified: true });
                          setEmailOtpSent(false);
                          api.notify('Email address verified via OTP.');
                        }}
                        className="px-3 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                      >
                        Verify
                      </button>
                    </div>
                  )}
                </div>

                {/* APAAR / ABC ID Linking */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-[#0F294A] inline-flex items-center gap-1.5">
                      <Fingerprint className="w-4 h-4 text-[#C2571A]" /> APAAR / ABC ID Linking
                    </div>
                    {student.apaarStatus === 'Verified' && (
                      <span className="text-[11px] font-semibold text-[#15803D]">Linked</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      className="field font-mono text-xs"
                      value={apaarInput}
                      onChange={(e) => setApaarInput(e.target.value)}
                      placeholder="4821-9034-6172"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        syncStudentApaarDigiLocker(student.id, apaarInput.trim() || undefined);
                        api.notify('APAAR & ABC ID synced with DigiLocker Vault.');
                      }}
                      className="px-3 min-h-[40px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Link APAAR
                    </button>
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    ABC ID: {student.abcId} · DigiLocker: {student.digiLockerHandle ?? 'Not synced'}
                  </div>
                </div>
              </div>
            )}

            {step === 'personal' && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Full Name
                  <input className="field mt-1" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                </label>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Father / Guardian Name
                  <input className="field mt-1" value={fatherName} onChange={(e) => setFatherName(e.target.value)} />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Date of Birth
                    <input type="date" className="field mt-1 font-mono" value={dob} onChange={(e) => setDob(e.target.value)} />
                  </label>
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Gender
                    <select className="field mt-1" value={gender} onChange={(e) => setGender(e.target.value as StudentProfile['gender'])}>
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Reservation Category
                    <select className="field mt-1" value={category} onChange={(e) => setCategory(e.target.value as StudentProfile['category'])}>
                      <option value="General">General</option>
                      <option value="OBC">OBC</option>
                      <option value="SC">SC</option>
                      <option value="ST">ST</option>
                      <option value="EWS">EWS</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    District
                    <input className="field mt-1" value={district} onChange={(e) => setDistrict(e.target.value)} />
                  </label>
                </div>
                <button type="button" onClick={handleSaveProfile} className="w-full min-h-[44px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer">
                  Save Personal Details
                </button>
              </div>
            )}

            {step === 'academic' && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Board / University
                    <input className="field mt-1" value={boardOrUniversity} onChange={(e) => setBoardOrUniversity(e.target.value)} />
                  </label>
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Passing Year
                    <input type="number" className="field mt-1 font-mono" value={passingYear} onChange={(e) => setPassingYear(e.target.value)} />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Stream
                    <select className="field mt-1" value={stream} onChange={(e) => setStream(e.target.value)}>
                      <option value="Science (PCM)">Science (PCM)</option>
                      <option value="Science (PCB)">Science (PCB)</option>
                      <option value="Commerce">Commerce</option>
                      <option value="Arts / Humanities">Arts / Humanities</option>
                      <option value="B.Sc. Physics">B.Sc. Physics</option>
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[#0F172A]">
                    Qualifying Marks (%)
                    <input type="number" step="0.1" className="field mt-1 font-mono" value={percentageMarks} onChange={(e) => setPercentageMarks(e.target.value)} />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Subjects Studied (comma separated)
                  <input className="field mt-1" value={subjectsCsv} onChange={(e) => setSubjectsCsv(e.target.value)} placeholder="Physics, Chemistry, Mathematics, English" />
                </label>
                <button type="button" onClick={handleSaveProfile} className="w-full min-h-[44px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer">
                  Save Academic Record
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => api.open('apply')}
              className="w-full min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <span>Proceed to Admission Applications</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ADMISSION APPLICATION & MY APPLICATIONS LISTING (STAGES 3–7 & 10–11)
 * ========================================================================== */
export function SuperAdmissionScreen({
  api,
  studentId,
  drafts,
  onSaveDraft,
  onRemoveDraft,
  onTrackApplication,
  onAdmissionCompleted,
}: {
  api: AppApi;
  studentId?: string;
  drafts: DraftApplicationItem[];
  onSaveDraft: (draft: DraftApplicationItem) => void;
  onRemoveDraft: (id: string) => void;
  onTrackApplication: (appId: string) => void;
  onAdmissionCompleted: () => void;
}) {
  const {
    state,
    selectedSessionId,
    submitApplication,
    confirmStudentAdmission,
    getCourseFeeForSession,
    updateStudentProfile,
    syncStudentApaarDigiLocker,
  } = usePortal();

  const student = getActiveStudentForSuperApp(state.students, api.personaId, studentId);
  const completion = computeProfileCompletion(student);

  const studentApplications = useMemo(
    () =>
      state.applications
        .filter((a) => a.studentId === student.id)
        .filter((a) => selectedSessionId === 'ALL' || a.sessionId === selectedSessionId),
    [state.applications, student.id, selectedSessionId]
  );

  const [viewMode, setViewMode] = useState<'list' | 'new'>('list');
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);

  // Step 1 Selection state
  const activeSessions = state.sessions;
  const [sessionId, setSessionId] = useState(
    selectedSessionId !== 'ALL' ? selectedSessionId : activeSessions[0]?.id ?? 'SES-2026-27'
  );
  const [universityId, setUniversityId] = useState(state.universities[0]?.id ?? 'UNI-001');
  const filteredColleges = useMemo(
    () => state.colleges.filter((c) => c.universityId === universityId),
    [state.colleges, universityId]
  );
  const [collegeId, setCollegeId] = useState(filteredColleges[0]?.id ?? 'COL-001');
  const filteredCourses = useMemo(
    () => state.courses.filter((c) => c.collegeId === collegeId),
    [state.courses, collegeId]
  );
  const [courseId, setCourseId] = useState(filteredCourses[0]?.id ?? 'CRS-001');

  useEffect(() => {
    if (!filteredColleges.some((c) => c.id === collegeId) && filteredColleges[0]) {
      setCollegeId(filteredColleges[0].id);
    }
  }, [filteredColleges, collegeId]);

  useEffect(() => {
    if (!filteredCourses.some((c) => c.id === courseId) && filteredCourses[0]) {
      setCourseId(filteredCourses[0].id);
    }
  }, [filteredCourses, courseId]);

  const selectedCourse = state.courses.find((c) => c.id === courseId) ?? filteredCourses[0] ?? state.courses[0];
  const selectedCollege = state.colleges.find((c) => c.id === collegeId) ?? filteredColleges[0] ?? state.colleges[0];
  const selectedUniversity = state.universities.find((u) => u.id === universityId) ?? state.universities[0];
  const selectedRule = selectedCourse
    ? resolveEligibilityRule(state.eligibilityRules, selectedCourse.id, selectedUniversity?.id, sessionId)
    : undefined;
  const feeSchedule = selectedCourse ? getCourseFeeForSession(selectedCourse.id, sessionId) : null;

  // Real-time Mandatory Pre-Application Eligibility Gate
  const eligibility = useMemo(() => {
    if (!selectedCourse) return null;
    return evaluateStudentEligibility(
      {
        category: student.category,
        percentageMarks: student.percentageMarks,
        stream: student.stream,
        qualifyingExam: student.qualifyingExam,
        subjectsStudied: student.subjectsStudied,
        dob: student.dob,
        passingYear: student.passingYear,
      },
      selectedRule,
      selectedCourse
    );
  }, [student, selectedCourse, selectedRule]);

  // Step 2 Document Uploads (device file or DigiLocker)
  const requiredDocTypes = useMemo<UploadedDocument['docType'][]>(() => {
    const base: UploadedDocument['docType'][] = ['10th Marksheet', '12th Marksheet', 'Photograph', 'Signature'];
    if (student.category !== 'General') {
      base.push('Category Certificate');
    }
    return base;
  }, [student.category]);

  const [attachedDocs, setAttachedDocs] = useState<
    Partial<Record<UploadedDocument['docType'], { fileName: string; source: 'DigiLocker' | 'Device' }>>
  >({
    '10th Marksheet': { fileName: '10th_Marksheet_DigiLocker.pdf', source: 'DigiLocker' },
    '12th Marksheet': { fileName: '12th_Marksheet_DigiLocker.pdf', source: 'DigiLocker' },
    Photograph: { fileName: 'candidate_passport_photo.jpg', source: 'DigiLocker' },
    Signature: { fileName: 'candidate_signature.png', source: 'DigiLocker' },
  });

  // Payment & Modals
  const [payMethod, setPayMethod] = useState<PaymentTransaction['method']>('UPI');
  const [ackApp, setAckApp] = useState<AdmissionApplication | null>(null);
  const [completeModalApp, setCompleteModalApp] = useState<AdmissionApplication | null>(null);
  const [completeMethod, setCompleteMethod] = useState<PaymentTransaction['method']>('UPI');
  const [issuedReg, setIssuedReg] = useState<StudentRegistration | null>(null);

  const allDocsAttached = requiredDocTypes.every((doc) => Boolean(attachedDocs[doc]));

  const handlePayAndSubmit = () => {
    if (!selectedCourse || !selectedCollege || !selectedUniversity || !eligibility || !eligibility.eligible) {
      api.notify('Pre-application eligibility check must pass before submission.');
      return;
    }
    const docs: UploadedDocument[] = requiredDocTypes.map((docType, idx) => ({
      id: `DOC-${Date.now()}-${idx}`,
      docType,
      fileName: attachedDocs[docType]?.fileName ?? `${docType.replace(/\s+/g, '_')}.pdf`,
      mimeType: docType === 'Photograph' ? 'image/jpeg' : docType === 'Signature' ? 'image/png' : 'application/pdf',
      sizeKb: 185,
      uploadedAt: new Date().toISOString().slice(0, 10),
      verified: attachedDocs[docType]?.source === 'DigiLocker' ? 'Verified' : 'Pending',
    }));

    const { application } = submitApplication({
      studentId: student.id,
      studentName: student.fullName,
      sessionId,
      category: student.category,
      qualifyingExam: student.qualifyingExam,
      boardOrUniversity: student.boardOrUniversity,
      stream: student.stream,
      percentageMarks: student.percentageMarks,
      subjectsStudied: student.subjectsStudied,
      preferences: [
        {
          rank: 1,
          universityId: selectedUniversity.id,
          collegeId: selectedCollege.id,
          courseId: selectedCourse.id,
          subjectCombination: selectedCourse.subjectCombinations?.[0] ?? selectedCourse.subjects.slice(0, 3).join(' + '),
        },
      ],
      documents: docs,
      status: 'submitted',
      paymentStatus: 'Verified',
      applicationFee: feeSchedule?.applicationFee ?? selectedCourse.applicationFee ?? 500,
    });

    setAckApp(application);
    setViewMode('list');
    setWizardStep(1);
    api.notify(`Application ${application.id} locked & submitted.`);
  };

  const handleCompleteAdmission = () => {
    if (!completeModalApp) return;
    const reg = confirmStudentAdmission(completeModalApp.id, completeMethod, { autoIssuePrn: true });
    setCompleteModalApp(null);
    if (reg) {
      setIssuedReg(reg);
      onAdmissionCompleted();
      api.notify(`PRN ${reg.registrationNumber} generated & deposited to DigiLocker Vault.`);
    }
  };

  return (
    <div>
      <BackBar title="Admission Applications" onBack={api.back} />
      <div className="p-4 space-y-3">
        {/* Segmented Tabs: My Applications vs New Application */}
        <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
              viewMode === 'list' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
            }`}
          >
            My Applications ({studentApplications.length + drafts.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('new')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1 ${
              viewMode === 'new' ? 'bg-[#C2571A] text-white' : 'text-[#475569]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> New Application
          </button>
        </div>

        {/* MY APPLICATIONS LISTING (STAGE 7 FIX) */}
        {viewMode === 'list' && (
          <div className="space-y-3">
            {studentApplications.length === 0 && drafts.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 text-center space-y-2.5">
                <FileText className="w-8 h-8 text-[#94A3B8] mx-auto" />
                <div className="text-sm font-semibold text-[#0F294A]">No admission applications yet</div>
                <p className="text-xs text-[#64748B]">
                  Start a new admission application with live eligibility verification and instant acknowledgement receipt.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode('new')}
                  className="min-h-[44px] px-4 rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer"
                >
                  Apply for Session {selectedSessionId === 'ALL' ? '2026–27' : formatSessionShort(selectedSessionId)}
                </button>
              </div>
            ) : null}

            {/* Submitted Applications */}
            {studentApplications.map((app) => {
              const appUniId = app.allottedUniversityId ?? app.preferences[0]?.universityId ?? '';
              const appColId = app.allottedCollegeId ?? app.preferences[0]?.collegeId ?? '';
              const appCrsId = app.allottedCourseId ?? app.preferences[0]?.courseId ?? '';
              const uni = state.universities.find((u) => u.id === appUniId);
              const col = state.colleges.find((c) => c.id === appColId);
              const crs = state.courses.find((c) => c.id === appCrsId);
              const reg = state.registrations.find((r) => r.applicationId === app.id);
              const isMeritSelected = app.status === 'merit_selected';

              return (
                <article key={app.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-[#0F294A]">{app.id}</div>
                      <div className="text-sm font-semibold text-[#0F172A] leading-snug mt-0.5">
                        {crs?.name ?? appCrsId}
                      </div>
                      <div className="text-[11px] text-[#64748B] mt-0.5">
                        {col?.name ?? appColId} · {uni?.code ?? appUniId}
                      </div>
                    </div>
                    <StatusText status={app.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-[#475569] border-t border-[#F1F5F9] pt-2 font-mono tabular-nums">
                    <span>Session {formatSessionShort(app.sessionId)}</span>
                    <span>·</span>
                    <span>Submitted {formatDateDDMMYYYY(app.submittedAt)}</span>
                    <span>·</span>
                    <span className={app.paymentStatus === 'Verified' ? 'text-[#15803D] font-semibold' : 'text-[#B45309] font-semibold'}>
                      Fee {app.paymentStatus === 'Verified' ? 'Paid' : app.paymentStatus}
                    </span>
                  </div>

                  {/* Stage 9/10 Merit Selection Callout Banner */}
                  {isMeritSelected && (
                    <div className="rounded-lg bg-[#F0FDF4] border border-[#86EFAC] p-3 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#14532D]">
                        <Sparkles className="w-4 h-4 text-[#15803D] shrink-0" />
                        <span>Selected in Merit List — Complete Admission</span>
                      </div>
                      <p className="text-[11px] text-[#166534]">
                        {app.meritRank ? `Merit Rank #${app.meritRank} allotted. ` : ''}
                        Accept your seat and pay the rate-locked annual fee to immediately generate your University PRN &amp; Registration Slip.
                      </p>
                      <button
                        type="button"
                        onClick={() => setCompleteModalApp(app)}
                        className="w-full min-h-[42px] rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                      >
                        Accept Seat &amp; Complete Admission
                      </button>
                    </div>
                  )}

                  {reg && (
                    <div className="rounded-lg bg-[#EEF4FA] border border-[#0F294A]/15 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#64748B]">University PRN Issued</div>
                        <div className="font-mono font-bold text-[#0F294A] truncate">{reg.registrationNumber}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIssuedReg(reg)}
                        className="h-8 px-2.5 rounded-md bg-white border border-[#CBD5E1] text-[11px] font-semibold text-[#0F294A] cursor-pointer shrink-0"
                      >
                        Reg. Slip
                      </button>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAckApp(app)}
                      className="min-h-[40px] px-2.5 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F294A] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> View Acknowledgement
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTrackApplication(app.id);
                        api.open('tracker');
                      }}
                      className="min-h-[40px] px-2.5 rounded-lg bg-[#0F294A] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Track Status <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}

            {/* Saved Draft Applications */}
            {drafts.map((draft) => {
              const col = state.colleges.find((c) => c.id === draft.collegeId);
              const crs = state.courses.find((c) => c.id === draft.courseId);
              return (
                <article key={draft.id} className="bg-white border border-dashed border-[#CBD5E1] rounded-xl p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-xs font-semibold text-[#64748B]">{draft.id}</div>
                      <div className="text-sm font-semibold text-[#0F294A]">{crs?.name ?? draft.courseId}</div>
                      <div className="text-[11px] text-[#64748B]">{col?.name} · Session {formatSessionShort(draft.sessionId)}</div>
                    </div>
                    <StatusText status="draft" />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSessionId(draft.sessionId);
                        setUniversityId(draft.universityId);
                        setCollegeId(draft.collegeId);
                        setCourseId(draft.courseId);
                        onRemoveDraft(draft.id);
                        setViewMode('new');
                        setWizardStep(1);
                      }}
                      className="flex-1 min-h-[40px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Resume Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveDraft(draft.id)}
                      className="min-h-[40px] px-3 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#64748B] cursor-pointer"
                    >
                      Discard
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* NEW APPLICATION WIZARD (STAGES 2–6) */}
        {viewMode === 'new' && (
          <div className="space-y-3">
            {/* Gate: Mandatory Profile Completion Lock */}
            {!completion.isReadyForAdmission ? (
              <div className="bg-white border border-[#F59E0B] rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Lock className="w-5 h-5 text-[#B45309] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-bold text-[#0F294A]">Profile Completion Required ({completion.percent}%)</div>
                    <p className="text-xs text-[#475569] mt-0.5">
                      Complete mandatory contact OTP verification, APAAR/ABC ID linking, and prior academic marks before applying.
                    </p>
                  </div>
                </div>
                <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-2.5 text-[11px] text-[#92400E] space-y-1">
                  <div className="font-semibold">Pending Requirements:</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {completion.missing.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => api.open('profile')}
                    className="flex-1 min-h-[44px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
                  >
                    Open Profile Builder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateStudentProfile(student.id, {
                        emailVerified: true,
                        mobileVerified: true,
                        subjectsStudied:
                          student.subjectsStudied.length >= 2
                            ? student.subjectsStudied
                            : ['Physics', 'Chemistry', 'Mathematics', 'English'],
                      });
                      if (!student.apaarId) {
                        syncStudentApaarDigiLocker(student.id);
                      }
                      api.notify('Verified OTP & synced APAAR profile. Admission form unlocked.');
                    }}
                    className="min-h-[44px] px-3 rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Quick Verify
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* 4-Step Wizard Indicator */}
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { n: 1 as const, label: '1. Eligibility' },
                    { n: 2 as const, label: '2. Docs' },
                    { n: 3 as const, label: '3. Review' },
                    { n: 4 as const, label: '4. Pay' },
                  ].map((s) => (
                    <div
                      key={s.n}
                      className={`h-8 rounded-md flex items-center justify-center text-[10px] font-semibold ${
                        wizardStep === s.n
                          ? 'bg-[#0F294A] text-white'
                          : wizardStep > s.n
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {s.label}
                    </div>
                  ))}
                </div>

                {/* STEP 1: SESSION, UNIVERSITY, COLLEGE, COURSE & MANDATORY ELIGIBILITY GATE */}
                {wizardStep === 1 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                    <div className="text-xs font-semibold text-[#0F294A]">
                      Select Session, Institution &amp; Course
                    </div>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Academic Session
                      <select className="field mt-1" value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
                        {activeSessions.map((ses) => (
                          <option key={ses.id} value={ses.id}>
                            {ses.label} {ses.active ? '(Active)' : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      University
                      <select className="field mt-1" value={universityId} onChange={(e) => setUniversityId(e.target.value)}>
                        {state.universities.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      College
                      <select className="field mt-1" value={collegeId} onChange={(e) => setCollegeId(e.target.value)}>
                        {filteredColleges.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold text-[#0F172A]">
                      Course / Programme
                      <select className="field mt-1" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                        {filteredCourses.map((crs) => (
                          <option key={crs.id} value={crs.id}>
                            {crs.name} ({crs.level})
                          </option>
                        ))}
                      </select>
                    </label>

                    {/* Mandatory Pre-Application Eligibility Gate Result Card */}
                    {eligibility && (
                      <div
                        className={`rounded-xl border p-3 space-y-2 ${
                          eligibility.eligible
                            ? 'bg-[#F0FDF4] border-[#86EFAC]'
                            : 'bg-[#FEF2F2] border-[#FECACA]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                            {eligibility.eligible ? (
                              <>
                                <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                                <span className="text-[#14532D]">Pre-Application Eligibility: PASSED</span>
                              </>
                            ) : (
                              <>
                                <XCircle className="w-4 h-4 text-[#B91C1C]" />
                                <span className="text-[#991B1B]">Ineligible for Selected Course</span>
                              </>
                            )}
                          </div>
                          <span className="font-mono text-[10px] font-semibold text-[#475569]">
                            Min {eligibility.minRequiredMarks}% ({student.category})
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {eligibility.checks.map((chk) => (
                            <div key={chk.label} className="flex items-start gap-2 text-[11px]">
                              {chk.passed ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                              ) : (
                                <AlertCircle className="w-3.5 h-3.5 text-[#B91C1C] shrink-0 mt-0.5" />
                              )}
                              <div className="min-w-0">
                                <span className="font-semibold text-[#0F172A]">{chk.label}: </span>
                                <span className="text-[#475569]">{chk.detail}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        {!eligibility.eligible && (
                          <p className="text-[11px] font-medium text-[#991B1B] pt-1 border-t border-[#FECACA]">
                            Submission is locked because one or more mandatory course criteria are unmet. Choose another eligible course or update your Academic Profile.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSaveDraft({
                            id: `DRF-${Date.now().toString().slice(-5)}`,
                            sessionId,
                            universityId,
                            collegeId,
                            courseId,
                            savedAt: new Date().toISOString(),
                          });
                          setViewMode('list');
                          api.notify('Draft saved in My Applications.');
                        }}
                        className="min-h-[44px] px-3 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        disabled={!eligibility?.eligible}
                        onClick={() => setWizardStep(2)}
                        className="flex-1 min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        {eligibility?.eligible ? 'Next: Upload Documents' : 'Eligibility Gate Blocked'}
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: DOCUMENT UPLOAD (DEVICE OR DIGILOCKER VAULT) */}
                {wizardStep === 2 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                    <div className="text-xs font-semibold text-[#0F294A]">
                      Stage 4 · Upload or Fetch from DigiLocker
                    </div>
                    <div className="space-y-2.5">
                      {requiredDocTypes.map((docType) => {
                        const attached = attachedDocs[docType];
                        return (
                          <div key={docType} className="rounded-lg border border-[#E2E8F0] p-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[#0F172A]">{docType}</span>
                              {attached ? (
                                <span className="text-[10px] font-mono font-semibold text-[#15803D]">
                                  {attached.source} Attached
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono text-[#B45309]">Required</span>
                              )}
                            </div>
                            {attached && (
                              <div className="text-[11px] font-mono text-[#475569] truncate">{attached.fileName}</div>
                            )}
                            <div className="flex gap-2">
                              <label className="flex-1 min-h-[36px] rounded-md border border-[#CBD5E1] bg-[#F8FAFC] text-[11px] font-semibold text-[#0F294A] inline-flex items-center justify-center gap-1 cursor-pointer">
                                <Upload className="w-3.5 h-3.5" />
                                <span>Upload File</span>
                                <input
                                  type="file"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (!file) return;
                                    setAttachedDocs((prev) => ({
                                      ...prev,
                                      [docType]: { fileName: file.name, source: 'Device' },
                                    }));
                                  }}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setAttachedDocs((prev) => ({
                                    ...prev,
                                    [docType]: {
                                      fileName: `${docType.replace(/[^A-Za-z0-9]+/g, '_')}_DigiLocker.pdf`,
                                      source: 'DigiLocker',
                                    },
                                  }));
                                  api.notify(`${docType} fetched from DigiLocker Vault.`);
                                }}
                                className="flex-1 min-h-[36px] rounded-md bg-[#EEF4FA] text-[11px] font-semibold text-[#0F294A] inline-flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E]" /> DigiLocker
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setWizardStep(1)}
                        className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        disabled={!allDocsAttached}
                        onClick={() => setWizardStep(3)}
                        className="flex-1 min-h-[44px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Review Application
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: SUMMARY REVIEW */}
                {wizardStep === 3 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3 text-xs">
                    <div className="font-semibold text-[#0F294A]">Summary Review Before Payment</div>
                    <dl className="space-y-2 border-t border-b border-[#E2E8F0] py-2.5">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Applicant</dt>
                        <dd className="font-semibold text-[#0F172A] text-right">{student.fullName}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">APAAR ID</dt>
                        <dd className="font-mono text-[#0F294A]">{student.apaarId}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Session</dt>
                        <dd className="font-mono">{formatSessionShort(sessionId)}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">University</dt>
                        <dd className="font-medium text-right">{selectedUniversity?.name}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">College</dt>
                        <dd className="font-medium text-right">{selectedCollege?.name}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Course</dt>
                        <dd className="font-semibold text-[#0F294A] text-right">{selectedCourse?.name}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Eligibility Gate</dt>
                        <dd className="font-semibold text-[#15803D]">Passed ({student.percentageMarks}%)</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748B]">Documents</dt>
                        <dd className="font-mono">{requiredDocTypes.length} Attached</dd>
                      </div>
                    </dl>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setWizardStep(2)}
                        className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setWizardStep(4)}
                        className="flex-1 min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer"
                      >
                        Proceed to Fee Payment
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: FEE PAYMENT GATEWAY & SUBMISSION */}
                {wizardStep === 4 && (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#0F294A]">
                      <CreditCard className="w-4 h-4 text-[#C2571A]" /> Stage 5 · Application Fee Payment
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#64748B]">Application Fee ({formatSessionShort(sessionId)})</span>
                        <span className="font-mono font-bold text-[#0F294A] tabular-nums">
                          INR {(feeSchedule?.applicationFee ?? 500).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-[#64748B]">
                        <span>Fee Schedule Version</span>
                        <span className="font-mono">{feeSchedule?.version ?? 'v2026.1'}</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#475569]">Payment Method</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(['UPI', 'NetBanking', 'Debit Card'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setPayMethod(m)}
                            className={`min-h-[40px] rounded-lg border text-xs font-semibold cursor-pointer ${
                              payMethod === m
                                ? 'border-[#0F294A] bg-[#EEF4FA] text-[#0F294A]'
                                : 'border-[#E2E8F0] bg-white text-[#475569]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setWizardStep(3)}
                        className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={handlePayAndSubmit}
                        className="flex-1 min-h-[44px] rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                      >
                        Pay INR {(feeSchedule?.applicationFee ?? 500).toLocaleString('en-IN')} &amp; Submit
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Stage 10 -> 11 Complete Admission Modal */}
      {completeModalApp && (() => {
        const completeCourseId = completeModalApp.allottedCourseId ?? completeModalApp.preferences[0]?.courseId ?? '';
        const fee = getCourseFeeForSession(completeCourseId, completeModalApp.sessionId);
        const totalAdmissionFee = fee.tuitionFee + fee.admissionFee + fee.developmentFee;
        const crs = state.courses.find((c) => c.id === completeCourseId);
        return (
          <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-end sm:items-center justify-center p-3">
            <div className="w-full max-w-sm bg-white rounded-2xl border border-[#E2E8F0] p-4 space-y-3 shadow-xl">
              <div className="text-sm font-bold text-[#0F294A]">Stage 10 · Accept Seat &amp; Complete Admission</div>
              <p className="text-xs text-[#475569]">
                Confirm your allotted seat in <strong>{crs?.name}</strong> ({formatSessionShort(completeModalApp.sessionId)}). Your University Registration / PRN Number and DigiLocker Slip will be generated immediately.
              </p>
              <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Tuition Fee</span>
                  <span>INR {fee.tuitionFee.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Admission + Dev Fee</span>
                  <span>INR {(fee.admissionFee + fee.developmentFee).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between font-bold text-[#0F294A] border-t border-[#E2E8F0] pt-1.5 mt-1">
                  <span>Total Payable ({fee.version})</span>
                  <span>INR {totalAdmissionFee.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['UPI', 'NetBanking', 'Debit Card'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCompleteMethod(m)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      completeMethod === m ? 'border-[#0F294A] bg-[#EEF4FA] text-[#0F294A]' : 'border-[#E2E8F0] text-[#475569]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCompleteModalApp(null)}
                  className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#475569] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCompleteAdmission}
                  className="flex-1 min-h-[44px] rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                >
                  Pay &amp; Generate PRN
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Print-Ready Application Acknowledgement Receipt */}
      {ackApp && (
        <ApplicationAcknowledgementModal
          application={ackApp}
          student={student}
          university={state.universities.find((u) => u.id === (ackApp.allottedUniversityId ?? ackApp.preferences[0]?.universityId))}
          college={state.colleges.find((c) => c.id === (ackApp.allottedCollegeId ?? ackApp.preferences[0]?.collegeId))}
          course={state.courses.find((c) => c.id === (ackApp.allottedCourseId ?? ackApp.preferences[0]?.courseId))}
          payment={state.payments.find((p) => p.referenceId === ackApp.id)}
          onClose={() => setAckApp(null)}
        />
      )}

      {/* Official University Registration Acknowledgement Slip */}
      {issuedReg && (
        <RegistrationSlipModal
          registration={issuedReg}
          student={student}
          university={state.universities.find((u) => u.id === issuedReg.universityId)}
          college={state.colleges.find((c) => c.id === issuedReg.collegeId)}
          course={state.courses.find((c) => c.id === issuedReg.courseId)}
          onClose={() => setIssuedReg(null)}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 3. ADMISSION TRACKER WITH FULL APPLICATION LISTING (STAGE 7–11)
 * ========================================================================== */
export function SuperTrackerScreen({
  api,
  studentId,
  focusedAppId,
  onAdmissionCompleted,
}: {
  api: AppApi;
  studentId?: string;
  focusedAppId?: string | null;
  onAdmissionCompleted: () => void;
}) {
  const { state, confirmStudentAdmission } = usePortal();
  const student = getActiveStudentForSuperApp(state.students, api.personaId, studentId);
  const myApps = useMemo(
    () => state.applications.filter((a) => a.studentId === student.id),
    [state.applications, student.id]
  );

  const [selectedId, setSelectedId] = useState<string>(focusedAppId ?? myApps[0]?.id ?? '');
  const [ackApp, setAckApp] = useState<AdmissionApplication | null>(null);
  const [regModal, setRegModal] = useState<StudentRegistration | null>(null);

  useEffect(() => {
    if (focusedAppId && myApps.some((a) => a.id === focusedAppId)) {
      setSelectedId(focusedAppId);
    } else if (!myApps.some((a) => a.id === selectedId) && myApps[0]) {
      setSelectedId(myApps[0].id);
    }
  }, [focusedAppId, myApps, selectedId]);

  const activeApp = myApps.find((a) => a.id === selectedId) ?? myApps[0];
  const activeReg = activeApp ? state.registrations.find((r) => r.applicationId === activeApp.id) : undefined;

  const statusOrder: Record<AdmissionApplication['status'], number> = {
    draft: 3,
    submitted: 5,
    under_scrutiny: 6,
    correction_required: 6,
    eligible: 7,
    waitlisted: 7,
    merit_selected: 8,
    admission_confirmed: 9,
    registered: 10,
    rejected: 6,
  };
  const stageIdx = activeApp ? statusOrder[activeApp.status] ?? 5 : 1;

  const stages = [
    { n: 1, title: 'Account & OTP Verification', detail: 'Mobile, Email & APAAR linked' },
    { n: 2, title: 'Academic Profile Completed', detail: `${student.percentageMarks}% · ${student.stream}` },
    { n: 3, title: 'Pre-Application Eligibility', detail: 'Passed all course criteria' },
    { n: 4, title: 'Documents Uploaded', detail: `${activeApp?.documents.length ?? 0} verified/attached` },
    { n: 5, title: 'Application Fee Paid & Submitted', detail: activeApp ? formatDateDDMMYYYY(activeApp.submittedAt) : 'Pending' },
    { n: 6, title: 'College Document Scrutiny', detail: activeApp?.scrutinyRemarks ?? 'In institutional queue' },
    { n: 7, title: 'University Eligibility Verified', detail: stageIdx >= 7 ? 'Verified for Merit Engine' : 'Awaiting scrutiny' },
    { n: 8, title: 'Merit List Publication', detail: activeApp?.meritRank ? `Selected · Rank #${activeApp.meritRank}` : 'Pending merit publish' },
    { n: 9, title: 'Seat Acceptance & Admission Fee', detail: stageIdx >= 9 ? 'Annual fee rate-locked & paid' : 'Due after merit selection' },
    { n: 10, title: 'PRN & DigiLocker Vault Slip', detail: activeReg ? activeReg.registrationNumber : 'Unlocks Exams & Results' },
  ];

  return (
    <div>
      <BackBar title="Admission Tracker" onBack={api.back} />
      <div className="p-4 space-y-3">
        {myApps.length === 0 ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 text-center space-y-2">
            <p className="text-xs text-[#64748B]">No submitted applications found for {student.fullName}.</p>
            <button
              type="button"
              onClick={() => api.open('apply')}
              className="min-h-[42px] px-4 rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer"
            >
              Start Application
            </button>
          </div>
        ) : (
          <>
            {/* Application Switcher List */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                My Applications ({myApps.length})
              </div>
              {myApps.map((app) => {
                const appCrsId = app.allottedCourseId ?? app.preferences[0]?.courseId ?? '';
                const crs = state.courses.find((c) => c.id === appCrsId);
                const selected = app.id === activeApp?.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => setSelectedId(app.id)}
                    className={`w-full text-left rounded-xl border p-3 cursor-pointer ${
                      selected ? 'border-[#0F294A] bg-[#EEF4FA]' : 'border-[#E2E8F0] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F294A]">{app.id}</span>
                      <StatusText status={app.status} />
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A] mt-0.5 truncate">{crs?.name ?? appCrsId}</div>
                    <div className="text-[11px] font-mono text-[#64748B] mt-0.5">
                      Session {formatSessionShort(app.sessionId)} · {formatDateDDMMYYYY(app.submittedAt)}
                    </div>
                  </button>
                );
              })}
            </div>

            {activeApp && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                {activeApp.status === 'merit_selected' && (
                  <div className="rounded-lg bg-[#F0FDF4] border border-[#86EFAC] p-3 space-y-2">
                    <div className="text-xs font-bold text-[#14532D]">Selected in Merit List — Complete Admission</div>
                    <button
                      type="button"
                      onClick={() => {
                        const reg = confirmStudentAdmission(activeApp.id, 'UPI', { autoIssuePrn: true });
                        if (reg) {
                          setRegModal(reg);
                          onAdmissionCompleted();
                          api.notify(`Admission complete! PRN ${reg.registrationNumber} issued.`);
                        }
                      }}
                      className="w-full min-h-[42px] rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                    >
                      Pay Admission Fee &amp; Generate PRN
                    </button>
                  </div>
                )}

                <ol className="space-y-2.5">
                  {stages.map((st) => {
                    const done = st.n <= stageIdx;
                    return (
                      <li key={st.n} className="flex items-start gap-2.5">
                        <div
                          className={`mt-0.5 h-5 w-5 rounded-full grid place-items-center text-[10px] font-bold shrink-0 ${
                            done ? 'bg-[#15803D] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                          }`}
                        >
                          {done ? <Check className="w-3 h-3" /> : st.n}
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-semibold ${done ? 'text-[#0F294A]' : 'text-[#64748B]'}`}>
                            {st.title}
                          </div>
                          <div className="text-[11px] text-[#64748B] truncate">{st.detail}</div>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                <div className="flex gap-2 pt-2 border-t border-[#E2E8F0]">
                  <button
                    type="button"
                    onClick={() => setAckApp(activeApp)}
                    className="flex-1 min-h-[40px] rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer"
                  >
                    Acknowledgement
                  </button>
                  {activeReg ? (
                    <button
                      type="button"
                      onClick={() => setRegModal(activeReg)}
                      className="flex-1 min-h-[40px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Registration Slip
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => api.open('fees')}
                      className="flex-1 min-h-[40px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
                    >
                      Fee Ledger
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {ackApp && (
        <ApplicationAcknowledgementModal
          application={ackApp}
          student={student}
          university={state.universities.find((u) => u.id === (ackApp.allottedUniversityId ?? ackApp.preferences[0]?.universityId))}
          college={state.colleges.find((c) => c.id === (ackApp.allottedCollegeId ?? ackApp.preferences[0]?.collegeId))}
          course={state.courses.find((c) => c.id === (ackApp.allottedCourseId ?? ackApp.preferences[0]?.courseId))}
          payment={state.payments.find((p) => p.referenceId === ackApp.id)}
          onClose={() => setAckApp(null)}
        />
      )}
      {regModal && (
        <RegistrationSlipModal
          registration={regModal}
          student={student}
          university={state.universities.find((u) => u.id === regModal.universityId)}
          college={state.colleges.find((c) => c.id === regModal.collegeId)}
          course={state.courses.find((c) => c.id === regModal.courseId)}
          onClose={() => setRegModal(null)}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 4. SEMESTER-FILTERED EXAMINATION HUB (STAGE 11 / COURSE -> SEMESTER SUBJECTS)
 * ========================================================================== */
export function SuperExamsScreen({
  api,
  studentId,
}: {
  api: AppApi;
  studentId?: string;
}) {
  const { state, submitExamForm, updateExamApplication, getCourseFeeForSession } = usePortal();
  const student = getActiveStudentForSuperApp(state.students, api.personaId, studentId);

  const myRegs = useMemo(
    () => state.registrations.filter((r) => r.studentId === student.id),
    [state.registrations, student.id]
  );
  const myExamApps = useMemo(
    () => state.examApplications.filter((e) => e.studentId === student.id),
    [state.examApplications, student.id]
  );

  const locked = api.personaId === 'new' && myRegs.length === 0;

  const [tab, setTab] = useState<'form' | 'tickets' | 'results'>('form');
  const [selectedRegId, setSelectedRegId] = useState<string>(myRegs[0]?.id ?? '');
  const activeReg = myRegs.find((r) => r.id === selectedRegId) ?? myRegs[0];
  const activeCourse = state.courses.find((c) => c.id === activeReg?.courseId);

  const semesterOptions = useMemo(() => getSemestersForCourse(activeCourse), [activeCourse]);
  const [selectedSemester, setSelectedSemester] = useState<string>('');
  const [subjectsVerified, setSubjectsVerified] = useState(false);
  const [payMethod, setPayMethod] = useState<PaymentTransaction['method']>('UPI');
  const [admitModal, setAdmitModal] = useState<ExamApplication | null>(null);
  const [marksheetModal, setMarksheetModal] = useState<ExamApplication | null>(null);

  useEffect(() => {
    if (myRegs[0] && !myRegs.some((r) => r.id === selectedRegId)) {
      setSelectedRegId(myRegs[0].id);
    }
  }, [myRegs, selectedRegId]);

  useEffect(() => {
    setSubjectsVerified(false);
  }, [selectedRegId, selectedSemester]);

  const mappedSubjects = useMemo(
    () => (selectedSemester ? getSubjectsForCourseSemester(activeCourse, selectedSemester) : []),
    [activeCourse, selectedSemester]
  );

  const existingForSemester = useMemo(
    () =>
      myExamApps.find(
        (e) =>
          activeReg &&
          e.registrationNumber === activeReg.registrationNumber &&
          e.semester === selectedSemester
      ),
    [myExamApps, activeReg, selectedSemester]
  );

  const examFee = activeCourse
    ? getCourseFeeForSession(activeCourse.id, activeReg?.sessionId).examFee
    : 1200;

  const handleConfirmExamForm = () => {
    if (!activeReg || !selectedSemester || mappedSubjects.length === 0 || !subjectsVerified) {
      api.notify('Select Course & Semester and verify the loaded subjects first.');
      return;
    }
    const created = submitExamForm({
      registration: activeReg,
      semester: selectedSemester,
      attendancePercent: 88,
      method: payMethod,
      subjects: mappedSubjects.map((s) => `${s.code} · ${s.name} (${s.examType})`),
    });
    // Issue provisional hall ticket immediately once verified and paid
    updateExamApplication(
      created.id,
      {
        status: 'Admit Card Issued',
        admitCardNumber: `ADM-${activeReg.sessionId.replace('SES-', '')}-${created.id.slice(-4)}`,
        examCentre: `${state.colleges.find((c) => c.id === activeReg.collegeId)?.name ?? 'University Campus'} — Main Hall`,
        examDateRange: `${mappedSubjects[0]?.examDate ?? '12-05-2027'} to ${mappedSubjects[mappedSubjects.length - 1]?.examDate ?? '26-05-2027'}`,
      },
      'HALL_TICKET_ISSUED',
      `Generated Hall Ticket for ${selectedSemester} (${mappedSubjects.length} mapped papers)`
    );
    setTab('tickets');
    api.notify(`Exam Form confirmed for ${selectedSemester}. Hall Ticket ready!`);
  };

  return (
    <div>
      <BackBar title="Examination Hub" onBack={api.back} />
      <div className="p-4 space-y-3">
        {locked ? (
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-2.5 text-center">
            <Lock className="w-7 h-7 text-[#94A3B8] mx-auto" />
            <div className="text-sm font-semibold text-[#0F294A]">Examination Hub Locked</div>
            <p className="text-xs text-[#64748B]">
              Complete Admission &amp; generate your University Registration / PRN Number to unlock Semester Exam Forms and Hall Tickets.
            </p>
            <button
              type="button"
              onClick={() => api.open('apply')}
              className="min-h-[42px] px-4 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
            >
              Go to My Applications
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-1 bg-white p-1 rounded-xl border border-[#E2E8F0]">
              {(
                [
                  { id: 'form', label: 'Exam Form' },
                  { id: 'tickets', label: `Hall Tickets (${myExamApps.length})` },
                  { id: 'results', label: 'Results' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-[38px] rounded-lg text-[11px] font-semibold cursor-pointer ${
                    tab === t.id ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB 1: COURSE -> SEMESTER CASCADING SUBJECT FILTER */}
            {tab === 'form' && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
                <div className="text-xs font-semibold text-[#0F294A]">
                  Course &amp; Semester Subject Selection
                </div>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Enrolled Course (PRN)
                  <select
                    className="field mt-1"
                    value={activeReg?.id ?? ''}
                    onChange={(e) => {
                      setSelectedRegId(e.target.value);
                      setSelectedSemester('');
                    }}
                  >
                    {myRegs.map((reg) => {
                      const crs = state.courses.find((c) => c.id === reg.courseId);
                      return (
                        <option key={reg.id} value={reg.id}>
                          {crs?.name ?? reg.courseId} ({reg.registrationNumber})
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="block text-xs font-semibold text-[#0F172A]">
                  Select Semester (Required)
                  <select
                    className="field mt-1"
                    value={selectedSemester}
                    onChange={(e) => setSelectedSemester(e.target.value)}
                  >
                    <option value="">-- Choose Semester to Load Subjects --</option>
                    {semesterOptions.map((sem) => (
                      <option key={sem} value={sem}>
                        {sem}
                      </option>
                    ))}
                  </select>
                </label>

                {!selectedSemester ? (
                  <div className="rounded-lg bg-[#F8FAFC] border border-dashed border-[#CBD5E1] p-3 text-xs text-[#64748B]">
                    Choose a semester above to dynamically load mapped Theory &amp; Practical subjects, credits, and exam schedule slots.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#0F294A]">
                      <span>{selectedSemester} Mapped Papers ({mappedSubjects.length})</span>
                      <span className="font-mono text-[#64748B]">
                        {mappedSubjects.reduce((acc, s) => acc + s.credits, 0)} Credits
                      </span>
                    </div>

                    <div className="space-y-2">
                      {mappedSubjects.map((sub) => (
                        <div key={sub.code} className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] font-bold text-[#0F294A]">{sub.code}</span>
                              <div className="text-xs font-semibold text-[#0F172A] leading-snug">{sub.name}</div>
                            </div>
                            <span
                              className={`text-[10px] font-semibold shrink-0 ${
                                sub.examType === 'Practical' ? 'text-[#0F766E]' : 'text-[#C2571A]'
                              }`}
                            >
                              {sub.examType} · {sub.credits} Cr
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-[#64748B]">
                            Exam: {sub.examDate} · {sub.slot}
                          </div>
                        </div>
                      ))}
                    </div>

                    {existingForSemester ? (
                      <div className="rounded-lg bg-[#F0FDF4] border border-[#86EFAC] p-3 space-y-2">
                        <div className="text-xs font-semibold text-[#14532D]">
                          Exam Form Submitted for {selectedSemester}
                        </div>
                        <button
                          type="button"
                          onClick={() => setAdmitModal(existingForSemester)}
                          className="w-full min-h-[40px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
                        >
                          View / Print Hall Ticket
                        </button>
                      </div>
                    ) : (
                      <>
                        <label className="flex items-start gap-2 text-xs text-[#334155] pt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={subjectsVerified}
                            onChange={(e) => setSubjectsVerified(e.target.checked)}
                            className="mt-0.5"
                          />
                          <span>
                            I have verified all {mappedSubjects.length} Theory &amp; Practical subjects for <strong>{selectedSemester}</strong>.
                          </span>
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['UPI', 'NetBanking', 'Debit Card'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setPayMethod(m)}
                              className={`min-h-[36px] rounded-lg border text-[11px] font-semibold cursor-pointer ${
                                payMethod === m ? 'border-[#0F294A] bg-[#EEF4FA] text-[#0F294A]' : 'border-[#E2E8F0] text-[#475569]'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={!subjectsVerified}
                          onClick={handleConfirmExamForm}
                          className="w-full min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Confirm Form &amp; Pay INR {examFee.toLocaleString('en-IN')}
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: HALL TICKETS */}
            {tab === 'tickets' && (
              <div className="space-y-2.5">
                {myExamApps.length === 0 ? (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 text-center text-xs text-[#64748B]">
                    Submit a semester exam form first to generate your Hall Ticket.
                  </div>
                ) : (
                  myExamApps.map((ex) => {
                    const exCourse = state.courses.find((c) => c.id === ex.courseId);
                    const papers = resolveAdmitCardPapers(ex, exCourse);
                    return (
                      <article key={ex.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono text-xs font-bold text-[#0F294A]">{ex.admitCardNumber ?? ex.id}</div>
                            <div className="text-sm font-semibold text-[#0F172A]">{ex.semester} · {ex.examSession}</div>
                            <div className="text-[11px] text-[#64748B] mt-0.5">
                              {papers.length} papers · Attendance {ex.attendancePercent}%
                            </div>
                          </div>
                          <StatusText status={ex.status} />
                        </div>
                        <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] divide-y divide-[#E2E8F0]">
                          {papers.map((paper, idx) => (
                            <div key={`${paper.code}-${idx}`} className="px-2.5 py-2 flex items-start justify-between gap-2 text-[11px]">
                              <div className="min-w-0">
                                <div className="font-semibold text-[#0F172A] truncate">{paper.title}</div>
                                <div className="text-[10px] text-[#64748B] font-mono">
                                  {paper.code} · {paper.examType}
                                </div>
                              </div>
                              <div className="text-right shrink-0 font-mono tabular-nums">
                                <div className="font-bold text-[#0F294A]">{paper.examDate}</div>
                                <div className="text-[10px] text-[#64748B]">{paper.slot.split('–')[0]?.trim()}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setAdmitModal(ex)}
                          className="w-full min-h-[42px] rounded-lg bg-[#0F294A] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> Open Official Hall Ticket
                        </button>
                      </article>
                    );
                  })
                )}
              </div>
            )}

            {/* TAB 3: PUBLISHED RESULTS */}
            {tab === 'results' && (
              <div className="space-y-2.5">
                {myExamApps.filter((e) => e.publishedScore).length === 0 ? (
                  <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 text-center text-xs text-[#64748B]">
                    No semester results published yet for {student.fullName}.
                  </div>
                ) : (
                  myExamApps
                    .filter((e) => e.publishedScore)
                    .map((ex) => (
                      <article key={ex.id} className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-sm font-semibold text-[#0F294A]">{ex.semester} Result</div>
                            <div className="text-[11px] font-mono text-[#64748B]">{ex.examSession}</div>
                          </div>
                          <div className="text-right font-mono">
                            <div className="text-base font-bold text-[#15803D]">SGPA {ex.publishedScore?.sgpa.toFixed(2)}</div>
                            <div className="text-[10px] text-[#64748B]">Grade {ex.publishedScore?.grade}</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMarksheetModal(ex)}
                          className="w-full min-h-[40px] rounded-lg border border-[#0F294A] text-xs font-semibold text-[#0F294A] cursor-pointer"
                        >
                          View Official Grade Card
                        </button>
                      </article>
                    ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {admitModal && (
        <AdmitCardModal
          examApp={admitModal}
          student={student}
          university={state.universities.find((u) => u.id === admitModal.universityId)}
          college={state.colleges.find((c) => c.id === admitModal.collegeId)}
          course={state.courses.find((c) => c.id === admitModal.courseId)}
          onClose={() => setAdmitModal(null)}
        />
      )}
      {marksheetModal && (
        <MarksheetModal
          examApp={marksheetModal}
          student={student}
          university={state.universities.find((u) => u.id === marksheetModal.universityId)}
          college={state.colleges.find((c) => c.id === marksheetModal.collegeId)}
          course={state.courses.find((c) => c.id === marksheetModal.courseId)}
          onClose={() => setMarksheetModal(null)}
        />
      )}
    </div>
  );
}

/* ============================================================================
 * 5. LIVE DIGILOCKER VAULT WITH OFFICIAL REGISTRATION SLIP (STAGE 11)
 * ========================================================================== */
export function SuperVaultScreen({
  api,
  studentId,
}: {
  api: AppApi;
  studentId?: string;
}) {
  const { state, syncStudentApaarDigiLocker } = usePortal();
  const student = getActiveStudentForSuperApp(state.students, api.personaId, studentId);
  const myRegs = state.registrations.filter((r) => r.studentId === student.id);

  const [previewRecord, setPreviewRecord] = useState<DigiLockerRecord | null>(null);
  const [previewReg, setPreviewReg] = useState<StudentRegistration | null>(null);

  return (
    <div>
      <BackBar title="DigiLocker Vault" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="bg-[#0F294A] text-white rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <ShieldCheck className="w-4 h-4 text-[#FCD34D]" /> APAAR &amp; NAD Linked Vault
            </div>
            <button
              type="button"
              onClick={() => {
                syncStudentApaarDigiLocker(student.id);
                api.notify('DigiLocker credentials refreshed.');
              }}
              className="h-7 px-2.5 rounded bg-white/15 text-[11px] font-semibold cursor-pointer"
            >
              Sync Now
            </button>
          </div>
          <div className="font-mono text-xs text-white/85">
            APAAR: {student.apaarId ?? 'Pending'} · ABC: {student.abcId}
          </div>
          <div className="text-[11px] text-white/70">
            {student.digiLockerDocs?.length ?? 0} verified credentials · {myRegs.length} university registration slip(s)
          </div>
        </div>

        {/* Official University Registration Acknowledgement Slips */}
        {myRegs.length > 0 && (
          <div className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
              University Registration Acknowledgement Slips
            </div>
            {myRegs.map((reg) => {
              const crs = state.courses.find((c) => c.id === reg.courseId);
              return (
                <button
                  key={reg.id}
                  type="button"
                  onClick={() => setPreviewReg(reg)}
                  className="w-full text-left bg-[#F0FDF4] border border-[#86EFAC] rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-[#15803D]">
                      <GraduationCap className="w-3.5 h-3.5" /> Official PRN Slip
                    </div>
                    <div className="text-xs font-bold text-[#0F294A] mt-0.5 truncate">{crs?.name ?? reg.courseId}</div>
                    <div className="font-mono text-[11px] text-[#166534]">{reg.registrationNumber}</div>
                  </div>
                  <span className="h-8 px-2.5 rounded-md bg-white border border-[#86EFAC] text-[11px] font-semibold text-[#15803D] inline-flex items-center shrink-0">
                    Open Slip
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* DigiLocker Records */}
        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
            Verified Digital Credentials ({student.digiLockerDocs?.length ?? 0})
          </div>
          {(student.digiLockerDocs ?? []).map((rec) => (
            <button
              key={rec.id}
              type="button"
              onClick={() => setPreviewRecord(rec)}
              className="w-full text-left bg-white border border-[#E2E8F0] rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#0F294A] truncate">{rec.docType}</div>
                <div className="text-[11px] text-[#64748B] truncate">{rec.issuer}</div>
                <div className="text-[10px] font-mono text-[#94A3B8] mt-0.5">
                  Issued {formatDateDDMMYYYY(rec.issuedOn)}
                  {rec.creditsAwarded ? ` · +${rec.creditsAwarded} ABC Cr` : ''}
                </div>
              </div>
              <FileCheck2 className="w-4 h-4 text-[#15803D] shrink-0" />
            </button>
          ))}
        </div>
      </div>

      {previewRecord && (
        <DigiLockerCertificateModal
          record={previewRecord}
          student={student}
          onClose={() => setPreviewRecord(null)}
        />
      )}
      {previewReg && (
        <RegistrationSlipModal
          registration={previewReg}
          student={student}
          university={state.universities.find((u) => u.id === previewReg.universityId)}
          college={state.colleges.find((c) => c.id === previewReg.collegeId)}
          course={state.courses.find((c) => c.id === previewReg.courseId)}
          onClose={() => setPreviewReg(null)}
        />
      )}
    </div>
  );
}
