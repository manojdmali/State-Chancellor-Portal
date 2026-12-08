import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  UserPlus,
  KeyRound,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Lock,
  RotateCcw,
  Eye,
  EyeOff,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { ROLE_LABELS, t } from '../i18n/translations';
import { RoleId, StudentProfile } from '../types/portal';
import { AuthVectorBackground, SevenStepPortalWheel } from './AuthVisuals';

interface AuthModalProps {
  initialTab?: 'roles' | 'login' | 'register' | 'recovery';
  onClose: () => void;
}

const ORDERED_ROLES: Array<{ role: RoleId; scope: string; username: string; demoEmail: string }> = [
  { role: 'student', scope: 'Ananya Verma (STU-2026-001)', username: 'ananya_01', demoEmail: 'ananya.verma@student.edu.in' },
  { role: 'college_admin', scope: 'GSAC Constituent College (COL-001)', username: 'coladmin_gsac', demoEmail: 'coladmin.gsac@stateedu.gov.in' },
  { role: 'university_admin', scope: 'State Central University (UNI-001)', username: 'uniadmin_scu', demoEmail: 'uniadmin.scu@stateedu.gov.in' },
  { role: 'admission_officer', scope: 'Scrutiny & Merit Desk (UNI-001)', username: 'admission_scu', demoEmail: 'admission.scu@stateedu.gov.in' },
  { role: 'exam_controller', scope: 'Exam & Results Cell (UNI-001)', username: 'coe_scu', demoEmail: 'coe.scu@stateedu.gov.in' },
  { role: 'finance_officer', scope: 'State Fee Reconciliation (State-Wide)', username: 'finance_he', demoEmail: 'finance.he@stateedu.gov.in' },
  { role: 'registrar', scope: 'University Registrar Sign-Off (UNI-001)', username: 'registrar_scu', demoEmail: 'registrar.scu@stateedu.gov.in' },
  { role: 'department_admin', scope: 'Higher Education Dept. (State-Wide)', username: 'director_he', demoEmail: 'director.he@stateedu.gov.in' },
  { role: 'super_admin', scope: 'Chancellor Secretariat (Full Governance)', username: 'superadmin', demoEmail: 'superadmin@stateedu.gov.in' },
  { role: 'helpdesk_operator', scope: 'Central Grievance SLA Desk', username: 'helpdesk_01', demoEmail: 'helpdesk@stateedu.gov.in' },
];

type OtpChannel = 'Mobile' | 'Email' | 'Mobile & Email';
type LoginMethod = 'password' | 'otp';

interface MathCaptcha {
  a: number;
  b: number;
  op: '+' | '-';
  answer: number;
}

function generateCaptcha(): MathCaptcha {
  const isAdd = Math.random() >= 0.3;
  if (isAdd) {
    const a = Math.floor(3 + Math.random() * 12);
    const b = Math.floor(2 + Math.random() * 10);
    return { a, b, op: '+', answer: a + b };
  }
  const a = Math.floor(10 + Math.random() * 10);
  const b = Math.floor(2 + Math.random() * 8);
  return { a, b, op: '-', answer: a - b };
}

const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

export const AuthModal: React.FC<AuthModalProps> = ({ initialTab = 'login', onClose }) => {
  const { language, loginAsRole, loginByEmail, registerStudentAccount, resetAccountPassword } = usePortal();
  const [tab, setTab] = useState<'roles' | 'login' | 'register' | 'recovery'>(initialTab);
  const [wheelStep, setWheelStep] = useState<number>(1);
  const [showSignUpTips, setShowSignUpTips] = useState<boolean>(false);

  // Close on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Shared Math CAPTCHA state (regenerates on refresh or tab switch)
  const [captcha, setCaptcha] = useState<MathCaptcha>(() => generateCaptcha());
  const [captchaInput, setCaptchaInput] = useState<string>('');

  const refreshCaptcha = () => {
    setCaptcha(generateCaptcha());
    setCaptchaInput('');
  };

  const switchTab = (next: 'roles' | 'login' | 'register' | 'recovery') => {
    setTab(next);
    setLoginError('');
    setRegError('');
    setRecError('');
    setRecSuccess('');
    refreshCaptcha();
  };

  // Sign In state
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password');
  const [loginIdentifier, setLoginIdentifier] = useState('ananya_01');
  const [loginPassword, setLoginPassword] = useState('Student@2026');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginOtpChannel, setLoginOtpChannel] = useState<OtpChannel>('Mobile & Email');
  const [loginOtpSent, setLoginOtpSent] = useState(false);
  const [loginOtp, setLoginOtp] = useState('482910');
  const [loginError, setLoginError] = useState('');

  // Recovery / Password Reset state (SRS 4.1)
  const [recIdentifier, setRecIdentifier] = useState('ananya_01');
  const [recChannel, setRecChannel] = useState<OtpChannel>('Mobile & Email');
  const [recOtpSent, setRecOtpSent] = useState(false);
  const [recOtp, setRecOtp] = useState('619402');
  const [recNewPassword, setRecNewPassword] = useState('');
  const [recConfirmPassword, setRecConfirmPassword] = useState('');
  const [showRecPwd, setShowRecPwd] = useState(false);
  const [recError, setRecError] = useState('');
  const [recSuccess, setRecSuccess] = useState('');

  // Sign Up / Student Registration state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [apaarId, setApaarId] = useState('');
  const [mobile, setMobile] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [showExtraProfile, setShowExtraProfile] = useState(false);

  // Additional SRS 4.1 Profile & Academic fields (sensible defaults + editable)
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('2007-06-15');
  const [gender, setGender] = useState<StudentProfile['gender']>('Female');
  const [aadhaarLast4, setAadhaarLast4] = useState('');
  const [district, setDistrict] = useState('Capital District');
  const [category, setCategory] = useState<StudentProfile['category']>('General');
  const [qualifyingExam, setQualifyingExam] = useState('12th Senior Secondary');
  const [stream, setStream] = useState('Science (PCM)');
  const [percentage, setPercentage] = useState('84.5');
  const [board, setBoard] = useState('State Higher Secondary Board');
  const [regOtpChannel, setRegOtpChannel] = useState<OtpChannel>('Mobile & Email');
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtp, setRegOtp] = useState('');
  const [regError, setRegError] = useState('');

  const usernameValid = username.length > 0 && USERNAME_REGEX.test(username);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!loginIdentifier.trim()) {
      setLoginError('Enter your User Name, registered Email ID, or 10-digit Mobile Number.');
      return;
    }

    if (loginMethod === 'password') {
      if (loginPassword.trim().length < 6) {
        setLoginError('Enter your portal password (minimum 6 characters).');
        return;
      }
      if (captchaInput.trim() === '' || Number(captchaInput.trim()) !== captcha.answer) {
        setLoginError(`Incorrect CAPTCHA answer. Please solve ${captcha.a} ${captcha.op} ${captcha.b}.`);
        return;
      }
      const res = loginByEmail(loginIdentifier, 'Password + CAPTCHA');
      if (!res.ok) {
        setLoginError(res.error ?? 'Authentication failed.');
        refreshCaptcha();
        return;
      }
      onClose();
      return;
    }

    // OTP Login Mode
    if (!loginOtpSent) {
      if (captchaInput.trim() === '' || Number(captchaInput.trim()) !== captcha.answer) {
        setLoginError(`Solve the CAPTCHA (${captcha.a} ${captcha.op} ${captcha.b}) before requesting an OTP.`);
        return;
      }
      setLoginOtpSent(true);
      return;
    }
    if (loginOtp.trim().length !== 6) {
      setLoginError('Enter the 6-digit OTP sent to your configured channel (demo code: 482910).');
      return;
    }
    const res = loginByEmail(loginIdentifier, loginOtpChannel);
    if (!res.ok) {
      setLoginError(res.error ?? 'Authentication failed.');
      return;
    }
    onClose();
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!fullName.trim()) {
      setRegError('Full Name (as per certificate) is required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setRegError('Please enter a valid Email ID.');
      return;
    }
    if (!USERNAME_REGEX.test(username.trim())) {
      setRegError('User Name must be 3–24 characters using only lowercase letters [a-z], digits [0-9], and underscore [_].');
      return;
    }
    if (!/^\d{10}$/.test(mobile.trim())) {
      setRegError('Please enter a valid 10-digit Mobile Number.');
      return;
    }
    if (regPassword.length < 8) {
      setRegError('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegError('Password and Confirm Password do not match.');
      return;
    }
    if (aadhaarLast4.trim() && !/^\d{4}$/.test(aadhaarLast4.trim())) {
      setRegError('Aadhaar reference must be exactly 4 digits (e.g., 4821).');
      return;
    }
    if (captchaInput.trim() === '' || Number(captchaInput.trim()) !== captcha.answer) {
      setRegError(`Incorrect CAPTCHA answer. Please solve ${captcha.a} ${captcha.op} ${captcha.b}.`);
      return;
    }

    if (!regOtpSent) {
      setRegOtpSent(true);
      setRegOtp('739104');
      return;
    }
    if (regOtp.trim().length !== 6) {
      setRegError('Enter the 6-digit OTP verification code (demo code: 739104).');
      return;
    }

    registerStudentAccount({
      fullName: fullName.trim(),
      username: username.trim().toLowerCase(),
      apaarId: apaarId.trim() || undefined,
      fatherName: fatherName.trim() || `Shri ${fullName.trim().split(/\s+/).slice(-1)[0]}`,
      dob,
      gender,
      aadhaarLast4: aadhaarLast4.trim() || undefined,
      email: email.trim(),
      mobile: mobile.trim(),
      district: district.trim() || 'Capital District',
      category,
      qualifyingExam,
      stream,
      percentageMarks: Number(percentage) || 78,
      boardOrUniversity: board.trim() || 'State Higher Secondary Board',
      otpChannel: regOtpChannel,
    });
    onClose();
  };

  const handleRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRecError('');
    setRecSuccess('');
    if (!recIdentifier.trim()) {
      setRecError('Enter your User Name, registered Email ID, or 10-digit Mobile Number.');
      return;
    }
    if (!recOtpSent) {
      if (captchaInput.trim() === '' || Number(captchaInput.trim()) !== captcha.answer) {
        setRecError(`Solve the CAPTCHA (${captcha.a} ${captcha.op} ${captcha.b}) to request a recovery OTP.`);
        return;
      }
      setRecOtpSent(true);
      return;
    }
    if (recOtp.trim().length !== 6) {
      setRecError('Enter the 6-digit recovery OTP (demo code: 619402).');
      return;
    }
    if (recNewPassword.length < 8) {
      setRecError('New password must be at least 8 characters long.');
      return;
    }
    if (recNewPassword !== recConfirmPassword) {
      setRecError('New password and Confirm Password do not match.');
      return;
    }
    const res = resetAccountPassword(recIdentifier, recChannel);
    if (!res.ok) {
      setRecError(res.error ?? 'Account recovery failed.');
      return;
    }
    setRecSuccess(
      `Account recovered & password updated for ${res.accountName} (${res.username || res.email}). This security event has been recorded in your audit log.`
    );
    setLoginIdentifier(res.username || res.email || recIdentifier);
    setRecNewPassword('');
    setRecConfirmPassword('');
    refreshCaptcha();
  };

  const renderCaptchaField = () => (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-[#0F172A]">
        Security Verification (Math CAPTCHA) *
      </label>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
        <div
          className="min-h-[42px] px-4 rounded-md bg-[#117A65] text-white font-mono text-base font-bold tracking-wider flex items-center justify-center select-none shadow-xs shrink-0"
          aria-label={`Solve ${captcha.a} ${captcha.op === '+' ? 'plus' : 'minus'} ${captcha.b}`}
        >
          {captcha.a} {captcha.op} {captcha.b} = ?
        </div>
        <button
          type="button"
          onClick={refreshCaptcha}
          className="min-w-[42px] min-h-[42px] rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-[#0F294A] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          title="Refresh CAPTCHA"
          aria-label="Refresh CAPTCHA"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
        <input
          type="text"
          inputMode="numeric"
          value={captchaInput}
          onChange={(e) => setCaptchaInput(e.target.value.replace(/[^\d-]/g, '').slice(0, 4))}
          placeholder="Enter Answer"
          className="flex-1 min-w-[130px] min-h-[42px] rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
          required
        />
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-portal-title"
    >
      {/* Bespoke Full-Bleed Civic Architectural Vector Backdrop */}
      <AuthVectorBackground />

      {/* Main Responsive Shell over Vector Background */}
      <div className="relative z-10 min-h-screen flex flex-col">
        {/* Top Civic Navigation Bar */}
        <header className="sticky top-0 z-20 bg-[#0F294A] text-white border-b border-white/15 shadow-sm">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[38px] px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Portal Home</span>
              </button>
              <div className="min-w-0">
                <h2 id="auth-portal-title" className="text-sm sm:text-base font-bold tracking-tight truncate">
                  {t('portalName', language)} — Login &amp; Registration
                </h2>
                <p className="text-[11px] text-[#CBD5E1] hidden sm:block truncate">
                  Unified Higher Education Admission, Examination &amp; 10-Role Institutional Access
                </p>
              </div>
            </div>

            {/* Right Close Icon Button */}
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
              aria-label="Close login and registration view"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Horizontal Mode Navigation Strip */}
          <div className="bg-white/95 backdrop-blur-xs border-t border-[#E2E8F0]">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => switchTab('register')}
                className={`min-h-[44px] flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'register'
                    ? 'border-[#15803D] text-[#0F294A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Sign Up</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('login')}
                className={`min-h-[44px] flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'login'
                    ? 'border-[#0F294A] text-[#0F294A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('recovery')}
                className={`min-h-[44px] flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'recovery'
                    ? 'border-[#C2571A] text-[#0F294A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Reset / Recover</span>
              </button>
              <button
                type="button"
                onClick={() => switchTab('roles')}
                className={`min-h-[44px] flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'roles'
                    ? 'border-[#C2571A] text-[#0F294A]'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>10-Role Demo Access</span>
              </button>
            </div>
          </div>
        </header>

        {/* Split 2-Column Content Area */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-5 sm:py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: 7-Step Interactive Radial Portal Wheel + Reference Guide */}
            <div className="lg:col-span-5 order-2 lg:order-1">
              <SevenStepPortalWheel
                activeStep={wheelStep}
                onSelectStep={setWheelStep}
              />
            </div>

            {/* RIGHT COLUMN: Split Auth Card (Sign Up / Sign In / Reset / 10-Role Switcher) */}
            <div className="lg:col-span-7 order-1 lg:order-2">
              <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-md overflow-hidden">
                {/* Clean Top Accent Bar matching active mode */}
                <div
                  className={`h-1.5 w-full ${
                    tab === 'register'
                      ? 'bg-[#15803D]'
                      : tab === 'recovery'
                        ? 'bg-[#C2571A]'
                        : 'bg-[#0F294A]'
                  }`}
                />

                <div className="p-5 sm:p-7">
                  {/* ================= SIGN UP TAB ================= */}
                  {tab === 'register' && (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      <div className="text-center pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight">
                          Sign Up
                        </h3>
                        <div className="w-12 h-0.5 bg-[#15803D] mx-auto mt-1.5 rounded-full" />
                        <button
                          type="button"
                          onClick={() => setShowSignUpTips((prev) => !prev)}
                          className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F294A] hover:text-[#C2571A] underline underline-offset-2 cursor-pointer"
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>Click Here For User Sign Up Guidelines</span>
                          {showSignUpTips ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>

                        {showSignUpTips && (
                          <div className="mt-3 text-left rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3 text-xs text-[#334155] space-y-1.5">
                            <p>1. Enter your <strong>Full Name</strong> exactly as printed on your 10th / 12th Certificate.</p>
                            <p>2. Choose a lowercase <strong>User Name</strong> using only <code className="font-mono bg-white px-1 rounded border border-[#E2E8F0]">a-z</code>, <code className="font-mono bg-white px-1 rounded border border-[#E2E8F0]">0-9</code>, and <code className="font-mono bg-white px-1 rounded border border-[#E2E8F0]">_</code> (e.g. <code className="font-mono bg-white px-1 rounded border border-[#E2E8F0]">rohan_26</code>).</p>
                            <p>3. Use an active <strong>Email ID</strong> &amp; <strong>10-Digit Mobile</strong> to receive OTP verification codes and admission alerts.</p>
                          </div>
                        )}
                      </div>

                      {/* Full Name */}
                      <div>
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                          Full Name <span className="text-[#B91C1C]">(As per your certificate) *</span>
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="ENTER YOUR FULL NAME"
                          className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                          required
                        />
                      </div>

                      {/* Email ID & User Name */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Email ID *
                          </label>
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="student@domain.edu.in"
                            className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                            required
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-1 mb-1">
                            <label className="text-xs font-semibold text-[#0F172A]">
                              User Name <span className="text-[#B91C1C]">([a-z],[0-9], _ e.g. kumar_1) *</span>
                            </label>
                          </div>
                          <input
                            type="text"
                            value={username}
                            onChange={(e) =>
                              setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24))
                            }
                            placeholder="you will use this to login"
                            className={`w-full min-h-[42px] rounded-md border px-3 py-2 text-sm font-mono text-[#0F172A] focus:outline-none ${
                              username.length === 0
                                ? 'border-[#CBD5E1] focus:border-[#0F294A]'
                                : usernameValid
                                  ? 'border-[#15803D] bg-[#F0FDF4]/40'
                                  : 'border-[#B91C1C] bg-[#FEF2F2]/40'
                            }`}
                            required
                          />
                          {username.length > 0 && (
                            <p
                              className={`text-[11px] mt-1 font-medium ${
                                usernameValid ? 'text-[#15803D]' : 'text-[#B91C1C]'
                              }`}
                            >
                              {usernameValid
                                ? `Valid login handle: ${username}`
                                : 'Use at least 3 characters: a-z, 0-9, or _'}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Mobile Number & Optional 12-Digit APAAR ID */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Mobile Number (10 Digits for OTP) *
                          </label>
                          <input
                            type="tel"
                            inputMode="numeric"
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                            placeholder="Enter your 10 digit mobile number"
                            className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            12-Digit APAAR ID <span className="text-[#0F766E] font-normal">(Optional — auto-issued if blank)</span>
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={apaarId}
                            onChange={(e) => {
                              const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                              setApaarId(digits.replace(/(\d{4})(?=\d)/g, '$1-'));
                            }}
                            placeholder="XXXX-XXXX-XXXX (ABC & DigiLocker)"
                            className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm font-mono tabular-nums text-[#0F294A] focus:outline-none focus:border-[#0F294A]"
                          />
                        </div>
                      </div>

                      {/* Password & Confirm Password with Eye Toggles */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Password (Min 8 chars) *
                          </label>
                          <div className="relative">
                            <input
                              type={showRegPassword ? 'text' : 'password'}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="New Password"
                              className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] pl-3 pr-10 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((v) => !v)}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-[#475569] hover:text-[#0F294A] cursor-pointer"
                              aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                            >
                              {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Confirm Password *
                          </label>
                          <div className="relative">
                            <input
                              type={showRegConfirm ? 'text' : 'password'}
                              value={regConfirmPassword}
                              onChange={(e) => setRegConfirmPassword(e.target.value)}
                              placeholder="Confirm Password"
                              className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] pl-3 pr-10 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegConfirm((v) => !v)}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-[#475569] hover:text-[#0F294A] cursor-pointer"
                              aria-label={showRegConfirm ? 'Hide confirm password' : 'Show confirm password'}
                            >
                              {showRegConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Optional Academic & Identity Details Collapsible Accordion */}
                      <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setShowExtraProfile((v) => !v)}
                          className="w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[#0F294A] hover:bg-[#EEF4FA] transition-colors cursor-pointer"
                        >
                          <span>Academic &amp; Category Details (Optional now — editable in Profile)</span>
                          {showExtraProfile ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                        {showExtraProfile && (
                          <div className="p-3.5 pt-2 border-t border-[#E2E8F0] grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Father / Guardian Name</label>
                              <input
                                type="text"
                                value={fatherName}
                                onChange={(e) => setFatherName(e.target.value)}
                                placeholder="e.g. Suresh Sharma"
                                className="w-full min-h-[38px] rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Date of Birth</label>
                              <input
                                type="date"
                                value={dob}
                                onChange={(e) => setDob(e.target.value)}
                                className="w-full min-h-[38px] rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Gender &amp; Aadhaar Last 4</label>
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={gender}
                                  onChange={(e) => setGender(e.target.value as StudentProfile['gender'])}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] bg-white px-2 text-xs"
                                >
                                  <option value="Female">Female</option>
                                  <option value="Male">Male</option>
                                  <option value="Other">Other</option>
                                </select>
                                <input
                                  type="text"
                                  value={aadhaarLast4}
                                  onChange={(e) => setAadhaarLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                  placeholder="Last 4 digits"
                                  maxLength={4}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] px-2 text-xs font-mono"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">District &amp; Category</label>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={district}
                                  onChange={(e) => setDistrict(e.target.value)}
                                  placeholder="District"
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] px-2 text-xs"
                                />
                                <select
                                  value={category}
                                  onChange={(e) => setCategory(e.target.value as StudentProfile['category'])}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] bg-white px-2 text-xs"
                                >
                                  <option value="General">General</option>
                                  <option value="OBC">OBC</option>
                                  <option value="SC">SC</option>
                                  <option value="ST">ST</option>
                                  <option value="EWS">EWS</option>
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Qualifying Exam &amp; Stream</label>
                              <div className="grid grid-cols-2 gap-2">
                                <select
                                  value={qualifyingExam}
                                  onChange={(e) => setQualifyingExam(e.target.value)}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] bg-white px-2 text-xs"
                                >
                                  <option value="12th Senior Secondary">12th (UG)</option>
                                  <option value="B.Sc. / B.A. / B.Com. Graduation">Graduation (PG)</option>
                                  <option value="3-Year AICTE Diploma">Diploma</option>
                                </select>
                                <select
                                  value={stream}
                                  onChange={(e) => setStream(e.target.value)}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] bg-white px-2 text-xs"
                                >
                                  <option value="Science (PCM)">Science (PCM)</option>
                                  <option value="Science (PCMB)">Science (PCMB)</option>
                                  <option value="Commerce">Commerce</option>
                                  <option value="Arts">Arts</option>
                                  <option value="B.Sc. Physics">B.Sc. Physics</option>
                                </select>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Marks (%) &amp; Board</label>
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="number"
                                  step="0.1"
                                  min="33"
                                  max="100"
                                  value={percentage}
                                  onChange={(e) => setPercentage(e.target.value)}
                                  className="min-h-[38px] rounded-md border border-[#CBD5E1] px-2 text-xs font-mono tabular-nums"
                                />
                                <input
                                  type="text"
                                  value={board}
                                  onChange={(e) => setBoard(e.target.value)}
                                  placeholder="Board / University"
                                  className="col-span-2 min-h-[38px] rounded-md border border-[#CBD5E1] px-2 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* OTP Channel Selector */}
                      <div>
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                          OTP Verification Channel
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['Mobile', 'Email', 'Mobile & Email'] as OtpChannel[]).map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setRegOtpChannel(ch)}
                              className={`min-h-[38px] px-2 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                regOtpChannel === ch
                                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                  : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Math CAPTCHA */}
                      {renderCaptchaField()}

                      {/* OTP Input Box after initial click */}
                      {regOtpSent && (
                        <div className="p-3.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>
                              6-digit OTP dispatched via {regOtpChannel} ({mobile || email}). Demo OTP prefilled: 739104
                            </span>
                          </div>
                          <input
                            type="text"
                            value={regOtp}
                            onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            maxLength={6}
                            placeholder="Enter 6-digit OTP"
                            className="w-full min-h-[42px] rounded-md border border-[#86EFAC] bg-white px-3 py-2 text-sm font-mono tracking-widest text-[#0F172A]"
                          />
                        </div>
                      )}

                      {regError && (
                        <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{regError}</span>
                        </div>
                      )}

                      {/* Primary Emerald Sign Up CTA */}
                      <button
                        type="submit"
                        className="w-full min-h-[46px] py-2.5 px-4 rounded-md bg-[#15803D] text-white text-sm font-bold hover:bg-[#166534] transition-colors cursor-pointer shadow-xs"
                      >
                        {regOtpSent ? 'Verify OTP & Complete Sign Up' : 'Sign Up & Send Verification OTP'}
                      </button>

                      {/* Already Registered Link */}
                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => switchTab('login')}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#0F294A] hover:text-[#C2571A] underline underline-offset-2 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Already Registered? Please Login Here...</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ================= SIGN IN TAB ================= */}
                  {tab === 'login' && (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div className="text-center pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight">
                          Portal Sign In
                        </h3>
                        <div className="w-12 h-0.5 bg-[#0F294A] mx-auto mt-1.5 rounded-full" />
                        <p className="text-xs text-[#475569] mt-2">
                          Sign in with your User Name, registered Email ID, or 10-digit Mobile Number
                        </p>
                      </div>

                      {/* Login Method Toggle: Password + Captcha vs OTP Verification */}
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0]">
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMethod('password');
                            setLoginError('');
                          }}
                          className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            loginMethod === 'password'
                              ? 'bg-[#0F294A] text-white shadow-xs'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          Password + CAPTCHA
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLoginMethod('otp');
                            setLoginError('');
                          }}
                          className={`min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                            loginMethod === 'otp'
                              ? 'bg-[#0F294A] text-white shadow-xs'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          OTP Verification Login
                        </button>
                      </div>

                      {/* Quick Demo Fill Strip */}
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-[#64748B] font-medium">Quick fill demo handle:</span>
                        {[
                          { label: 'Student (ananya_01)', value: 'ananya_01' },
                          { label: 'College Admin', value: 'coladmin_gsac' },
                          { label: 'Super Admin', value: 'superadmin' },
                        ].map((demo) => (
                          <button
                            key={demo.value}
                            type="button"
                            onClick={() => {
                              setLoginIdentifier(demo.value);
                              setLoginError('');
                            }}
                            className="px-2 py-0.5 rounded border border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#0F294A] text-[#0F294A] font-medium cursor-pointer"
                          >
                            {demo.label}
                          </button>
                        ))}
                      </div>

                      {/* Identifier Field */}
                      <div>
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                          User Name, Email ID, or 10-Digit Mobile *
                        </label>
                        <input
                          type="text"
                          value={loginIdentifier}
                          onChange={(e) => setLoginIdentifier(e.target.value)}
                          placeholder="e.g. ananya_01, ananya.verma@student.edu.in, or 9835100214"
                          className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                          required
                        />
                      </div>

                      {loginMethod === 'password' ? (
                        <div>
                          <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                            Password *
                          </label>
                          <div className="relative">
                            <input
                              type={showLoginPassword ? 'text' : 'password'}
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="Enter your password"
                              className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] pl-3 pr-10 py-2 text-sm text-[#0F172A] focus:outline-none focus:border-[#0F294A]"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowLoginPassword((v) => !v)}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] inline-flex items-center justify-center text-[#475569] hover:text-[#0F294A] cursor-pointer"
                              aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            >
                              {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div>
                            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                              OTP Delivery Channel
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              {(['Mobile', 'Email', 'Mobile & Email'] as OtpChannel[]).map((ch) => (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() => setLoginOtpChannel(ch)}
                                  className={`min-h-[38px] px-2 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                    loginOtpChannel === ch
                                      ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                      : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                                  }`}
                                >
                                  {ch}
                                </button>
                              ))}
                            </div>
                          </div>

                          {loginOtpSent && (
                            <div className="p-3.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0] space-y-2">
                              <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                                <Smartphone className="w-4 h-4 shrink-0" />
                                <span>6-digit OTP dispatched via {loginOtpChannel} (Demo: 482910)</span>
                              </div>
                              <input
                                type="text"
                                value={loginOtp}
                                onChange={(e) => setLoginOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                maxLength={6}
                                className="w-full min-h-[42px] rounded-md border border-[#86EFAC] bg-white px-3 py-2 text-sm font-mono tracking-widest text-[#0F172A]"
                              />
                            </div>
                          )}
                        </>
                      )}

                      {/* Math CAPTCHA */}
                      {renderCaptchaField()}

                      {loginError && (
                        <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{loginError}</span>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full min-h-[46px] py-2.5 px-4 rounded-md bg-[#0F294A] text-white text-sm font-bold hover:bg-[#163A66] transition-colors cursor-pointer shadow-xs"
                      >
                        {loginMethod === 'password'
                          ? 'Sign In to Portal'
                          : loginOtpSent
                            ? 'Verify OTP & Sign In'
                            : `Send ${loginOtpChannel} Login OTP`}
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setRecIdentifier(loginIdentifier);
                            switchTab('recovery');
                          }}
                          className="font-semibold text-[#C2571A] hover:underline cursor-pointer"
                        >
                          Forgot Password / Account Recovery?
                        </button>
                        <button
                          type="button"
                          onClick={() => switchTab('register')}
                          className="font-bold text-[#15803D] hover:underline cursor-pointer"
                        >
                          New Student? Create Account (Sign Up) →
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ================= PASSWORD RESET / RECOVERY TAB ================= */}
                  {tab === 'recovery' && (
                    <form onSubmit={handleRecoverySubmit} className="space-y-4">
                      <div className="text-center pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight">
                          Password Reset &amp; Account Recovery
                        </h3>
                        <div className="w-12 h-0.5 bg-[#C2571A] mx-auto mt-1.5 rounded-full" />
                      </div>

                      <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-[#334155] flex items-start gap-2.5">
                        <Lock className="w-4 h-4 text-[#0F294A] shrink-0 mt-0.5" />
                        <span>
                          Verify your identity via Mobile or Email OTP to reset your password and recover access to your account. All recovery events are logged in the security audit trail.
                        </span>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1">
                          User Name, Registered Email, or 10-Digit Mobile *
                        </label>
                        <input
                          type="text"
                          value={recIdentifier}
                          onChange={(e) => setRecIdentifier(e.target.value)}
                          placeholder="e.g. ananya_01 or ananya.verma@student.edu.in"
                          className="w-full min-h-[42px] rounded-md border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A]"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                          Recovery OTP Delivery Channel
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['Mobile', 'Email', 'Mobile & Email'] as OtpChannel[]).map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setRecChannel(ch)}
                              className={`min-h-[38px] px-2 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                                recChannel === ch
                                  ? 'bg-[#0F294A] text-white border-[#0F294A]'
                                  : 'bg-white text-[#475569] border-[#CBD5E1] hover:bg-[#F8FAFC]'
                              }`}
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      </div>

                      {!recOtpSent && renderCaptchaField()}

                      {recOtpSent && (
                        <div className="space-y-3 p-3.5 rounded-md bg-[#F0FDF4] border border-[#BBF7D0]">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                            <Smartphone className="w-4 h-4 shrink-0" />
                            <span>Recovery OTP sent via {recChannel} (Demo: 619402)</span>
                          </div>
                          <input
                            type="text"
                            value={recOtp}
                            onChange={(e) => setRecOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            maxLength={6}
                            placeholder="6-digit OTP"
                            className="w-full min-h-[42px] rounded-md border border-[#86EFAC] bg-white px-3 py-2 text-sm font-mono tracking-widest"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">New Password *</label>
                              <div className="relative">
                                <input
                                  type={showRecPwd ? 'text' : 'password'}
                                  value={recNewPassword}
                                  onChange={(e) => setRecNewPassword(e.target.value)}
                                  placeholder="Min 8 characters"
                                  className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white pl-3 pr-9 py-1.5 text-xs"
                                  required
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowRecPwd((v) => !v)}
                                  className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[30px] min-h-[30px] inline-flex items-center justify-center text-[#475569] cursor-pointer"
                                  aria-label={showRecPwd ? 'Hide password' : 'Show password'}
                                >
                                  {showRecPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-semibold text-[#0F172A] mb-1">Confirm Password *</label>
                              <input
                                type={showRecPwd ? 'text' : 'password'}
                                value={recConfirmPassword}
                                onChange={(e) => setRecConfirmPassword(e.target.value)}
                                placeholder="Re-enter password"
                                className="w-full min-h-[40px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs"
                                required
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {recError && (
                        <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{recError}</span>
                        </div>
                      )}

                      {recSuccess && (
                        <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#166534] space-y-2">
                          <div className="flex items-start gap-2 font-medium">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#15803D]" />
                            <span>{recSuccess}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => switchTab('login')}
                            className="text-xs font-bold text-[#0F294A] underline cursor-pointer"
                          >
                            Proceed to Sign In →
                          </button>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="w-full min-h-[46px] py-2.5 px-4 rounded-md bg-[#C2571A] text-white text-sm font-bold hover:bg-[#9E4312] transition-colors cursor-pointer"
                      >
                        {recOtpSent ? 'Verify OTP & Reset Password' : `Send Recovery OTP via ${recChannel}`}
                      </button>

                      <div className="text-center pt-1">
                        <button
                          type="button"
                          onClick={() => switchTab('login')}
                          className="text-xs font-semibold text-[#0F294A] hover:underline cursor-pointer"
                        >
                          ← Back to Portal Sign In
                        </button>
                      </div>
                    </form>
                  )}

                  {/* ================= 10-ROLE DEMO ACCESS TAB ================= */}
                  {tab === 'roles' && (
                    <div className="space-y-4">
                      <div className="text-center pb-3 border-b border-[#E2E8F0]">
                        <h3 className="text-xl sm:text-2xl font-bold text-[#0F294A] tracking-tight">
                          10-Role Institutional Workspace Switcher
                        </h3>
                        <div className="w-12 h-0.5 bg-[#C2571A] mx-auto mt-1.5 rounded-full" />
                        <p className="text-xs text-[#475569] mt-2">
                          Enter any multi-tenant stakeholder workbench directly, or copy its username to test Sign In
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {ORDERED_ROLES.map((item) => (
                          <button
                            key={item.role}
                            type="button"
                            onClick={() => {
                              loginAsRole(item.role);
                              onClose();
                            }}
                            className="min-h-[76px] text-left p-3.5 rounded-lg border border-[#E2E8F0] hover:border-[#0F294A] hover:bg-[#F8FAFC] transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-[#0F294A] group-hover:text-[#C2571A]">
                                {ROLE_LABELS[item.role][language]}
                              </span>
                              <span className="text-[11px] font-mono font-semibold text-[#64748B] shrink-0">Enter →</span>
                            </div>
                            <div className="text-xs text-[#475569] mt-1">{item.scope}</div>
                            <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-mono text-[#64748B]">
                              <span className="font-semibold text-[#0F294A]">@{item.username}</span>
                              <span className="truncate">{item.demoEmail}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Action Footer with Dedicated Close Button */}
                <div className="px-5 sm:px-7 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] text-[#64748B]">
                    Press <kbd className="font-mono px-1.5 py-0.5 bg-white border border-[#CBD5E1] rounded text-[10px]">Esc</kbd> or click Close to return to the public portal.
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
