import React, { useMemo, useState } from 'react';
import {
  Printer,
  ZoomIn,
  ZoomOut,
  ShieldCheck,
  Award,
  CheckCircle2,
  Fingerprint,
  Lock,
  Calendar,
} from 'lucide-react';
import {
  AdmissionApplication,
  College,
  Course,
  DigiLockerRecord,
  ExamApplication,
  PaymentTransaction,
  StudentProfile,
  StudentRegistration,
  University,
} from '../../types/portal';
import { ModalDialog } from '../ModalDialog';
import { InstitutionLogo } from '../InstitutionCrestAndApaar';
import { StudentAvatar } from '../StudentAvatar';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY, formatDatesInText } from '../../utils/dateFormat';
import { formatSessionShort } from '../../data/annualLifecycleSeed';
import { resolveAdmitCardPapers } from '../../data/semesterSubjects';

type ZoomLevel = 80 | 100 | 120 | 140;

const ZoomToolbar: React.FC<{
  zoom: ZoomLevel;
  setZoom: React.Dispatch<React.SetStateAction<ZoomLevel>>;
  metaLeft: string;
}> = ({ zoom, setZoom, metaLeft }) => (
  <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs">
    <div className="font-mono text-[11px] text-[#475569] truncate">{metaLeft}</div>
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        onClick={() => setZoom((z) => (z === 140 ? 120 : z === 120 ? 100 : 80))}
        disabled={zoom === 80}
        aria-label="Zoom out"
        className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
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
        className="h-7 w-7 inline-flex items-center justify-center rounded border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);

const OfficialVerificationStamp: React.FC<{
  label: string;
  sublabel: string;
  tone?: 'emerald' | 'navy' | 'amber';
}> = ({ label, sublabel, tone = 'emerald' }) => {
  const colors =
    tone === 'emerald'
      ? 'border-[#15803D] text-[#15803D] bg-[#F0FDF4]/85'
      : tone === 'amber'
        ? 'border-[#B45309] text-[#B45309] bg-[#FFFBEB]/85'
        : 'border-[#0F294A] text-[#0F294A] bg-[#EEF4FA]/85';
  return (
    <div
      className={`inline-flex flex-col items-center justify-center px-3 py-1.5 rounded border-2 border-dashed ${colors} text-center select-none`}
    >
      <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest">
        <ShieldCheck className="w-3.5 h-3.5" />
        <span>{label}</span>
      </div>
      <div className="text-[9px] font-mono font-semibold mt-0.5">{sublabel}</div>
    </div>
  );
};

interface RegistrationSlipModalProps {
  registration: StudentRegistration;
  student?: StudentProfile;
  university?: University;
  college?: College;
  course?: Course;
  onClose: () => void;
}

export const RegistrationSlipModal: React.FC<RegistrationSlipModalProps> = ({
  registration,
  student,
  university,
  college,
  course,
  onClose,
}) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '560px' : zoom === 100 ? '680px' : zoom === 120 ? '780px' : '100%';

  return (
    <ModalDialog
      title="Official University Registration Certificate"
      subtitle={`${registration.registrationNumber} · ${formatSessionShort(registration.sessionId)}`}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      closeLabel="Close Certificate"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / Save PDF</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`Enrolment: ${registration.registrationNumber} · Issued ${formatDateDDMMYYYY(registration.issuedAt)}`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-[#FFFEFA] border-2 border-[#0F294A] rounded-md p-6 sm:p-8 space-y-6 shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          {/* Official Crest Header */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
            <div className="flex items-center gap-3.5">
              <InstitutionLogo
                code={university?.code ?? 'SCU'}
                color={university?.brandColor ?? '#0F294A'}
                kind="university"
                size="lg"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                  State Chancellor Portal · Department of Higher Education
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] leading-tight mt-0.5">
                  {university?.name ?? 'State University'}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Official University Registration &amp; Permanent Enrolment Certificate ({formatSessionShort(registration.sessionId)})
                </p>
              </div>
            </div>
            <OfficialVerificationStamp
              label="REGISTRAR VERIFIED"
              sublabel={formatDateDDMMYYYY(registration.issuedAt)}
              tone="emerald"
            />
          </div>

          {/* Candidate Bio + Passport Portrait */}
          <div className="flex flex-col sm:flex-row gap-5 border border-[#CBD5E1] rounded-md p-4 bg-white">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-5 text-xs">
              <div>
                <div className="text-[11px] text-[#64748B]">Registration / Enrolment No.</div>
                <div className="font-mono font-bold text-sm text-[#0F294A] mt-0.5">
                  {registration.registrationNumber}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Application Reference</div>
                <div className="font-mono font-semibold text-[#0F172A] mt-0.5">{registration.applicationId}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Student Full Name</div>
                <div className="font-bold text-sm text-[#0F172A] mt-0.5">{registration.studentName}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Father / Guardian</div>
                <div className="font-medium text-[#0F172A] mt-0.5">{student?.fatherName ?? 'On University Record'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">12-Digit APAAR ID</div>
                <div className="font-mono font-bold text-[#0F294A] mt-0.5 tabular-nums">
                  {student?.apaarId ?? 'Linked via DigiLocker'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Academic Bank of Credits (ABC) ID</div>
                <div className="font-mono font-semibold text-[#0F766E] mt-0.5">{student?.abcId ?? 'Pending Sync'}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Allotted College</div>
                <div className="font-semibold text-[#0F172A] mt-0.5">
                  {college?.name ?? registration.collegeId} ({college?.code ?? 'COL'})
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Programme &amp; Academic Session</div>
                <div className="font-semibold text-[#0F172A] mt-0.5">
                  {course?.name} ({course?.level}) · {formatSessionShort(registration.sessionId)}
                </div>
              </div>
            </div>
            <div className="flex flex-row sm:flex-col items-center justify-center gap-2 shrink-0 sm:border-l sm:border-[#E2E8F0] sm:pl-4">
              <StudentAvatar
                student={student}
                name={registration.studentName}
                studentId={registration.studentId}
                size="passport"
                shape="passport"
              />
              <div className="text-[10px] font-mono text-center text-[#475569]">
                <div>{registration.studentId}</div>
                <div className="text-[#15803D] font-semibold">{student?.cohortType ?? 'Enrolled'}</div>
              </div>
            </div>
          </div>

          {/* Mapped Subjects */}
          <div>
            <h3 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide mb-2">
              Approved Core &amp; Elective Subjects
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#334155]">
              {registration.subjects.map((subj, i) => (
                <div key={subj} className="py-2 px-3 bg-white border border-[#CBD5E1] rounded">
                  <span className="font-mono font-semibold text-[#64748B] mr-2">0{i + 1}.</span>
                  <span className="font-medium text-[#0F172A]">{subj}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Signature & Verification Hash Footer */}
          <div className="pt-5 border-t border-[#CBD5E1] flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-xs text-[#475569]">
            <div>
              <div className="text-[11px] text-[#64748B]">Digitally Authorized By</div>
              <div className="font-bold text-[#0F294A] mt-0.5">{registration.approvedBy}</div>
              <div className="font-mono text-[10px] text-[#64748B]">
                Date of Issue: {formatDateDDMMYYYY(registration.issuedAt)}
              </div>
            </div>
            <div className="sm:text-right font-mono text-[10px] text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-3 py-2">
              <div className="font-semibold text-[#0F294A]">NAD / APAAR Verification Hash</div>
              <div>{registration.id}-{registration.registrationNumber.slice(-6)}</div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

interface AdmitCardModalProps {
  examApp: ExamApplication;
  student?: StudentProfile;
  university?: University;
  college?: College;
  course?: Course;
  onClose: () => void;
}

export const AdmitCardModal: React.FC<AdmitCardModalProps> = ({
  examApp,
  student,
  university,
  college,
  course,
  onClose,
}) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '560px' : zoom === 100 ? '680px' : zoom === 120 ? '780px' : '100%';
  const scheduledPapers = useMemo(
    () => resolveAdmitCardPapers(examApp, course),
    [examApp, course]
  );

  return (
    <ModalDialog
      title="Official Examination Admit Card"
      subtitle={`${examApp.admitCardNumber ?? examApp.id} · ${examApp.examSession}`}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      closeLabel="Close Admit Card"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Admit Card</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`Roll/Admit No: ${examApp.admitCardNumber ?? 'PROVISIONAL'} · Session ${formatSessionShort(examApp.sessionId)}`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-[#FFFEFA] border-2 border-[#0F294A] rounded-md p-6 sm:p-8 space-y-5 shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          {/* Official Exam Controller Crest Header */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
            <div className="flex items-center gap-3.5">
              <InstitutionLogo
                code={university?.code ?? 'SCU'}
                color={university?.brandColor ?? '#0F294A'}
                kind="university"
                size="lg"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                  Office of the Controller of Examinations
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] leading-tight mt-0.5">
                  {university?.name ?? 'State University'}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  {examApp.examSession} · {examApp.semester} · Academic Year {formatSessionShort(examApp.sessionId)}
                </p>
              </div>
            </div>
            <OfficialVerificationStamp
              label={examApp.admitCardNumber ? 'ADMIT CARD ISSUED' : 'PROVISIONAL COPY'}
              sublabel={`ATTENDANCE ${examApp.attendancePercent}%`}
              tone={examApp.admitCardNumber ? 'emerald' : 'amber'}
            />
          </div>

          {/* Candidate Details + Portrait & Specimen Signature */}
          <div className="flex flex-col sm:flex-row gap-5 border border-[#CBD5E1] rounded-md p-4 bg-white">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <div className="text-[11px] text-[#64748B]">Admit Card / Roll Number</div>
                <div className="font-mono font-extrabold text-sm text-[#C2571A] mt-0.5">
                  {examApp.admitCardNumber ?? 'PENDING ISSUE'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">University Registration No.</div>
                <div className="font-mono font-bold text-[#0F294A] mt-0.5">{examApp.registrationNumber}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Candidate Full Name</div>
                <div className="font-bold text-sm text-[#0F172A] mt-0.5">{examApp.studentName}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">12-Digit APAAR / ABC ID</div>
                <div className="font-mono font-semibold text-[#0F294A] mt-0.5 tabular-nums">
                  {student?.apaarId ?? student?.abcId ?? 'Linked'}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-[#64748B]">Programme &amp; College</div>
                <div className="font-semibold text-[#0F172A] mt-0.5">
                  {course?.name ?? examApp.courseId} · {college?.name ?? college?.code}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-[#64748B]">Allocated Examination Centre</div>
                <div className="font-bold text-[#0F294A] mt-0.5">
                  {examApp.examCentre ?? 'Main University Examination Hall'}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-[#64748B]">Examination Window</div>
                <div className="font-mono font-semibold text-[#0F172A] mt-0.5">
                  {formatDatesInText(examApp.examDateRange ?? 'As per University Schedule')}
                </div>
              </div>
            </div>

            <div className="flex flex-row sm:flex-col items-center justify-center gap-2.5 shrink-0 sm:border-l sm:border-[#E2E8F0] sm:pl-4">
              <StudentAvatar
                student={student}
                name={examApp.studentName}
                studentId={examApp.studentId}
                size="passport"
                shape="passport"
              />
              <div className="w-28 rounded border border-dashed border-[#94A3B8] bg-[#FFFDF8] px-2 py-1 text-center">
                <div className="text-[11px] italic font-serif text-[#0F294A] truncate">{examApp.studentName}</div>
                <div className="text-[9px] font-mono text-[#64748B]">Candidate Signature</div>
              </div>
            </div>
          </div>

          {/* Approved Papers Table */}
          <div className="overflow-x-auto">
            <h3 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide mb-2">
              Approved Examination Papers &amp; Schedule ({scheduledPapers.length})
            </h3>
            <table className="w-full text-left border-collapse border border-[#CBD5E1] text-xs bg-white">
              <thead>
                <tr className="bg-[#EEF4FA] text-[#0F294A] border-b border-[#CBD5E1]">
                  <th className="py-2 px-3">Paper Code</th>
                  <th className="py-2 px-3">Subject Title</th>
                  <th className="py-2 px-3">Exam Date &amp; Time</th>
                  <th className="py-2 px-3 text-right">Attendance</th>
                  <th className="py-2 px-3 text-right">Invigilator Sign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {scheduledPapers.map((paper, i) => (
                  <tr key={`${paper.code}-${i}`}>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#475569] whitespace-nowrap align-top">
                      {paper.code}
                    </td>
                    <td className="py-2.5 px-3 align-top">
                      <div className="font-semibold text-[#0F172A]">{paper.title}</div>
                      <div className="text-[11px] text-[#64748B] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{paper.examType}</span>
                        <span className="text-[#CBD5E1]">·</span>
                        <span className="inline-flex items-center gap-1 font-mono font-medium text-[#0F294A] tabular-nums">
                          <Calendar className="w-3 h-3 text-[#C2571A]" />
                          {paper.examDate}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top whitespace-nowrap">
                      <div className="font-mono font-bold text-[#0F294A] tabular-nums">{paper.examDate}</div>
                      <div className="font-mono text-[10px] text-[#64748B] mt-0.5">{paper.slot}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#15803D] font-semibold align-top whitespace-nowrap">
                      {examApp.attendancePercent}%
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#94A3B8] align-top whitespace-nowrap">
                      __________
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-4 border-t border-[#CBD5E1] flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-[11px] text-[#475569]">
            <p className="max-w-md leading-relaxed">
              Carry this printed Admit Card with valid photo ID to the Examination Centre 30 minutes prior to reporting time. Electronic gadgets are strictly prohibited.
            </p>
            <div className="sm:text-right shrink-0">
              <div className="font-bold text-[#0F294A]">Controller of Examinations</div>
              <div className="font-mono text-[10px] text-[#64748B]">Digitally Signed · Fee {examApp.feeStatus}</div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

interface MarksheetModalProps {
  examApp: ExamApplication;
  student?: StudentProfile;
  university?: University;
  college?: College;
  course?: Course;
  onClose: () => void;
}

export const MarksheetModal: React.FC<MarksheetModalProps> = ({
  examApp,
  student,
  university,
  college,
  course,
  onClose,
}) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '580px' : zoom === 100 ? '700px' : zoom === 120 ? '800px' : '100%';

  const subjectRows = useMemo(() => {
    const subs = examApp.subjects.length > 0 ? examApp.subjects : ['Core Paper I', 'Core Paper II', 'Core Paper III', 'Core Paper IV'];
    const totalTarget = examApp.publishedScore?.totalMarks ?? subs.length * 78;
    const avg = Math.round(totalTarget / subs.length);
    return subs.map((sub, i) => {
      const variance = ((i % 3) - 1) * 3;
      const total = Math.max(42, Math.min(98, avg + variance));
      const internal = Math.min(20, Math.max(14, Math.round(total * 0.2)));
      const external = total - internal;
      const grade = total >= 90 ? 'O' : total >= 80 ? 'A+' : total >= 70 ? 'A' : total >= 60 ? 'B+' : 'B';
      return {
        code: `${course?.code ?? 'SUB'}-${101 + i}`,
        subject: sub,
        credits: 5,
        internal,
        external,
        total,
        max: 100,
        grade,
      };
    });
  }, [examApp, course]);

  if (!examApp.publishedScore) return null;

  const totalCredits = subjectRows.reduce((s, r) => s + r.credits, 0);

  return (
    <ModalDialog
      title="Official Statement of Marks & Grade Card"
      subtitle={`${examApp.registrationNumber} · ${examApp.semester} · ${examApp.examSession}`}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      closeLabel="Close Marksheet"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Grade Card</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`Grade Card: ${examApp.id} · Academic Year ${formatSessionShort(examApp.sessionId)} · ABC Credits +${totalCredits}`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-[#FFFDF8] border-2 border-[#0F294A] rounded-md p-6 sm:p-8 space-y-5 shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
            <div className="flex items-center gap-3.5">
              <InstitutionLogo
                code={university?.code ?? 'SCU'}
                color={university?.brandColor ?? '#0F294A'}
                kind="university"
                size="lg"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                  National Academic Depository (NAD) · ABC Credit Linked Statement
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] mt-0.5">
                  {university?.name ?? 'State University'}
                </h2>
                <p className="text-xs text-[#475569]">
                  Statement of Marks &amp; Semester Grade Card — {examApp.semester} ({examApp.examSession})
                </p>
              </div>
            </div>
            <OfficialVerificationStamp
              label={examApp.publishedScore.resultStatus === 'Re-appear' ? 'RE-APPEAR' : 'RESULT VERIFIED'}
              sublabel={`SGPA ${examApp.publishedScore.sgpa.toFixed(2)} · GRADE ${examApp.publishedScore.grade}`}
              tone={examApp.publishedScore.resultStatus === 'Re-appear' ? 'amber' : 'emerald'}
            />
          </div>

          {/* Candidate Metadata & Portrait */}
          <div className="flex flex-col sm:flex-row gap-4 bg-white border border-[#CBD5E1] rounded-md p-4 text-xs">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="text-[#64748B]">Candidate Name: </span>
                <strong className="text-[#0F172A]">{examApp.studentName}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">Registration No.: </span>
                <strong className="font-mono text-[#0F294A]">{examApp.registrationNumber}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">12-Digit APAAR ID: </span>
                <strong className="font-mono text-[#0F294A]">{student?.apaarId ?? 'Verified'}</strong>
              </div>
              <div>
                <span className="text-[#64748B]">ABC Account ID: </span>
                <strong className="font-mono text-[#0F766E]">{student?.abcId ?? 'Synced'}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[#64748B]">Programme &amp; College: </span>
                <strong className="text-[#0F172A]">{course?.name} · {college?.name}</strong>
              </div>
            </div>
            <div className="flex items-center justify-center shrink-0">
              <StudentAvatar
                student={student}
                name={examApp.studentName}
                studentId={examApp.studentId}
                size="lg"
                shape="rounded"
              />
            </div>
          </div>

          {/* Marks Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse border border-[#CBD5E1] text-xs bg-white">
              <thead>
                <tr className="bg-[#EEF4FA] text-[#0F294A] border-b border-[#CBD5E1]">
                  <th className="py-2 px-3">Paper Code</th>
                  <th className="py-2 px-3">Subject</th>
                  <th className="py-2 px-3 text-right">Credits</th>
                  <th className="py-2 px-3 text-right">Internal (20)</th>
                  <th className="py-2 px-3 text-right">External (80)</th>
                  <th className="py-2 px-3 text-right">Total (100)</th>
                  <th className="py-2 px-3 text-right">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {subjectRows.map((row) => (
                  <tr key={row.code}>
                    <td className="py-2 px-3 font-mono text-[#475569]">{row.code}</td>
                    <td className="py-2 px-3 font-medium text-[#0F172A]">{row.subject}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.credits}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.internal}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums">{row.external}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-[#0F294A]">{row.total}</td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-[#15803D]">{row.grade}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#F8FAFC] border-t-2 border-[#0F294A]/30 font-bold text-[#0F294A]">
                  <td colSpan={2} className="py-2.5 px-3">
                    Aggregate Result: <span className="text-[#15803D]">{examApp.publishedScore.resultStatus.toUpperCase()}</span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">{totalCredits} Cr</td>
                  <td colSpan={2} className="py-2.5 px-3 text-right font-mono tabular-nums">
                    SGPA: {examApp.publishedScore.sgpa.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {examApp.publishedScore.totalMarks}/{examApp.publishedScore.maxMarks}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-[#15803D]">{examApp.publishedScore.grade}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="pt-4 border-t border-[#CBD5E1] flex flex-wrap items-end justify-between gap-3 text-[11px] text-[#475569]">
            <div className="space-y-0.5">
              <div className="font-bold text-[#0F294A]">Academic Bank of Credits (ABC) Sync Confirmed</div>
              <div className="font-mono text-[10px] text-[#64748B]">
                +{totalCredits} Credits deposited into APAAR {student?.apaarId ?? 'Registry'}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-[#0F294A]">Controller of Examinations</div>
              <div className="font-mono text-[10px] text-[#64748B]">
                Session {formatSessionShort(examApp.sessionId)} · Ref {examApp.id}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

interface DigiLockerCertificateModalProps {
  record: DigiLockerRecord;
  student: StudentProfile;
  onClose: () => void;
}

export const DigiLockerCertificateModal: React.FC<DigiLockerCertificateModalProps> = ({
  record,
  student,
  onClose,
}) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '540px' : zoom === 100 ? '660px' : zoom === 120 ? '760px' : '100%';

  return (
    <ModalDialog
      title={`DigiLocker Official Certificate — ${record.docType}`}
      subtitle={`${student.fullName} · APAAR ${student.apaarId ?? 'Verified'}`}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      closeLabel="Close Certificate"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / Save PDF</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`URI: ${record.uri} · Issued ${formatDateDDMMYYYY(record.issuedOn)}`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-[#FFFEFA] border-2 border-[#0F294A] rounded-md overflow-hidden shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          {/* Civic Accent Band */}
          <div className="grid grid-cols-3 h-1.5">
            <div className="bg-[#C2571A]" />
            <div className="bg-[#0F294A]" />
            <div className="bg-[#15803D]" />
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b-2 border-[#0F294A]/20 pb-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-lg bg-[#0F294A] text-white flex items-center justify-center shrink-0">
                  {record.docType === 'APAAR ID Card' ? (
                    <Fingerprint className="w-6 h-6 text-[#FCD34D]" />
                  ) : (
                    <Award className="w-6 h-6 text-[#FCD34D]" />
                  )}
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#0F766E]">
                    DigiLocker · National Academic Depository (NAD) Verified Credential
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] mt-0.5">{record.docType}</h2>
                  <p className="text-xs text-[#475569]">{record.issuer}</p>
                </div>
              </div>
              <OfficialVerificationStamp
                label="DIGILOCKER VERIFIED"
                sublabel={formatDateDDMMYYYY(record.issuedOn)}
                tone="emerald"
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-5 bg-white border border-[#CBD5E1] rounded-md p-4">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-[11px] text-[#64748B]">Holder Name</div>
                  <div className="font-bold text-sm text-[#0F172A] mt-0.5">{student.fullName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Father / Guardian</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5">{student.fatherName}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">12-Digit APAAR ID</div>
                  <div className="font-mono font-extrabold text-sm text-[#0F294A] mt-0.5 tabular-nums">
                    {student.apaarId ?? 'Verified'}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Academic Bank of Credits (ABC)</div>
                  <div className="font-mono font-semibold text-[#0F766E] mt-0.5">{student.abcId}</div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Date of Birth &amp; Gender</div>
                  <div className="font-mono text-[#0F172A] mt-0.5">
                    {formatDateDDMMYYYY(student.dob)} · {student.gender}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#64748B]">Reservation Category</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5">{student.category}</div>
                </div>
              </div>
              <div className="flex flex-col items-center justify-center gap-1.5 shrink-0 sm:border-l sm:border-[#E2E8F0] sm:pl-4">
                <StudentAvatar student={student} size="passport" shape="passport" />
                <div className="text-[10px] font-mono text-[#15803D] font-semibold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>eKYC Matched</span>
                </div>
              </div>
            </div>

            <div className="rounded-md bg-[#F8FAFC] border border-[#E2E8F0] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#0F294A]">Digital Verification Metadata</span>
                {record.creditsAwarded ? (
                  <span className="font-mono font-bold text-[#0F766E]">
                    +{record.creditsAwarded} ABC Credits Deposited
                  </span>
                ) : null}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[11px] text-[#475569]">
                <div>URI: {record.uri}</div>
                <div>Issued On: {formatDateDDMMYYYY(record.issuedOn)}</div>
                <div>Synced At: {formatDateTimeDDMMYYYY(record.syncedAt)}</div>
                <div>Handle: {student.digiLockerHandle ?? 'Verified Vault'}</div>
              </div>
            </div>

            <p className="text-[11px] text-[#64748B] border-t border-[#E2E8F0] pt-3">
              This digitally signed document is legally valid under the Information Technology Act, 2000 (Rule 9A, DigiLocker) and auto-verified by the State Chancellor Portal.
            </p>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

interface ReceiptModalProps {
  payment: PaymentTransaction;
  university?: University;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ payment, university, onClose }) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '480px' : zoom === 100 ? '560px' : zoom === 120 ? '640px' : '100%';

  return (
    <ModalDialog
      title="Official Fee Payment Receipt"
      subtitle={`${payment.id} · ${formatSessionShort(payment.sessionId)}`}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      closeLabel="Close Receipt"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Receipt</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`Receipt: ${payment.id} · Schedule ${payment.feeVersion ?? 'v2026.1'} (Rate-Locked)`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-white border-2 border-[#0F294A] rounded-md p-6 space-y-5 text-sm shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          <div className="flex items-start justify-between gap-3 border-b-2 border-[#0F294A]/20 pb-3.5">
            <div className="flex items-center gap-3">
              <InstitutionLogo
                code={university?.code ?? 'SCP'}
                color={university?.brandColor ?? '#0F294A'}
                kind="university"
                size="md"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#C2571A]">
                  State Chancellor Portal · Treasury Receipt
                </div>
                <div className="text-sm font-bold text-[#0F294A]">
                  {university?.name ?? 'State Higher Education Department'}
                </div>
                <div className="text-[11px] font-mono text-[#64748B]">
                  Academic Year {formatSessionShort(payment.sessionId)} · Fee Schedule {payment.feeVersion ?? 'v2026.1'}
                </div>
              </div>
            </div>
            <OfficialVerificationStamp
              label={payment.status === 'Verified' ? 'PAYMENT SETTLED' : payment.status.toUpperCase()}
              sublabel={formatDateDDMMYYYY(payment.createdAt)}
              tone={payment.status === 'Verified' ? 'emerald' : 'amber'}
            />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-4">
            <div>
              <dt className="text-[#64748B]">Transaction ID</dt>
              <dd className="font-mono font-bold text-[#0F294A] mt-0.5">{payment.id}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Gateway Reference</dt>
              <dd className="font-mono text-[#0F172A] mt-0.5">{payment.gatewayRef}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Student</dt>
              <dd className="font-bold text-[#0F172A] mt-0.5">{payment.studentName}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Payment Purpose</dt>
              <dd className="font-semibold text-[#0F172A] mt-0.5">{payment.purpose}</dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Amount Paid</dt>
              <dd className="font-mono text-base font-extrabold text-[#15803D] tabular-nums mt-0.5">
                INR {payment.amount.toLocaleString('en-IN')}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B]">Date &amp; Method</dt>
              <dd className="font-mono text-[#0F172A] mt-0.5">
                {formatDateTimeDDMMYYYY(payment.createdAt)} · {payment.method}
              </dd>
            </div>
          </dl>

          <div className="flex items-center gap-2 text-[11px] text-[#475569] bg-[#EEF4FA] border border-[#0F294A]/15 rounded px-3 py-2">
            <Lock className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
            <span>
              Rate-locked to Academic Year <strong>{formatSessionShort(payment.sessionId)}</strong> fee schedule (
              <span className="font-mono font-semibold">{payment.feeVersion ?? 'v2026.1'}</span>). Subsequent annual fee revisions do not alter this settled receipt.
            </span>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

interface ApplicationAcknowledgementModalProps {
  application: AdmissionApplication;
  student?: StudentProfile;
  university?: University;
  college?: College;
  course?: Course;
  payment?: PaymentTransaction;
  onClose: () => void;
}

const VerificationQrBlock: React.FC<{ seed: string }> = ({ seed }) => {
  const hash = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < seed.length; i += 1) {
      acc = (acc * 31 + seed.charCodeAt(i)) % 997;
    }
    return acc;
  }, [seed]);

  const cells = useMemo(
    () =>
      Array.from({ length: 121 }, (_, idx) => {
        const r = Math.floor(idx / 11);
        const c = idx % 11;
        const corner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        return corner || (r * 7 + c * 5 + hash) % 3 !== 0;
      }),
    [hash]
  );

  return (
    <div className="inline-flex flex-col items-center gap-1 p-2 rounded border border-[#CBD5E1] bg-white">
      <div className="grid grid-cols-11 gap-px bg-white" aria-hidden="true">
        {cells.map((on, i) => (
          <span key={i} className={`w-1.5 h-1.5 ${on ? 'bg-[#0F294A]' : 'bg-white'}`} />
        ))}
      </div>
      <span className="font-mono text-[9px] text-[#64748B]">VERIFY QR</span>
    </div>
  );
};

export const ApplicationAcknowledgementModal: React.FC<ApplicationAcknowledgementModalProps> = ({
  application,
  student,
  university,
  college,
  course,
  payment,
  onClose,
}) => {
  const [zoom, setZoom] = useState<ZoomLevel>(100);
  const sheetWidth = zoom === 80 ? '560px' : zoom === 100 ? '680px' : zoom === 120 ? '780px' : '100%';

  return (
    <ModalDialog
      title="Official Admission Application Acknowledgement"
      subtitle={`${application.id} · ${formatSessionShort(application.sessionId)}`}
      onClose={onClose}
      maxWidthClass="max-w-4xl"
      closeLabel="Close Acknowledgement"
      footerActions={
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / Save PDF</span>
        </button>
      }
    >
      <ZoomToolbar
        zoom={zoom}
        setZoom={setZoom}
        metaLeft={`App No: ${application.id} · Submitted ${formatDateTimeDDMMYYYY(application.submittedAt)}`}
      />
      <div className="p-4 sm:p-6 bg-[#F1F5F9] overflow-x-auto">
        <div
          className="mx-auto bg-[#FFFEFA] border-2 border-[#0F294A] rounded-md p-5 sm:p-8 space-y-5 shadow-xs transition-all"
          style={{ maxWidth: sheetWidth }}
        >
          {/* Official Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#0F294A] pb-4">
            <div className="flex items-center gap-3.5">
              <InstitutionLogo
                code={university?.code ?? 'SCP'}
                color={university?.brandColor ?? '#0F294A'}
                kind="university"
                size="lg"
              />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#C2571A]">
                  State Chancellor Portal · Common Admission Portal
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[#0F294A] leading-tight mt-0.5">
                  {university?.name ?? 'State Higher Education University'}
                </h2>
                <p className="text-xs text-[#475569] mt-0.5">
                  Application Acknowledgement Receipt — Academic Session {formatSessionShort(application.sessionId)}
                </p>
              </div>
            </div>
            <OfficialVerificationStamp
              label={application.paymentStatus === 'Verified' ? 'FEE PAID · LOCKED' : 'PROVISIONAL RECEIPT'}
              sublabel={formatDateDDMMYYYY(application.submittedAt)}
              tone={application.paymentStatus === 'Verified' ? 'emerald' : 'amber'}
            />
          </div>

          {/* Application Number + QR Banner */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-md bg-[#EEF4FA] border border-[#0F294A]/20 p-4">
            <div className="space-y-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#475569]">
                Unique Application Number
              </div>
              <div className="font-mono text-xl font-extrabold text-[#0F294A] tracking-tight">
                {application.id}
              </div>
              <div className="text-xs text-[#475569] font-mono">
                Submitted: {formatDateTimeDDMMYYYY(application.submittedAt)} · Status: {application.status.replace(/_/g, ' ').toUpperCase()}
              </div>
            </div>
            <VerificationQrBlock seed={`${application.id}-${student?.apaarId ?? application.studentId}`} />
          </div>

          {/* Candidate Details + Portrait */}
          <div className="flex flex-col sm:flex-row gap-5 border border-[#CBD5E1] rounded-md p-4 bg-white">
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[11px] text-[#64748B]">Applicant Full Name</div>
                <div className="font-bold text-sm text-[#0F172A] mt-0.5">{application.studentName}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">12-Digit APAAR / ABC ID</div>
                <div className="font-mono font-bold text-[#0F294A] mt-0.5 tabular-nums">
                  {student?.apaarId ?? 'Linked'} {student?.abcId ? `· ${student.abcId}` : ''}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Reservation Category</div>
                <div className="font-semibold text-[#0F172A] mt-0.5">{application.category}</div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Qualifying Marks &amp; Stream</div>
                <div className="font-mono font-semibold text-[#0F172A] mt-0.5 tabular-nums">
                  {application.percentageMarks.toFixed(1)}% · {application.stream}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-[11px] text-[#64748B]">Institution &amp; Programme Preference</div>
                <div className="font-semibold text-[#0F172A] mt-0.5">
                  {course?.name ?? application.allottedCourseId ?? application.preferences[0]?.courseId} ({course?.code ?? 'PRG'}) —{' '}
                  {college?.name ?? application.allottedCollegeId ?? application.preferences[0]?.collegeId}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Application Fee Payment</div>
                <div className="font-mono font-semibold text-[#15803D] mt-0.5 tabular-nums">
                  {application.paymentStatus === 'Verified'
                    ? `INR ${(payment?.amount ?? application.applicationFee ?? 500).toLocaleString('en-IN')} · Paid`
                    : application.paymentStatus}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64748B]">Payment Reference</div>
                <div className="font-mono text-[#0F172A] mt-0.5">
                  {payment?.gatewayRef ?? application.paymentTxnId ?? 'Verified via Treasury'}
                </div>
              </div>
            </div>
            <div className="flex flex-row sm:flex-col items-center justify-center gap-2 shrink-0 sm:border-l sm:border-[#E2E8F0] sm:pl-4">
              <StudentAvatar
                student={student}
                name={application.studentName}
                studentId={application.studentId}
                size="passport"
                shape="passport"
              />
              <div className="text-[10px] font-mono text-center text-[#15803D] font-semibold">
                PRE-ELIGIBILITY PASS
              </div>
            </div>
          </div>

          {/* Attached Documents Summary */}
          <div>
            <h3 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide mb-2">
              Submitted Documents Checklist ({application.documents.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              {application.documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-2 px-3 py-2 bg-white border border-[#CBD5E1] rounded">
                  <span className="font-medium text-[#0F172A] truncate">{doc.docType}</span>
                  <span className="font-mono text-[10px] text-[#15803D] shrink-0">{doc.verified}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Footer Note */}
          <div className="pt-4 border-t border-[#CBD5E1] flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-[11px] text-[#475569]">
            <p className="max-w-md leading-relaxed">
              Retain this acknowledgement receipt for institutional scrutiny, merit counselling, and final seat allotment verification.
            </p>
            <div className="sm:text-right font-mono text-[10px] text-[#64748B]">
              <div className="font-bold text-[#0F294A]">State Admission Authority</div>
              <div>Ref {application.id} · {formatDateDDMMYYYY(application.submittedAt)}</div>
            </div>
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};

