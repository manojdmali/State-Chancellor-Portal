import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, CheckCircle2, Info } from 'lucide-react';

export interface PortalStepInfo {
  step: number;
  title: string;
  shortLine1: string;
  shortLine2?: string;
  color: string;
  lightBg: string;
  summary: string;
  checklist: string[];
}

export const SEVEN_ADMISSION_STEPS: PortalStepInfo[] = [
  {
    step: 1,
    title: 'Sign Up & Login',
    shortLine1: 'Sign Up',
    shortLine2: '& Login',
    color: '#C2571A',
    lightBg: '#FFF7ED',
    summary: 'Register once using your certificate name, unique lowercase username, email, and 10-digit mobile number with OTP verification.',
    checklist: ['Full Name matching 10th/12th Marksheet', 'Unique User Name using [a-z], [0-9] & _', 'Active Mobile & Email for OTP verification'],
  },
  {
    step: 2,
    title: 'Instructions',
    shortLine1: 'Portal',
    shortLine2: 'Instructions',
    color: '#D97706',
    lightBg: '#FFFBEB',
    summary: 'Review academic session cutoffs, reservation guidelines, and document scan specifications before filling the application.',
    checklist: ['Passport photo & signature scan (under 200 KB)', 'Check university-specific eligibility rules', 'Confirm session deadline & correction dates'],
  },
  {
    step: 3,
    title: 'Personal Section',
    shortLine1: 'Personal',
    shortLine2: 'Section',
    color: '#B45309',
    lightBg: '#FEFCE8',
    summary: 'Enter guardian details, date of birth, gender, reservation category, Aadhaar last-4 reference, and Academic Bank of Credits (ABC) ID.',
    checklist: ['Father / Mother / Guardian full name', 'Reservation category & domicile certificate', 'ABC ID & identity verification details'],
  },
  {
    step: 4,
    title: 'Address Section',
    shortLine1: 'Address',
    shortLine2: 'Section',
    color: '#4D7C0F',
    lightBg: '#F7FEE7',
    summary: 'Provide permanent and correspondence residential address along with district and PIN code for official communications.',
    checklist: ['Permanent & present residential address', 'District, State & 6-digit PIN code', 'Verified mobile for SMS alerts'],
  },
  {
    step: 5,
    title: 'Academic Section',
    shortLine1: 'Academic',
    shortLine2: 'Section',
    color: '#15803D',
    lightBg: '#F0FDF4',
    summary: 'Record qualifying examination board, passing year, stream, subject-wise marks, and upload clear PDF/image marksheets.',
    checklist: ['Qualifying exam, board & passing year', 'Stream & subject-wise percentage marks', 'Live rule-engine eligibility check'],
  },
  {
    step: 6,
    title: 'Colleges & Courses',
    shortLine1: 'Colleges &',
    shortLine2: 'Courses',
    color: '#0F766E',
    lightBg: '#F0FDFA',
    summary: 'Select up to 3 University, Constituent/Affiliated College, and Honours/PG programme preferences in priority order.',
    checklist: ['Compare constituent & affiliated colleges', 'Verify seat intake & subject combinations', 'Lock preference priority before fee payment'],
  },
  {
    step: 7,
    title: 'Fee Payment',
    shortLine1: 'Fee',
    shortLine2: 'Payment',
    color: '#0F294A',
    lightBg: '#EEF4FA',
    summary: 'Complete online application fee payment via UPI, NetBanking, Debit Card, or Challan and download your official acknowledgement receipt.',
    checklist: ['Instant UTR / Gateway receipt generation', 'Track scrutiny & merit list publication', 'Confirm admission seat within deadline'],
  },
];

/**
 * Full-bleed civic-academic architectural SVG vector backdrop rendered behind
 * the split Login & Registration experience. Crisp at every viewport width with
 * zero external image dependencies and subtle low-contrast line work so white
 * foreground cards maintain effortless WCAG AA legibility.
 */
export const AuthVectorBackground: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden select-none" aria-hidden="true">
      <svg
        viewBox="0 0 1600 1000"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="civicBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6EFF8" />
            <stop offset="48%" stopColor="#F2F6FB" />
            <stop offset="100%" stopColor="#E9F0F7" />
          </linearGradient>

          <linearGradient id="horizonWave" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0F294A" stopOpacity="0.10" />
            <stop offset="50%" stopColor="#0F766E" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#C2571A" stopOpacity="0.09" />
          </linearGradient>

          <linearGradient id="campusSilGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0F294A" stopOpacity="0.11" />
            <stop offset="100%" stopColor="#0F294A" stopOpacity="0.02" />
          </linearGradient>

          <pattern id="blueprintGrid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 48 0 L 0 0 0 48"
              fill="none"
              stroke="#0F294A"
              strokeWidth="0.6"
              strokeOpacity="0.055"
            />
          </pattern>
        </defs>

        {/* Base sky canvas */}
        <rect width="1600" height="1000" fill="url(#civicBgGrad)" />
        <rect width="1600" height="1000" fill="url(#blueprintGrid)" />

        {/* Subtle geometric orbital compass arcs (top-left & bottom-right) */}
        <g stroke="#0F294A" fill="none" strokeOpacity="0.08">
          <circle cx="140" cy="130" r="240" strokeWidth="1.2" />
          <circle cx="140" cy="130" r="185" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="140" cy="130" r="120" strokeWidth="1" />
          <line x1="140" y1="0" x2="140" y2="390" strokeWidth="0.8" />
          <line x1="0" y1="130" x2="400" y2="130" strokeWidth="0.8" />
        </g>

        <g stroke="#0F766E" fill="none" strokeOpacity="0.09">
          <circle cx="1480" cy="160" r="260" strokeWidth="1.2" />
          <circle cx="1480" cy="160" r="195" strokeWidth="1" strokeDasharray="8 6" />
          <circle cx="1480" cy="160" r="125" strokeWidth="1" />
        </g>

        {/* Soft architectural wave ribbon across lower third */}
        <path
          d="M 0 760 C 280 690, 520 830, 820 770 C 1100 715, 1340 680, 1600 745 L 1600 1000 L 0 1000 Z"
          fill="url(#horizonWave)"
        />
        <path
          d="M 0 825 C 340 770, 620 885, 960 820 C 1220 770, 1420 795, 1600 840 L 1600 1000 L 0 1000 Z"
          fill="#0F294A"
          fillOpacity="0.055"
        />

        {/* Left Vector University Heritage Dome & Colonnade Silhouette */}
        <g transform="translate(24, 590)" fill="url(#campusSilGrad)" stroke="#0F294A" strokeOpacity="0.16" strokeWidth="1.2">
          {/* Central academic dome */}
          <line x1="170" y1="54" x2="170" y2="76" strokeWidth="2" />
          <circle cx="170" cy="50" r="4" fill="#C2571A" fillOpacity="0.35" stroke="none" />
          <path d="M 110 140 C 110 88, 138 74, 170 74 C 202 74, 230 88, 230 140 Z" />
          <rect x="102" y="140" width="136" height="16" rx="2" />
          {/* Pediment & classical columns */}
          <polygon points="62,156 170,126 278,156" />
          <rect x="52" y="156" width="236" height="14" />
          <rect x="70" y="170" width="16" height="106" />
          <rect x="106" y="170" width="16" height="106" />
          <rect x="142" y="170" width="16" height="106" />
          <rect x="182" y="170" width="16" height="106" />
          <rect x="218" y="170" width="16" height="106" />
          <rect x="254" y="170" width="16" height="106" />
          {/* Arched wing portals */}
          <rect x="14" y="186" width="38" height="90" />
          <rect x="288" y="186" width="42" height="90" />
          <path d="M 24 276 L 24 222 A 9 9 0 0 1 42 222 L 42 276 Z" fill="#F2F6FB" fillOpacity="0.7" />
          <path d="M 300 276 L 300 222 A 9 9 0 0 1 318 222 L 318 276 Z" fill="#F2F6FB" fillOpacity="0.7" />
          {/* Plinth steps */}
          <rect x="0" y="276" width="346" height="10" />
          <rect x="-12" y="286" width="370" height="12" />
        </g>

        {/* Right Vector Academic Library Archway & Open Book Geometry */}
        <g transform="translate(1225, 610)" fill="url(#campusSilGrad)" stroke="#0F294A" strokeOpacity="0.16" strokeWidth="1.2">
          {/* Clock tower */}
          <rect x="215" y="42" width="52" height="224" />
          <polygon points="208,42 241,8 274,42" />
          <circle cx="241" cy="78" r="14" fill="#F2F6FB" fillOpacity="0.8" />
          <line x1="241" y1="78" x2="241" y2="70" strokeWidth="1.5" />
          <line x1="241" y1="78" x2="248" y2="80" strokeWidth="1.5" />
          {/* Three arched academic hall bays */}
          <rect x="20" y="148" width="195" height="118" />
          <rect x="12" y="138" width="210" height="10" />
          <path d="M 42 266 L 42 198 A 18 18 0 0 1 78 198 L 78 266 Z" fill="#F2F6FB" fillOpacity="0.7" />
          <path d="M 100 266 L 100 198 A 18 18 0 0 1 136 198 L 136 266 Z" fill="#F2F6FB" fillOpacity="0.7" />
          <path d="M 158 266 L 158 198 A 18 18 0 0 1 194 198 L 194 266 Z" fill="#F2F6FB" fillOpacity="0.7" />
          <rect x="267" y="168" width="76" height="98" />
          <rect x="4" y="266" width="350" height="12" />
        </g>

        {/* Subtle Vector Open-Book & Graduation Cap line motifs in upper flanks */}
        <g transform="translate(88, 250)" fill="none" stroke="#0F294A" strokeOpacity="0.13" strokeWidth="1.5">
          <path d="M 0 18 Q 22 4 44 18 L 44 52 Q 22 38 0 52 Z" />
          <path d="M 44 18 Q 66 4 88 18 L 88 52 Q 66 38 44 52 Z" />
          <line x1="12" y1="28" x2="34" y2="28" strokeWidth="1" />
          <line x1="12" y1="36" x2="34" y2="36" strokeWidth="1" />
          <line x1="54" y1="28" x2="76" y2="28" strokeWidth="1" />
          <line x1="54" y1="36" x2="76" y2="36" strokeWidth="1" />
        </g>

        <g transform="translate(1415, 290)" fill="none" stroke="#0F294A" strokeOpacity="0.14" strokeWidth="1.6">
          <polygon points="48,10 96,30 48,50 0,30" fill="#0F294A" fillOpacity="0.04" />
          <path d="M 20 39 L 20 60 C 20 68, 76 68, 76 60 L 76 39" />
          <line x1="90" y1="33" x2="90" y2="58" />
          <circle cx="90" cy="61" r="3" fill="#C2571A" fillOpacity="0.35" stroke="none" />
        </g>

        {/* Accent geometric node markers */}
        <g>
          <circle cx="320" cy="180" r="4" fill="#C2571A" fillOpacity="0.22" />
          <circle cx="1290" cy="135" r="5" fill="#15803D" fillOpacity="0.2" />
          <circle cx="1495" cy="480" r="4" fill="#0F294A" fillOpacity="0.18" />
          <circle cx="95" cy="480" r="4.5" fill="#0F766E" fillOpacity="0.2" />
        </g>
      </svg>
    </div>
  );
};

interface SevenStepPortalWheelProps {
  activeStep?: number;
  onSelectStep?: (step: number) => void;
}

/**
 * Interactive 7-Step Radial Portal Admission Wheel inspired by the user's
 * reference diagram, engineered so every step badge (1–7) and label stays
 * upright, sharp, high-contrast, and clickable with a Sign-Up Guidelines drawer.
 */
export const SevenStepPortalWheel: React.FC<SevenStepPortalWheelProps> = ({
  activeStep: controlledStep,
  onSelectStep,
}) => {
  const [internalStep, setInternalStep] = useState<number>(1);
  const [showGuidelines, setShowGuidelines] = useState<boolean>(false);

  const selectedStep = controlledStep ?? internalStep;
  const handleStepClick = (step: number) => {
    setInternalStep(step);
    onSelectStep?.(step);
  };

  const activeInfo =
    SEVEN_ADMISSION_STEPS.find((s) => s.step === selectedStep) ?? SEVEN_ADMISSION_STEPS[0];

  // Center & geometry of 500x500 SVG canvas
  const cx = 250;
  const cy = 248;
  const outerNodeR = 166;
  const labelRingR = 104;

  // Start step 1 at top-left (~-141.4 deg) so Step 2 sits cleanly at top-center (-90 deg),
  // matching the exact clockwise flow of the reference diagram (1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7).
  const stepAnglesDeg = [-141.43, -90, -38.57, 12.86, 64.29, 115.71, 167.14];

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Main Radial Diagram Card */}
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-sm p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C2571A]">
              Admission Lifecycle Map
            </p>
            <h3 className="text-sm sm:text-base font-bold text-[#0F294A]">
              7-Step State Chancellor Portal Journey
            </h3>
          </div>
          <span className="text-[11px] font-mono font-semibold text-[#475569] bg-[#F1F5F9] border border-[#CBD5E1] px-2 py-0.5 rounded">
            Step {activeInfo.step}/7
          </span>
        </div>

        {/* Crisp Inline SVG 7-Step Radial Wheel (All numbers & labels upright!) */}
        <div className="w-full max-w-[430px] mx-auto my-2">
          <svg
            viewBox="0 0 500 496"
            className="w-full h-auto"
            role="img"
            aria-label="7-step State Chancellor Portal registration and admission workflow"
          >
            <defs>
              <filter id="nodeShadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F294A" floodOpacity="0.12" />
              </filter>
            </defs>

            {/* Subtle background guide rings */}
            <circle cx={cx} cy={cy} r={outerNodeR} fill="none" stroke="#E2E8F0" strokeWidth="1.5" strokeDasharray="5 5" />
            <circle cx={cx} cy={cy} r={labelRingR} fill="none" stroke="#CBD5E1" strokeWidth="1" />

            {/* Spoke connectors & petal lobes */}
            {SEVEN_ADMISSION_STEPS.map((item, idx) => {
              const rad = (stepAnglesDeg[idx] * Math.PI) / 180;
              const nx = cx + Math.cos(rad) * outerNodeR;
              const ny = cy + Math.sin(rad) * outerNodeR;
              const lx = cx + Math.cos(rad) * labelRingR;
              const ly = cy + Math.sin(rad) * labelRingR;
              const isSelected = item.step === selectedStep;

              return (
                <g
                  key={item.step}
                  onClick={() => handleStepClick(item.step)}
                  className="cursor-pointer transition-opacity"
                  role="button"
                  tabIndex={0}
                  aria-label={`Step ${item.step}: ${item.title}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleStepClick(item.step);
                    }
                  }}
                >
                  {/* Colored radial arm */}
                  <line
                    x1={cx}
                    y1={cy}
                    x2={nx}
                    y2={ny}
                    stroke={item.color}
                    strokeWidth={isSelected ? 22 : 17}
                    strokeLinecap="round"
                    strokeOpacity={isSelected ? 0.95 : 0.78}
                  />

                  {/* Outer ring badge */}
                  <circle
                    cx={nx}
                    cy={ny}
                    r={isSelected ? 42 : 38}
                    fill="#FFFFFF"
                    stroke={item.color}
                    strokeWidth={isSelected ? 6 : 5}
                    filter="url(#nodeShadow)"
                  />

                  {/* Active highlight halo */}
                  {isSelected && (
                    <circle
                      cx={nx}
                      cy={ny}
                      r={48}
                      fill="none"
                      stroke={item.color}
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* Inner colored number medallion (always upright!) */}
                  <circle cx={nx} cy={ny} r={22} fill={item.color} />
                  <text
                    x={nx}
                    y={ny + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#FFFFFF"
                    fontSize="20"
                    fontWeight="700"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {item.step}
                  </text>

                  {/* Upright readable step label badge along inner ring */}
                  <rect
                    x={lx - 42}
                    y={ly - 16}
                    width="84"
                    height="32"
                    rx="6"
                    fill={isSelected ? item.color : '#FFFFFF'}
                    stroke={item.color}
                    strokeWidth={isSelected ? 2 : 1.5}
                  />
                  <text
                    x={lx}
                    y={item.shortLine2 ? ly - 4 : ly + 1}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#FFFFFF' : '#0F172A'}
                    fontSize="10.5"
                    fontWeight="700"
                  >
                    {item.shortLine1}
                  </text>
                  {item.shortLine2 && (
                    <text
                      x={lx}
                      y={ly + 8}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={isSelected ? '#FFFFFF' : '#334155'}
                      fontSize="10"
                      fontWeight="600"
                    >
                      {item.shortLine2}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Center State Chancellor Portal Crest Medallion */}
            <circle cx={cx} cy={cy} r="66" fill="#FFFFFF" stroke="#0F294A" strokeWidth="3" filter="url(#nodeShadow)" />
            <circle cx={cx} cy={cy} r="59" fill="none" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />

            {/* Custom Civic Academic Crest Icon inside center medallion */}
            <g transform={`translate(${cx - 20}, ${cy - 44})`}>
              <path
                d="M20 2 L36 8 L36 20 C36 30 28 36 20 40 C12 36 4 30 4 20 L4 8 Z"
                fill="#EEF4FA"
                stroke="#0F294A"
                strokeWidth="1.8"
              />
              <path
                d="M11 17 Q15.5 14 20 17 Q24.5 14 29 17 L29 27 Q24.5 24 20 27 Q15.5 24 11 27 Z"
                fill="#FFFFFF"
                stroke="#C2571A"
                strokeWidth="1.5"
              />
              <line x1="20" y1="17" x2="20" y2="27" stroke="#C2571A" strokeWidth="1.2" />
            </g>

            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              fill="#0F294A"
              fontSize="12.5"
              fontWeight="800"
            >
              Chancellor
            </text>
            <text
              x={cx}
              y={cy + 29}
              textAnchor="middle"
              fill="#0F294A"
              fontSize="12.5"
              fontWeight="800"
            >
              Portal
            </text>
            <text
              x={cx}
              y={cy + 43}
              textAnchor="middle"
              fill="#64748B"
              fontSize="8.5"
              fontWeight="600"
              letterSpacing="0.8"
            >
              HIGHER EDUCATION
            </text>
          </svg>
        </div>

        {/* Active Step Detail Callout */}
        <div
          className="rounded-lg border p-3.5 transition-colors"
          style={{ backgroundColor: activeInfo.lightBg, borderColor: `${activeInfo.color}40` }}
        >
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-bold" style={{ color: activeInfo.color }}>
              Step {activeInfo.step}: {activeInfo.title}
            </span>
            <span className="text-[11px] font-medium text-[#64748B]">Click any step above</span>
          </div>
          <p className="text-xs text-[#334155] leading-relaxed">{activeInfo.summary}</p>
          <ul className="mt-2 space-y-1">
            {activeInfo.checklist.map((pt) => (
              <li key={pt} className="flex items-center gap-1.5 text-[11px] text-[#0F172A]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: activeInfo.color }} />
                <span>{pt}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* High-Contrast Sign Up & Login Reference Guide Card (Fixes faint text & typo) */}
      <div className="bg-white rounded-xl border border-[#CBD5E1] shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuidelines((prev) => !prev)}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 bg-[#F8FAFC] hover:bg-[#EEF4FA] transition-colors cursor-pointer text-left"
          aria-expanded={showGuidelines}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-md bg-[#0F294A] text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-[#0F294A]">
                User Sign Up &amp; Login Reference Guide
              </div>
              <div className="text-[11px] text-[#475569]">
                Click to view required identity fields, username rules &amp; OTP help
              </div>
            </div>
          </div>
          {showGuidelines ? (
            <ChevronUp className="w-4 h-4 text-[#0F294A] shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#0F294A] shrink-0" />
          )}
        </button>

        {showGuidelines && (
          <div className="p-4 border-t border-[#E2E8F0] space-y-2.5 text-xs text-[#334155]">
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-[#C2571A] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#0F172A]">Certificate Name:</strong> Enter your full name exactly as printed on your Class 10 / Class 12 marksheet to avoid verification delays.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-[#0F294A] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#0F172A]">User Name Format:</strong> Use only lowercase letters{' '}
                <code className="font-mono bg-[#F1F5F9] px-1 rounded">a-z</code>, numbers{' '}
                <code className="font-mono bg-[#F1F5F9] px-1 rounded">0-9</code>, and underscore{' '}
                <code className="font-mono bg-[#F1F5F9] px-1 rounded">_</code> (example:{' '}
                <code className="font-mono bg-[#F1F5F9] px-1 rounded">ananya_01</code>). You can sign in using your User Name, Email, or 10-digit Mobile.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <Info className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
              <p>
                <strong className="text-[#0F172A]">Security &amp; OTP:</strong> Solve the math CAPTCHA and verify the 6-digit OTP sent to your selected channel (Mobile, Email, or Both).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
