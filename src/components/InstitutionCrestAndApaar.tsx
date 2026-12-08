import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  FileCheck2,
  Award,
  Link2,
  Eye,
} from 'lucide-react';
import { CategoryCutoffMarks, CategorySeatMatrix, DigiLockerRecord, StudentProfile } from '../types/portal';
import { StudentAvatar } from './StudentAvatar';
import { DigiLockerCertificateModal } from './student/PrintableSlips';
import { formatDateDDMMYYYY } from '../utils/dateFormat';

interface InstitutionLogoProps {
  code: string;
  color?: string;
  kind?: 'university' | 'college' | 'school' | 'skill';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp inline SVG institutional crest emblem for Universities, Colleges,
 * Junior Colleges / Schools, and Skill Training Institutes.
 */
export const InstitutionLogo: React.FC<InstitutionLogoProps> = ({
  code,
  color = '#0F294A',
  kind = 'college',
  size = 'md',
}) => {
  const monogram = code
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 4)
    .toUpperCase();

  const dims =
    size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  return (
    <div className={`${dims} shrink-0`} title={`${code} Institutional Crest`}>
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        {/* Outer Heraldic Shield */}
        <path
          d="M32 4 L56 12 L56 31 C56 46 44 55 32 60 C20 55 8 46 8 31 L8 12 Z"
          fill={color}
        />
        <path
          d="M32 7.5 L52.5 14.5 L52.5 31 C52.5 43.8 42.3 51.6 32 56.2 C21.7 51.6 11.5 43.8 11.5 31 L11.5 14.5 Z"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.45"
          strokeWidth="1.4"
        />

        {/* Top Academic Symbol based on institution kind */}
        {kind === 'university' ? (
          <g transform="translate(20, 12)" fill="none" stroke="#FCD34D" strokeWidth="1.6">
            <path d="M12 2 L24 7 L12 12 L0 7 Z" fill="#FCD34D" fillOpacity="0.25" />
            <path d="M5 10 L5 15 C5 17 19 17 19 15 L19 10" />
          </g>
        ) : kind === 'school' ? (
          <g transform="translate(21, 13)" fill="none" stroke="#FCD34D" strokeWidth="1.6">
            <path d="M0 5 Q5.5 2 11 5 Q16.5 2 22 5 L22 14 Q16.5 11 11 14 Q5.5 11 0 14 Z" fill="#FCD34D" fillOpacity="0.22" />
            <line x1="11" y1="5" x2="11" y2="14" />
          </g>
        ) : kind === 'skill' ? (
          <g transform="translate(22, 13)" fill="none" stroke="#FCD34D" strokeWidth="1.6">
            <circle cx="10" cy="8" r="5" fill="#FCD34D" fillOpacity="0.22" />
            <line x1="10" y1="1" x2="10" y2="3" />
            <line x1="10" y1="13" x2="10" y2="15" />
            <line x1="3" y1="8" x2="5" y2="8" />
            <line x1="15" y1="8" x2="17" y2="8" />
          </g>
        ) : (
          <g transform="translate(21, 13)" fill="none" stroke="#FCD34D" strokeWidth="1.5">
            <polygon points="11,1 22,6 0,6" fill="#FCD34D" fillOpacity="0.25" />
            <line x1="4" y1="6" x2="4" y2="14" />
            <line x1="11" y1="6" x2="11" y2="14" />
            <line x1="18" y1="6" x2="18" y2="14" />
            <line x1="1" y1="14" x2="21" y2="14" />
          </g>
        )}

        {/* Crisp Institution Monogram */}
        <text
          x="32"
          y="41"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={monogram.length > 3 ? '11.5' : '13'}
          fontWeight="800"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          letterSpacing="0.4"
        >
          {monogram}
        </text>
      </svg>
    </div>
  );
};

interface CategorySeatCutoffStripProps {
  seats?: CategorySeatMatrix;
  cutoffs?: CategoryCutoffMarks;
  compact?: boolean;
}

export const CategorySeatCutoffStrip: React.FC<CategorySeatCutoffStripProps> = ({
  seats,
  cutoffs,
  compact = false,
}) => {
  if (!seats && !cutoffs) return null;

  const categories: Array<{ key: keyof CategorySeatMatrix; label: string }> = [
    { key: 'open', label: 'Open' },
    { key: 'obc', label: 'OBC' },
    { key: 'sc', label: 'SC' },
    { key: 'st', label: 'ST' },
    { key: 'ews', label: 'EWS' },
  ];

  return (
    <div className={`grid grid-cols-5 gap-1.5 ${compact ? 'text-[10px]' : 'text-[11px]'}`}>
      {categories.map((cat) => (
        <div
          key={cat.key}
          className="rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-1 text-center"
        >
          <div className="font-semibold text-[#475569] uppercase">{cat.label}</div>
          {seats && (
            <div className="font-mono font-bold tabular-nums text-[#0F294A]">
              {seats[cat.key]}
              <span className="text-[9px] font-normal text-[#64748B]">s</span>
            </div>
          )}
          {cutoffs && (
            <div className="font-mono tabular-nums text-[#C2571A] font-semibold">
              {cutoffs[cat.key]}%
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

interface ApaarIdentityCardProps {
  student: StudentProfile;
  editable?: boolean;
  onSyncApaar?: (customApaarId?: string) => void;
}

/**
 * Official 12-Digit APAAR ID ("One Nation, One Student ID") + Academic Bank of
 * Credits (ABC) + DigiLocker Integrated Vault Card for lifelong academic tracking.
 */
export const ApaarIdentityCard: React.FC<ApaarIdentityCardProps> = ({
  student,
  editable = false,
  onSyncApaar,
}) => {
  const [apaarInput, setApaarInput] = useState(student.apaarId ?? '');
  const [syncing, setSyncing] = useState(false);
  const [previewRecord, setPreviewRecord] = useState<DigiLockerRecord | null>(null);

  const apaarDisplay = student.apaarId ?? 'Pending Generation';
  const docs = student.digiLockerDocs ?? [];
  const credits = student.abcCreditsEarned ?? 0;

  const handleSync = () => {
    if (!onSyncApaar) return;
    setSyncing(true);
    window.setTimeout(() => {
      onSyncApaar(apaarInput.trim() || undefined);
      setSyncing(false);
    }, 250);
  };

  return (
    <div className="rounded-xl border border-[#CBD5E1] bg-white overflow-hidden shadow-xs">
      {/* Top Civic Tricolor-Inspired Accent Bar */}
      <div className="grid grid-cols-3 h-1.5">
        <div className="bg-[#C2571A]" />
        <div className="bg-[#0F294A]" />
        <div className="bg-[#15803D]" />
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
          <div className="flex items-start gap-3">
            <StudentAvatar student={student} size="md" shape="rounded" />
            <div>
              <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C2571A]">
                One Nation, One Student ID · Automated Permanent Academic Account Registry
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[#0F294A]">
                APAAR ID · ABC &amp; DigiLocker Academic Passport
              </h3>
              <p className="text-xs text-[#475569] mt-0.5">
                12-digit lifelong digital student identifier tracking admissions, verified board marksheets, ABC credits, and university results.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
                student.apaarStatus === 'Verified'
                  ? 'bg-[#F0FDF4] text-[#15803D] border-[#86EFAC]'
                  : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>APAAR {student.apaarStatus ?? 'Verified'}</span>
            </span>
          </div>
        </div>

        {/* 4 Key Identity Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-[#0F294A]/20 bg-[#EEF4FA] p-3">
            <div className="text-[11px] font-semibold text-[#475569]">12-Digit APAAR ID</div>
            <div className="text-base sm:text-lg font-mono font-extrabold tracking-wider text-[#0F294A] mt-0.5 tabular-nums">
              {apaarDisplay}
            </div>
            <div className="text-[10px] font-mono text-[#475569] mt-0.5">
              Consent: {formatDateDDMMYYYY(student.apaarConsentDate ?? '2026-06-05')}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-semibold text-[#475569]">Academic Bank of Credits</div>
            <div className="text-sm font-mono font-bold text-[#0F294A] mt-1 truncate">
              {student.abcId}
            </div>
            <div className="text-[11px] font-semibold text-[#15803D] mt-0.5 inline-flex items-center gap-1">
              <Award className="w-3.5 h-3.5" />
              <span>{credits} Credits Deposited</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-semibold text-[#475569]">DigiLocker Integration</div>
            <div className="text-xs font-mono font-semibold text-[#0F294A] mt-1 truncate">
              {student.digiLockerHandle ?? `${student.email.split('@')[0]}@digilocker.gov.in`}
            </div>
            <div className="text-[11px] font-semibold mt-0.5 inline-flex items-center gap-1 text-[#0F766E]">
              <Link2 className="w-3.5 h-3.5" />
              <span>{student.digiLockerLinked ? 'Connected & Synced' : 'Ready to Link'}</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] font-semibold text-[#475569]">Verified Vault Records</div>
            <div className="text-lg font-mono font-bold text-[#0F294A] mt-0.5 tabular-nums">
              {docs.length} Documents
            </div>
            <div className="text-[10px] text-[#475569] mt-0.5">
              Admission · Results · Certificates
            </div>
          </div>
        </div>

        {/* Editable APAAR Verification & DigiLocker Fetch Bar (Student View) */}
        {editable && onSyncApaar && (
          <div className="rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
              <label className="text-xs font-semibold text-[#0F172A] shrink-0">
                Link / Verify 12-Digit APAAR ID:
              </label>
              <input
                type="text"
                value={apaarInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 12);
                  const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1-');
                  setApaarInput(formatted);
                }}
                placeholder="XXXX-XXXX-XXXX"
                className="min-h-[38px] max-w-[200px] rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-mono font-semibold tracking-wider text-[#0F294A]"
              />
            </div>
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163A66] transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>{syncing ? 'Syncing DigiLocker...' : 'Fetch & Sync DigiLocker / APAAR Vault'}</span>
            </button>
          </div>
        )}

        {/* Verified DigiLocker Documents List */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-xs font-bold text-[#0F294A] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#15803D]" />
              <span>DigiLocker Verified Academic Records (Auto-Linked to APAAR ID)</span>
            </div>
            <span className="text-[11px] font-mono text-[#64748B]">NAD · ABC · DigiLocker API</span>
          </div>

          {docs.length === 0 ? (
            <div className="rounded-md border border-dashed border-[#CBD5E1] p-4 text-xs text-[#64748B] text-center">
              No DigiLocker records fetched yet. Click &ldquo;Fetch &amp; Sync DigiLocker / APAAR Vault&rdquo; to pull verified marksheets and certificates.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => setPreviewRecord(doc)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewRecord(doc);
                    }
                  }}
                  className="rounded-lg border border-[#E2E8F0] bg-white p-3 flex items-start justify-between gap-3 hover:border-[#0F294A]/40 hover:bg-[#F8FBFF] transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0] flex items-center justify-center shrink-0 mt-0.5">
                      <FileCheck2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5 flex-wrap">
                        <span>{doc.docType}</span>
                        {doc.creditsAwarded ? (
                          <span className="text-[10px] font-mono font-semibold text-[#0F766E]">
                            · +{doc.creditsAwarded} ABC Cr
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] text-[#475569] truncate">{doc.issuer}</div>
                      <div className="text-[10px] font-mono text-[#64748B] mt-0.5 truncate tabular-nums">
                        URI: {doc.uri} · Issued {formatDateDDMMYYYY(doc.issuedOn)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewRecord(doc);
                    }}
                    title={`View Official ${doc.docType}`}
                    aria-label={`View Official ${doc.docType}`}
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {previewRecord && (
        <DigiLockerCertificateModal
          record={previewRecord}
          student={student}
          onClose={() => setPreviewRecord(null)}
        />
      )}
    </div>
  );
};
