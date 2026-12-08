import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  ShieldCheck,
  FileText,
  User,
  PenTool,
  AlertTriangle,
  Printer,
} from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { StatusText } from './StatusText';
import { StudentAvatar } from './StudentAvatar';
import { InstitutionLogo } from './InstitutionCrestAndApaar';
import { AdmissionApplication, StudentProfile, UploadedDocument } from '../types/portal';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dateFormat';
import { formatSessionShort } from '../data/annualLifecycleSeed';

const QUICK_REJECT_REASONS = [
  'Blurry or low-resolution scan — please upload a sharp copy.',
  'Cropped edges or missing issuing authority seal.',
  'Candidate name or marks mismatch with application form.',
  'Expired or invalid certificate — upload latest valid copy.',
  'Wrong document attached under this category.',
];

export interface DocumentPreviewItem {
  doc: UploadedDocument;
  applicationId: string;
  courseName?: string;
}

interface DocumentPreviewModalProps {
  items: DocumentPreviewItem[];
  initialIndex: number;
  student?: StudentProfile;
  application?: AdmissionApplication;
  canVerify?: boolean;
  onVerifyDoc?: (appId: string, docId: string, decision: 'Verified' | 'Rejected', reason?: string) => void;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  items,
  initialIndex,
  student,
  application,
  canVerify = false,
  onVerifyDoc,
  onClose,
}) => {
  const [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1))));
  const [zoom, setZoom] = useState<80 | 100 | 120 | 140>(100);
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    setIndex(Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1))));
    setShowRejectBox(false);
    setRejectReason('');
  }, [initialIndex, items.length]);

  const current = items[index] ?? items[0];
  const doc = current?.doc;

  const subjectRows = useMemo(() => {
    const subjects = application?.subjectsStudied ?? student?.subjectsStudied ?? [
      'Mathematics',
      'Physics',
      'Chemistry',
      'English Core',
      'Computer Science',
    ];
    const basePct = Math.round(application?.percentageMarks ?? student?.percentageMarks ?? 82);
    return subjects.slice(0, 5).map((sub, i) => {
      const offset = ((i % 3) - 1) * 3;
      const obtained = Math.max(48, Math.min(99, basePct + offset));
      return {
        code: `SUB-${101 + i}`,
        subject: sub,
        maxMarks: 100,
        obtained,
        grade: obtained >= 90 ? 'A1' : obtained >= 80 ? 'A2' : obtained >= 70 ? 'B1' : 'B2',
      };
    });
  }, [application, student]);

  if (!doc || !current) return null;

  const studentName = student?.fullName ?? application?.studentName ?? 'Candidate';
  const studentId = student?.id ?? application?.studentId ?? 'STU-2026';
  const fatherName = student?.fatherName ?? 'Guardian on Record';
  const board = application?.boardOrUniversity ?? student?.boardOrUniversity ?? 'State Academic Council';
  const category = application?.category ?? student?.category ?? 'General';
  const percentage = application?.percentageMarks ?? student?.percentageMarks ?? 80;

  const goPrev = () => {
    setIndex((prev) => (prev - 1 + items.length) % items.length);
    setShowRejectBox(false);
    setRejectReason('');
  };

  const goNext = () => {
    setIndex((prev) => (prev + 1) % items.length);
    setShowRejectBox(false);
    setRejectReason('');
  };

  const handleDownload = () => {
    if (doc.previewBase64) {
      const a = document.createElement('a');
      a.href = `data:${doc.mimeType};base64,${doc.previewBase64}`;
      a.download = doc.fileName;
      a.click();
      return;
    }
    const content = [
      `STATE CHANCELLOR PORTAL — OFFICIAL DOCUMENT RECORD`,
      `Document Type : ${doc.docType}`,
      `File Name     : ${doc.fileName}`,
      `Application   : ${current.applicationId}`,
      `Candidate     : ${studentName} (${studentId})`,
      `Status        : ${doc.verified}`,
      `Uploaded On   : ${formatDateDDMMYYYY(doc.uploadedAt)}`,
      doc.remarks ? `Remarks       : ${doc.remarks}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.fileName.replace(/\.[^.]+$/, '')}_record.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRejectConfirm = () => {
    if (!onVerifyDoc || !rejectReason.trim()) return;
    onVerifyDoc(current.applicationId, doc.id, 'Rejected', rejectReason.trim());
    setShowRejectBox(false);
    setRejectReason('');
  };

  const renderVisualDocument = () => {
    if (doc.previewBase64 && doc.mimeType.startsWith('image/')) {
      return (
        <div className="flex justify-center">
          <img
            src={`data:${doc.mimeType};base64,${doc.previewBase64}`}
            alt={`${doc.docType} — ${studentName}`}
            style={{ width: `${zoom}%`, maxWidth: '100%' }}
            className="max-h-[420px] rounded border border-[#CBD5E1] object-contain bg-white shadow-xs"
          />
        </div>
      );
    }

    const stampStyle =
      doc.verified === 'Verified'
        ? 'border-[#15803D] text-[#15803D] bg-[#F0FDF4]'
        : doc.verified === 'Rejected'
          ? 'border-[#B91C1C] text-[#B91C1C] bg-[#FEF2F2]'
          : 'border-[#B45309] text-[#B45309] bg-[#FFFBEB]';
    const stampLabel =
      doc.verified === 'Verified'
        ? 'SCRUTINY VERIFIED'
        : doc.verified === 'Rejected'
          ? 'REJECTED — RE-UPLOAD'
          : 'PENDING VERIFICATION';

    // Visual Passport Photograph Preview (Uses Realistic Candidate Portrait)
    if (doc.docType === 'Photograph') {
      return (
        <div
          className="mx-auto rounded-md border-2 border-[#0F294A] bg-[#FFFEFA] p-5 sm:p-6 shadow-xs transition-all space-y-4"
          style={{ maxWidth: zoom === 80 ? '360px' : zoom === 100 ? '440px' : zoom === 120 ? '520px' : '600px' }}
        >
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#0F294A]/20 pb-3">
            <div className="flex items-center gap-2.5">
              <InstitutionLogo code="SCP" color="#0F294A" kind="university" size="sm" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#C2571A]">
                  Candidate Identity Photograph
                </div>
                <div className="text-xs font-mono font-semibold text-[#0F294A]">
                  {studentId} · {current.applicationId}
                </div>
              </div>
            </div>
            <div className={`px-2 py-1 rounded border border-dashed text-[9px] font-extrabold uppercase tracking-wider ${stampStyle}`}>
              {stampLabel}
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="p-2 bg-white border-2 border-[#0F294A] rounded-md shadow-xs">
              <StudentAvatar
                student={student}
                name={studentName}
                studentId={studentId}
                photoUrl={doc.previewBase64 ? `data:${doc.mimeType};base64,${doc.previewBase64}` : undefined}
                size="passport"
                shape="rounded"
                className="!w-44 !h-52"
              />
            </div>
            <div className="mt-3 text-center space-y-0.5">
              <div className="text-sm font-bold text-[#0F294A]">{studentName}</div>
              <div className="text-[11px] font-mono text-[#475569] tabular-nums">
                APAAR: {student?.apaarId ?? 'Verified'} · ABC: {student?.abcId ?? 'Linked'}
              </div>
              <div className="text-[10px] font-mono text-[#64748B]">
                Category: {category} · Uploaded {formatDateDDMMYYYY(doc.uploadedAt)} · {doc.sizeKb} KB
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Visual Specimen Signature Preview
    if (doc.docType === 'Signature') {
      return (
        <div
          className="mx-auto rounded-lg border border-[#CBD5E1] bg-white p-6 shadow-xs space-y-4 transition-all"
          style={{ maxWidth: zoom === 100 ? '440px' : zoom === 120 ? '520px' : '580px' }}
        >
          <div className="flex items-center justify-between text-[11px] border-b border-[#E2E8F0] pb-2">
            <span className="font-bold uppercase tracking-wide text-[#0F294A] flex items-center gap-1.5">
              <PenTool className="w-3.5 h-3.5 text-[#C2571A]" />
              <span>Candidate Specimen Signature</span>
            </span>
            <span className="font-mono text-[#64748B]">{doc.sizeKb} KB</span>
          </div>
          <div className="rounded border border-dashed border-[#94A3B8] bg-[#FFFDF8] px-6 py-8 flex items-center justify-center">
            <svg viewBox="0 0 360 80" className="w-full max-w-[320px] h-20" aria-label={`Signature of ${studentName}`}>
              <line x1="16" y1="64" x2="344" y2="64" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
              <text
                x="180"
                y="48"
                textAnchor="middle"
                fill="#0F294A"
                fontSize="28"
                fontStyle="italic"
                fontFamily="Georgia, serif"
              >
                {studentName}
              </text>
              <path d="M72 58 Q180 70 288 54" stroke="#1E3A5F" strokeWidth="1.5" fill="none" />
            </svg>
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
            <span>File: {doc.fileName}</span>
            <span>Uploaded: {formatDateDDMMYYYY(doc.uploadedAt)}</span>
          </div>
        </div>
      );
    }

    // Visual Board Marksheet Preview (10th / 12th)
    if (doc.docType === '10th Marksheet' || doc.docType === '12th Marksheet') {
      const is12th = doc.docType === '12th Marksheet';
      const totalObtained = subjectRows.reduce((s, r) => s + r.obtained, 0);
      const totalMax = subjectRows.length * 100;
      return (
        <div
          className="mx-auto rounded-md border-2 border-[#0F294A] bg-[#FFFDF9] p-5 sm:p-6 shadow-xs space-y-4 transition-all"
          style={{ maxWidth: zoom === 80 ? '500px' : zoom === 100 ? '600px' : zoom === 120 ? '700px' : '100%' }}
        >
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#0F294A]/25 pb-3">
            <div className="flex items-center gap-3">
              <InstitutionLogo code="BRD" color="#0F294A" kind="school" size="md" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                  {board} · Digital Academic Statement
                </div>
                <div className="text-base font-bold text-[#0F294A] mt-0.5">
                  {is12th ? 'Senior Secondary (Class XII) Marks Statement' : 'Secondary School (Class X) Marks Statement'}
                </div>
                <div className="text-[11px] font-mono text-[#475569] mt-0.5">
                  Roll Ref: {studentId.replace('STU-', 'BRD-')} · Passing Year: {student?.passingYear ?? 2026}
                </div>
              </div>
            </div>
            <div className={`px-2.5 py-1 rounded border-2 border-dashed text-[9px] font-extrabold uppercase tracking-wider shrink-0 ${stampStyle}`}>
              {stampLabel}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 text-[11px] bg-white border border-[#CBD5E1] rounded p-3">
            <div className="flex-1 grid grid-cols-2 gap-2">
              <div>
                <span className="text-[#64748B]">Candidate: </span>
                <strong className="text-[#0F172A]">{studentName}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Father / Guardian: </span>
                <strong className="text-[#0F172A]">{fatherName}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">APAAR ID: </span>
                <strong className="font-mono text-[#0F294A]">{student?.apaarId ?? 'Linked'}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">ABC ID: </span>
                <strong className="font-mono text-[#0F766E]">{student?.abcId ?? 'Linked'}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Stream: </span>
                <strong className="text-[#0F172A]">{application?.stream ?? student?.stream ?? 'Science'}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Category: </span>
                <strong className="text-[#0F172A]">{category}</strong>
              </div>
            </div>
            <StudentAvatar student={student} name={studentName} studentId={studentId} size="lg" shape="rounded" />
          </div>

          <table className="w-full text-left border-collapse text-[11px] bg-white border border-[#CBD5E1]">
            <thead>
              <tr className="bg-[#EEF4FA] text-[#0F294A] font-semibold border-b border-[#CBD5E1]">
                <th className="py-1.5 px-2.5">Code</th>
                <th className="py-1.5 px-2.5">Subject</th>
                <th className="py-1.5 px-2.5 text-right">Max</th>
                <th className="py-1.5 px-2.5 text-right">Obtained</th>
                <th className="py-1.5 px-2.5 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {subjectRows.map((row) => (
                <tr key={row.code}>
                  <td className="py-1.5 px-2.5 font-mono text-[#475569]">{row.code}</td>
                  <td className="py-1.5 px-2.5 font-medium text-[#0F172A]">{row.subject}</td>
                  <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">{row.maxMarks}</td>
                  <td className="py-1.5 px-2.5 text-right font-mono tabular-nums font-bold text-[#0F294A]">
                    {row.obtained}
                  </td>
                  <td className="py-1.5 px-2.5 text-right font-mono font-semibold text-[#15803D]">{row.grade}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-[#F8FAFC] border-t border-[#CBD5E1] font-bold text-[#0F294A]">
                <td colSpan={2} className="py-2 px-2.5">Aggregate Result: PASS</td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums">{totalMax}</td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums">{totalObtained}</td>
                <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#15803D]">
                  {is12th ? `${percentage.toFixed(1)}%` : `${Math.min(96, Number((percentage + 1.4).toFixed(1)))}%`}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="flex items-center justify-between text-[10px] font-mono text-[#475569] pt-1">
            <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>File: {doc.fileName} ({doc.sizeKb} KB)</span>
            </span>
            <span>Controller of Examinations · Seal</span>
          </div>
        </div>
      );
    }

    // Category Certificate / Migration Certificate Visual Sheet
    return (
      <div
        className="mx-auto rounded-md border-2 border-[#0F294A] bg-[#FFFEFA] p-6 shadow-xs space-y-4 transition-all"
        style={{ maxWidth: zoom === 80 ? '480px' : zoom === 100 ? '580px' : zoom === 120 ? '680px' : '100%' }}
      >
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#0F294A]/20 pb-3">
          <div className="flex items-center gap-3">
            <InstitutionLogo code="GOV" color="#0F294A" kind="university" size="md" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                Government / Issuing Authority Certificate
              </div>
              <h4 className="text-base font-bold text-[#0F294A] mt-0.5">{doc.docType}</h4>
            </div>
          </div>
          <div className={`px-2.5 py-1 rounded border-2 border-dashed text-[9px] font-extrabold uppercase tracking-wider shrink-0 ${stampStyle}`}>
            {stampLabel}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <p className="flex-1 text-xs text-[#334155] leading-relaxed">
            This certifies that <strong>{studentName}</strong> (Son/Daughter of <strong>{fatherName}</strong>, Student
            ID <span className="font-mono font-semibold">{studentId}</span>, APAAR{' '}
            <span className="font-mono font-semibold">{student?.apaarId ?? 'Verified'}</span>, Resident of{' '}
            <strong>{student?.district ?? 'State Capital'}</strong>) holds a valid{' '}
            <strong>{doc.docType}</strong>
            {doc.docType === 'Category Certificate' ? ` under the ${category} reservation category` : ` issued by ${board}`}
            , submitted for Academic Session {formatSessionShort(application?.sessionId)}.
          </p>
          <StudentAvatar student={student} name={studentName} studentId={studentId} size="lg" shape="rounded" />
        </div>
        <div className="grid grid-cols-2 gap-3 text-[11px] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 font-mono">
          <div>Document File: {doc.fileName}</div>
          <div>Uploaded Date: {formatDateDDMMYYYY(doc.uploadedAt)}</div>
          <div>Format / Size: {doc.mimeType.split('/')[1]?.toUpperCase()} · {doc.sizeKb} KB</div>
          <div>ABC Reference: {student?.abcId ?? 'Verified'}</div>
        </div>
      </div>
    );
  };

  return (
    <ModalDialog
      title={`Document Preview — ${doc.docType}`}
      subtitle={`${studentName} (${studentId}) · ${current.applicationId} · Item ${index + 1} of ${items.length}`}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      closeLabel="Close Preview"
      footerActions={
        <>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </button>
          {canVerify && onVerifyDoc && (
            <>
              {doc.verified !== 'Verified' && (
                <button
                  type="button"
                  onClick={() => onVerifyDoc(current.applicationId, doc.id, 'Verified')}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Accept & Verify</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowRejectBox((prev) => !prev);
                  setRejectReason(doc.verified === 'Rejected' && doc.remarks ? doc.remarks : '');
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{showRejectBox ? 'Hide Reject Form' : 'Reject with Reason'}</span>
              </button>
            </>
          )}
        </>
      }
    >
      <div className="p-4 sm:p-6 space-y-4 text-xs">
        {/* Top Metadata & Navigation Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="inline-flex items-center gap-1 font-bold text-[#0F294A]">
              {doc.docType === 'Photograph' ? <User className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
              <span>{doc.docType}</span>
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <StatusText status={doc.verified} />
            <span className="text-[#CBD5E1]">·</span>
            <span className="font-mono text-[#475569]">{doc.fileName}</span>
            <span className="text-[#CBD5E1]">·</span>
            <span className="font-mono text-[#64748B]">{doc.sizeKb} KB</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoom((z) => (z === 140 ? 120 : z === 120 ? 100 : 80))}
              disabled={zoom === 80}
              aria-label="Zoom out"
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-[#334155] w-10 text-center tabular-nums">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => (z === 80 ? 100 : z === 100 ? 120 : 140))}
              disabled={zoom === 140}
              aria-label="Zoom in"
              className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            {items.length > 1 && (
              <div className="flex items-center gap-1 ml-2 pl-2 border-l border-[#CBD5E1]">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous document"
                  className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="font-mono text-[11px] text-[#475569] px-1 tabular-nums">
                  {index + 1}/{items.length}
                </span>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next document"
                  className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Rejection Warning if Currently Rejected */}
        {doc.verified === 'Rejected' && doc.remarks && (
          <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-[#991B1B]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Rejection Reason:</strong> {doc.remarks}
              {doc.reviewedBy && (
                <div className="text-[10px] font-mono text-[#7F1D1D] mt-0.5">
                  Reviewed by {doc.reviewedBy}
                  {doc.reviewedAt ? ` · ${formatDateTimeDDMMYYYY(doc.reviewedAt)}` : ''}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Inline Reject Reason Drawer (Officer/Admin Mode) */}
        {canVerify && showRejectBox && (
          <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2]/60 p-4 space-y-2.5">
            <div className="font-bold text-[#991B1B]">
              Reject &ldquo;{doc.docType}&rdquo; & Notify {studentName} to Re-upload
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_REJECT_REASONS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer text-left ${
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
              placeholder="Enter specific reason for rejecting this document..."
              className="w-full rounded border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRejectBox(false)}
                className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!rejectReason.trim()}
                onClick={handleRejectConfirm}
                className="min-h-[34px] px-3.5 py-1 text-xs font-semibold text-white bg-[#B91C1C] rounded hover:bg-[#991B1B] disabled:opacity-45 cursor-pointer"
              >
                Confirm Reject & Notify Student
              </button>
            </div>
          </div>
        )}

        {/* Rendered Document / Photo Canvas */}
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-4 sm:p-6 overflow-x-auto">
          {renderVisualDocument()}
        </div>

        {/* Bottom Filmstrip Selector When Multiple Documents Exist */}
        {items.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {items.map((it, idx) => (
              <button
                key={`${it.applicationId}-${it.doc.id}`}
                type="button"
                onClick={() => {
                  setIndex(idx);
                  setShowRejectBox(false);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded border text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  idx === index
                    ? 'bg-[#0F294A] text-white border-[#0F294A]'
                    : 'bg-white text-[#334155] border-[#CBD5E1] hover:bg-[#EEF4FA]'
                }`}
              >
                {it.doc.docType}
                {it.doc.verified === 'Rejected' ? ' (!)' : ''}
              </button>
            ))}
          </div>
        )}
      </div>
    </ModalDialog>
  );
};
