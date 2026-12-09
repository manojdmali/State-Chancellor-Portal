import React, { useEffect, useMemo, useState } from 'react';
import { BadgeCheck, Printer, Search, Eye } from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { StatusText } from '../StatusText';
import { PaginationBar } from '../PaginationBar';
import { RegistrationSlipModal } from '../student/PrintableSlips';
import { DetailRoute } from '../InnerDetailPages';
import { StudentRegistration } from '../../types/portal';
import { formatDateDDMMYYYY } from '../../utils/dateFormat';
import { StudentAvatar } from '../StudentAvatar';
import { ACADEMIC_YEAR_OPTIONS, formatSessionShort } from '../../data/annualLifecycleSeed';

interface RegistrarApprovalViewProps {
  onOpenDetail?: (route: DetailRoute) => void;
}

export const RegistrarApprovalView: React.FC<RegistrarApprovalViewProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    approveAndGenerateRegistration,
    bulkApproveRegistrations,
    selectedSessionId,
    setSelectedSessionId,
  } = usePortal();
  const [previewReg, setPreviewReg] = useState<StudentRegistration | null>(null);
  const [pendingSearch, setPendingSearch] = useState('');
  const [pendingPage, setPendingPage] = useState(1);
  const pendingPageSize = 6;
  const [selectedPendingIds, setSelectedPendingIds] = useState<Set<string>>(new Set());

  const [regSearch, setRegSearch] = useState('');
  const [regPage, setRegPage] = useState(1);
  const [regPageSize, setRegPageSize] = useState(8);

  useEffect(() => {
    setSelectedPendingIds(new Set());
    setPendingPage(1);
    setRegPage(1);
  }, [selectedSessionId]);

  const studentById = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);

  const pendingConfirmations = useMemo(() => {
    const q = pendingSearch.trim().toLowerCase();
    return state.applications.filter((a) => {
      if (a.status !== 'admission_confirmed') return false;
      if (selectedSessionId !== 'ALL' && a.sessionId !== selectedSessionId) return false;
      if (currentUser?.universityId && a.allottedUniversityId !== currentUser.universityId) return false;
      if (!q) return true;
      return a.id.toLowerCase().includes(q) || a.studentName.toLowerCase().includes(q);
    });
  }, [state.applications, currentUser, selectedSessionId, pendingSearch]);

  const safePendingPage = Math.min(pendingPage, Math.max(1, Math.ceil(pendingConfirmations.length / pendingPageSize)));
  const pagedPending = useMemo(
    () => pendingConfirmations.slice((safePendingPage - 1) * pendingPageSize, safePendingPage * pendingPageSize),
    [pendingConfirmations, safePendingPage]
  );

  const issuedRegistrations = useMemo(() => {
    const q = regSearch.trim().toLowerCase();
    return state.registrations.filter((r) => {
      if (selectedSessionId !== 'ALL' && r.sessionId !== selectedSessionId) return false;
      if (currentUser?.universityId && r.universityId !== currentUser.universityId) return false;
      if (!q) return true;
      return (
        r.registrationNumber.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.applicationId.toLowerCase().includes(q)
      );
    });
  }, [state.registrations, currentUser, selectedSessionId, regSearch]);

  const safeRegPage = Math.min(regPage, Math.max(1, Math.ceil(issuedRegistrations.length / regPageSize)));
  const pagedRegistrations = useMemo(
    () => issuedRegistrations.slice((safeRegPage - 1) * regPageSize, safeRegPage * regPageSize),
    [issuedRegistrations, safeRegPage, regPageSize]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">Registrar Sign-Off & University Registration Desk</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Verify confirmed admissions, issue collision-free University Enrolment Numbers (SRS TC-008 & TC-009), and authorize official slips.
          </p>
        </div>
        <select
          value={selectedSessionId}
          onChange={(e) => setSelectedSessionId(e.target.value)}
          aria-label="Filter registrations by Academic Year"
          className="rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 text-xs font-mono font-semibold text-[#0F294A]"
        >
          {ACADEMIC_YEAR_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.shortLabel}
            </option>
          ))}
        </select>
      </div>

      {/* Pending Sign-off Queue */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#0F294A]">Confirmed Admissions Awaiting Registration Sign-Off</h3>
            <span className="font-mono text-xs text-[#C2571A] font-semibold">{pendingConfirmations.length} Pending</span>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {selectedPendingIds.size > 0 && (
              <button
                type="button"
                onClick={() => {
                  bulkApproveRegistrations(Array.from(selectedPendingIds));
                  setSelectedPendingIds(new Set());
                }}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>Bulk Approve & Generate Reg. No. ({selectedPendingIds.size})</span>
              </button>
            )}
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pendingSearch}
                onChange={(e) => {
                  setPendingSearch(e.target.value);
                  setPendingPage(1);
                }}
                placeholder="Search pending student or ID..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-xs font-semibold text-[#475569]">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all pending admissions on page"
                    checked={pagedPending.length > 0 && pagedPending.every((a) => selectedPendingIds.has(a.id))}
                    onChange={(e) => {
                      setSelectedPendingIds((prev) => {
                        const next = new Set(prev);
                        pagedPending.forEach((a) => {
                          if (e.target.checked) next.add(a.id);
                          else next.delete(a.id);
                        });
                        return next;
                      });
                    }}
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Application & Date</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">College, Course & Subjects</th>
                <th className="py-3 px-4 text-right">Merit Score</th>
                <th className="py-3 px-4">Admission Fee</th>
                <th className="py-3 px-4 text-right">Registrar Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedPending.map((app) => {
                const col = state.colleges.find((c) => c.id === app.allottedCollegeId);
                const crs = state.courses.find((c) => c.id === app.allottedCourseId);
                const checked = selectedPendingIds.has(app.id);
                return (
                  <tr key={app.id} className={checked ? 'bg-[#EEF4FA]/60' : ''}>
                    <td className="py-3 px-4">
                      <input
                        type="checkbox"
                        aria-label={`Select ${app.id}`}
                        checked={checked}
                        onChange={() => {
                          setSelectedPendingIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(app.id)) next.delete(app.id);
                            else next.add(app.id);
                            return next;
                          });
                        }}
                        className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] cursor-pointer"
                      />
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenDetail?.({ type: 'application', applicationId: app.id })}
                        className="font-mono text-xs font-semibold text-[#0F294A] hover:underline cursor-pointer"
                      >
                        {app.id}
                      </button>
                      <div className="font-mono tabular-nums text-[11px] text-[#64748B] mt-0.5">
                        {formatDateDDMMYYYY(app.submittedAt)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar student={studentById.get(app.studentId)} fallbackName={app.studentName} size="xs" />
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenDetail?.({ type: 'student', studentId: app.studentId, focusAppId: app.id })
                            }
                            className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                          >
                            {app.studentName}
                          </button>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            {app.category} · {app.stream} · AY {formatSessionShort(app.sessionId)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {crs ? (
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                          className="font-medium text-[#0F172A] hover:text-[#0F294A] hover:underline cursor-pointer text-left"
                        >
                          {crs.name}
                        </button>
                      ) : (
                        <div className="font-medium text-[#0F172A]">Programme</div>
                      )}
                      <div className="text-[11px] text-[#64748B] mt-0.5">{col?.name}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs">{app.meritScore?.toFixed(2) ?? app.percentageMarks.toFixed(2)}</td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div className="font-mono font-semibold text-[#166534]">
                        INR {(crs?.admissionFee ?? 0).toLocaleString('en-IN')}
                      </div>
                      <StatusText status={app.paymentStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {onOpenDetail && (
                          <button
                            type="button"
                            onClick={() => onOpenDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })}
                            title="View Student Profile & Documents"
                            aria-label="View Student Profile & Documents"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => approveAndGenerateRegistration(app.id)}
                          title="Approve & Generate Registration Number"
                          className="h-8 inline-flex items-center gap-1.5 px-3 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer whitespace-nowrap"
                        >
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {pendingConfirmations.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-[#64748B]">
                    All confirmed admissions have been processed and assigned unique registration numbers.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={safePendingPage}
          totalItems={pendingConfirmations.length}
          pageSize={pendingPageSize}
          onPageChange={setPendingPage}
          itemLabel="pending admissions"
        />
      </div>

      {/* Active Enrolment Registry */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[#0F294A]">Issued University Registrations ({issuedRegistrations.length})</h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={regSearch}
              onChange={(e) => {
                setRegSearch(e.target.value);
                setRegPage(1);
              }}
              placeholder="Search reg. no., student or app ID..."
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                <th className="py-3 px-4">Registration No.</th>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Course</th>
                <th className="py-3 px-4">Issued On</th>
                <th className="py-3 px-4">Approved By</th>
                <th className="py-3 px-4 text-right">Slip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedRegistrations.map((reg) => {
                const crs = state.courses.find((c) => c.id === reg.courseId);
                return (
                  <tr key={reg.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono font-bold text-[#0F294A]">
                      <button
                        type="button"
                        onClick={() => onOpenDetail?.({ type: 'registration', registrationId: reg.id })}
                        className="hover:underline cursor-pointer"
                      >
                        {reg.registrationNumber}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">
                      <div className="flex items-center gap-2">
                        <StudentAvatar student={studentById.get(reg.studentId)} fallbackName={reg.studentName} size="xs" />
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.({ type: 'student', studentId: reg.studentId })}
                          className="hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                        >
                          {reg.studentName}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[#334155]">
                      {crs ? (
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.({ type: 'course', courseId: crs.id })}
                          className="hover:text-[#0F294A] hover:underline cursor-pointer text-left"
                        >
                          {crs.name}
                        </button>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">{formatDateDDMMYYYY(reg.issuedAt)}</td>
                    <td className="py-3 px-4 text-[#475569]">{reg.approvedBy}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {onOpenDetail && (
                          <button
                            type="button"
                            onClick={() => onOpenDetail({ type: 'registration', registrationId: reg.id })}
                            title="View Registration Details"
                            aria-label="View Registration Details"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPreviewReg(reg)}
                          title="Print Registration Slip"
                          aria-label="Print Registration Slip"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {issuedRegistrations.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-[#64748B]">
                    No registration records match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={safeRegPage}
          totalItems={issuedRegistrations.length}
          pageSize={regPageSize}
          pageSizeOptions={[8, 15, 30]}
          onPageSizeChange={setRegPageSize}
          onPageChange={setRegPage}
          itemLabel="registrations"
        />
      </div>

      {previewReg && (
        <RegistrationSlipModal
          registration={previewReg}
          student={state.students.find((s) => s.id === previewReg.studentId)}
          university={state.universities.find((u) => u.id === previewReg.universityId)}
          college={state.colleges.find((c) => c.id === previewReg.collegeId)}
          course={state.courses.find((c) => c.id === previewReg.courseId)}
          onClose={() => setPreviewReg(null)}
        />
      )}
    </div>
  );
};
