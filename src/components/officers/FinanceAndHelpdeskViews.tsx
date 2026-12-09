import React, { useEffect, useMemo, useState } from 'react';
import {
  Loader2,
  Sparkles,
  ShieldCheck,
  Send,
  AlertTriangle,
  Search,
  User,
  ExternalLink,
  Eye,
  CheckCircle2,
  FileText,
  X,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { runGrievanceTriageDecision } from '../../services/decisionsApi';
import {
  ApiErrorAlert,
  DecisionChoiceBlock,
  DecisionNoulRow,
  DecisionRubricBlock,
  StatusText,
} from '../StatusText';
import { PaginationBar } from '../PaginationBar';
import { DetailRoute } from '../InnerDetailPages';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../../utils/dateFormat';
import { StudentAvatar } from '../StudentAvatar';
import { ACADEMIC_YEAR_OPTIONS, formatSessionShort } from '../../data/annualLifecycleSeed';
import {
  DEFAULT_GRIEVANCE_SLA_POLICIES,
  NODAL_STAFF_OPTIONS,
  computeGrievanceSlaAnalytics,
  getAgeingBucket,
  getNextEscalationTier,
  getTicketAgeDays,
  getTierFromEscalationLevel,
} from '../../utils/grievanceSla';
import { GrievanceTicket } from '../../types/portal';

interface DetailNavProps {
  onOpenDetail?: (route: DetailRoute) => void;
}

export const FinanceOfficerView: React.FC<DetailNavProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    reconcilePayment,
    bulkReconcilePayments,
    simulateDuplicateCallback,
    processRefundRequest,
    selectedSessionId,
    setSelectedSessionId,
  } = usePortal();
  const [statusFilter, setStatusFilter] = useState<'All' | 'Verified' | 'Pending' | 'Failed' | 'Refunded'>('All');
  const [search, setSearch] = useState('');
  const [selectedPayIds, setSelectedPayIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [refundPage, setRefundPage] = useState(1);
  const refundPageSize = 5;

  useEffect(() => {
    setSelectedPayIds(new Set());
    setPage(1);
    setRefundPage(1);
  }, [selectedSessionId]);

  const studentById = useMemo(() => new Map(state.students.map((s) => [s.id, s])), [state.students]);

  // Strict Multi-Tenant + Academic Year Scope Enforcement (SRS TC-010)
  const scopedPayments = useMemo(() => {
    return state.payments.filter((p) => {
      if (selectedSessionId !== 'ALL' && (p.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (currentUser?.collegeId && p.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && p.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.payments, currentUser, selectedSessionId]);

  const activeFeeSchedules = useMemo(() => {
    const targetSession = selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId;
    return (state.feeSchedules ?? []).filter((f) => {
      if (f.sessionId !== targetSession) return false;
      const crs = state.courses.find((c) => c.id === f.courseId);
      if (currentUser?.collegeId && crs?.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && crs?.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.feeSchedules, state.courses, currentUser, selectedSessionId]);

  const scopedPaymentIdSet = useMemo(() => new Set(scopedPayments.map((p) => p.id)), [scopedPayments]);

  const scopedRefunds = useMemo(() => {
    return state.refunds.filter((r) => {
      if (!currentUser?.universityId && !currentUser?.collegeId) return true;
      return scopedPaymentIdSet.has(r.paymentId);
    });
  }, [state.refunds, currentUser, scopedPaymentIdSet]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedPayments.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.gatewayRef.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.purpose.toLowerCase().includes(q)
      );
    });
  }, [scopedPayments, statusFilter, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredPayments.length / pageSize)));
  const pagedPayments = useMemo(
    () => filteredPayments.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredPayments, safePage, pageSize]
  );

  const safeRefundPage = Math.min(refundPage, Math.max(1, Math.ceil(scopedRefunds.length / refundPageSize)));
  const pagedRefunds = useMemo(
    () => scopedRefunds.slice((safeRefundPage - 1) * refundPageSize, safeRefundPage * refundPageSize),
    [scopedRefunds, safeRefundPage]
  );

  const totals = useMemo(() => {
    const verified = scopedPayments.filter((p) => p.status === 'Verified').reduce((s, p) => s + p.amount, 0);
    const pending = scopedPayments.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.amount, 0);
    const duplicatesBlocked = scopedPayments.reduce((s, p) => s + p.duplicateAttemptsBlocked, 0);
    return { verified, pending, duplicatesBlocked };
  }, [scopedPayments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">Finance Officer — Fee Reconciliation, Idempotency & Refunds</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Server-verified payment ledger, rate-locked annual fee versions, duplicate callback protection (SRS TC-006), and student refund approvals.
          </p>
        </div>
        <select
          value={selectedSessionId}
          onChange={(e) => setSelectedSessionId(e.target.value)}
          aria-label="Filter fee ledger by Academic Year"
          className="rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-2 text-xs font-mono font-semibold text-[#0F294A]"
        >
          {ACADEMIC_YEAR_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.shortLabel}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#475569]">Verified Fee Collection</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
            INR {totals.verified.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#475569]">Pending Gateway Reconciliation</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#B45309]">
            INR {totals.pending.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-4">
          <div className="text-xs text-[#475569]">Duplicate Callbacks Blocked (TC-006)</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">{totals.duplicatesBlocked}</div>
        </div>
      </div>

      {/* Transaction Ledger */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-sm font-bold text-[#0F294A]">Gateway Transaction & Reconciliation Ledger ({filteredPayments.length})</h3>
            {selectedPayIds.size > 0 && (
              <button
                type="button"
                onClick={() => {
                  bulkReconcilePayments(Array.from(selectedPayIds), 'Verified');
                  setSelectedPayIds(new Set());
                }}
                className="min-h-[34px] px-3 py-1 text-xs font-bold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
              >
                Bulk Verify Selected ({selectedPayIds.size})
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search txn, ref, student..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded bg-[#EEF2F6] overflow-x-auto max-w-full">
              {(['All', 'Verified', 'Pending', 'Failed', 'Refunded'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setStatusFilter(s);
                    setPage(1);
                  }}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === s ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all pending transactions on page"
                    checked={
                      pagedPayments.some((p) => p.status === 'Pending') &&
                      pagedPayments.filter((p) => p.status === 'Pending').every((p) => selectedPayIds.has(p.id))
                    }
                    onChange={(e) => {
                      setSelectedPayIds((prev) => {
                        const next = new Set(prev);
                        pagedPayments
                          .filter((p) => p.status === 'Pending')
                          .forEach((p) => {
                            if (e.target.checked) next.add(p.id);
                            else next.delete(p.id);
                          });
                        return next;
                      });
                    }}
                    className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] cursor-pointer"
                  />
                </th>
                <th className="py-3 px-4">Transaction & Date</th>
                <th className="py-3 px-4">Student & Purpose</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Dup. Blocked</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Reconciliation Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedPayments.map((pay) => (
                <tr key={pay.id} className={selectedPayIds.has(pay.id) ? 'bg-[#EEF4FA]/60' : ''}>
                  <td className="py-3 px-4">
                    <input
                      type="checkbox"
                      disabled={pay.status !== 'Pending'}
                      checked={selectedPayIds.has(pay.id)}
                      onChange={() => {
                        setSelectedPayIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(pay.id)) next.delete(pay.id);
                          else next.add(pay.id);
                          return next;
                        });
                      }}
                      aria-label={`Select payment ${pay.id}`}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] disabled:opacity-30 cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenDetail?.({ type: 'payment', paymentId: pay.id })}
                      className="font-mono font-semibold text-[#0F294A] hover:underline cursor-pointer"
                    >
                      {pay.id}
                    </button>
                    <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                      {pay.gatewayRef} · {formatDateDDMMYYYY(pay.createdAt)}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <StudentAvatar student={studentById.get(pay.studentId)} fallbackName={pay.studentName} size="xs" />
                      <div>
                        <button
                          type="button"
                          onClick={() => onOpenDetail?.({ type: 'student', studentId: pay.studentId })}
                          className="font-semibold text-[13px] text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                        >
                          {pay.studentName}
                        </button>
                        <div className="text-[11px] text-[#64748B] mt-0.5">
                          {pay.purpose} · {pay.method}
                          {pay.feeVersion && (
                            <span className="ml-1.5 font-mono text-[#0F294A] font-semibold">
                              · {pay.feeVersion} (Rate Locked)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#166534]">
                    <div>INR {pay.amount.toLocaleString('en-IN')}</div>
                    <div className="text-[10px] font-normal text-[#64748B]">
                      AY {formatSessionShort(pay.sessionId ?? 'SES-2026-27')}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">{pay.duplicateAttemptsBlocked}</td>
                  <td className="py-3.5 px-4"><StatusText status={pay.status} /></td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {onOpenDetail && (
                        <button
                          type="button"
                          onClick={() => onOpenDetail({ type: 'payment', paymentId: pay.id })}
                          title="View Payment Receipt & Details"
                          aria-label="View Payment Receipt & Details"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {pay.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => reconcilePayment(pay.id, 'Verified')}
                          title="Verify Gateway Settlement"
                          aria-label="Verify Gateway Settlement"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => simulateDuplicateCallback(pay.id)}
                        title="Test Gateway Idempotency (Simulate Duplicate Callback)"
                        aria-label="Test Gateway Idempotency"
                        className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#EEF4FA] hover:text-[#0F294A] transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <PaginationBar
          currentPage={safePage}
          totalItems={filteredPayments.length}
          pageSize={pageSize}
          pageSizeOptions={[10, 20, 50]}
          onPageSizeChange={setPageSize}
          onPageChange={setPage}
          itemLabel="transactions"
        />
      </div>

      {/* Refund Approval Queue */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E2E8F0]">
          <h3 className="text-sm font-bold text-[#0F294A]">Refund Requests & Exception Queue ({scopedRefunds.length})</h3>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {pagedRefunds.map((ref) => (
            <div key={ref.id} className="p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="space-y-0.5 max-w-2xl">
                <div className="font-mono font-semibold text-[#0F294A]">
                  {ref.id} ·{' '}
                  <button
                    type="button"
                    onClick={() => onOpenDetail?.({ type: 'payment', paymentId: ref.paymentId })}
                    className="hover:underline cursor-pointer"
                  >
                    Payment {ref.paymentId}
                  </button>{' '}
                  · INR {ref.amount.toLocaleString('en-IN')} · {formatDateDDMMYYYY(ref.requestedAt)}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenDetail?.({ type: 'student', studentId: ref.studentId })}
                  className="font-semibold text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer"
                >
                  {ref.studentName}
                </button>
                <p className="text-[#475569]">{ref.reason}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusText status={ref.status} />
                {ref.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => processRefundRequest(ref.id, 'Processed')}
                      className="px-3 py-1.5 font-semibold text-white bg-[#0F294A] rounded cursor-pointer"
                    >
                      Approve & Refund
                    </button>
                    <button
                      type="button"
                      onClick={() => processRefundRequest(ref.id, 'Rejected')}
                      className="px-3 py-1.5 font-semibold text-[#B91C1C] border border-[#FCA5A5] rounded cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        <PaginationBar
          currentPage={safeRefundPage}
          totalItems={scopedRefunds.length}
          pageSize={refundPageSize}
          onPageChange={setRefundPage}
          itemLabel="refund requests"
        />
      </div>

      {/* Year-Wise Versioned Fee Schedule Quick Reference */}
      {activeFeeSchedules.length > 0 && (
        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F294A]">
                Active Annual Fee Schedule Reference · AY{' '}
                {formatSessionShort(selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId)}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Past payments remain permanently rate-locked to their original academic year schedule version.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0F294A]">
              {activeFeeSchedules.length} Programmes Configured
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-white">
                  <th className="py-2.5 px-4 font-semibold">Programme</th>
                  <th className="py-2.5 px-4 font-semibold">Version</th>
                  <th className="py-2.5 px-4 font-semibold text-right">App Fee</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Tuition</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Admission</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Exam</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Dev. Fee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {activeFeeSchedules.slice(0, 6).map((fs) => {
                  const crs = state.courses.find((c) => c.id === fs.courseId);
                  return (
                    <tr key={fs.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4 font-semibold text-[#0F172A]">{crs?.name ?? fs.courseId}</td>
                      <td className="py-2.5 px-4 font-mono text-[#0F294A] font-semibold">{fs.version}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">INR {fs.applicationFee.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">INR {fs.tuitionFee.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                        INR {fs.admissionFee.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">INR {fs.examFee.toLocaleString('en-IN')}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">INR {fs.developmentFee.toLocaleString('en-IN')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export const HelpdeskOperatorView: React.FC<DetailNavProps> = ({ onOpenDetail }) => {
  const {
    state,
    currentUser,
    selectedSessionId,
    setSelectedSessionId,
    updateGrievanceTicket,
    escalateGrievanceTicket,
    autoEscalateOverdueGrievances,
    updateGrievanceSlaPolicy,
    bulkUpdateGrievances,
    saveGrievanceDecisionReport,
    notify,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<'queue' | 'analytics' | 'sla_config'>('queue');
  const [analyticsDim, setAnalyticsDim] = useState<'university' | 'college' | 'category'>('university');
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | GrievanceTicket['status']>('All');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Drawer action state
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [assigneeName, setAssigneeName] = useState(NODAL_STAFF_OPTIONS[0]);
  const [escalateReason, setEscalateReason] = useState('');
  const [resolutionProofRef, setResolutionProofRef] = useState('');
  const [resolutionSummary, setResolutionSummary] = useState('');
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const slaPolicies = state.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;

  // Strict Multi-Tenant + Academic Year Scope Enforcement (SRS TC-010)
  const scopedGrievances = useMemo(() => {
    return state.grievances.filter((g) => {
      if (selectedSessionId !== 'ALL' && (g.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (currentUser?.collegeId && g.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && g.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.grievances, currentUser, selectedSessionId]);

  const analytics = useMemo(
    () => computeGrievanceSlaAnalytics(scopedGrievances, state.universities, state.colleges, slaPolicies),
    [scopedGrievances, state.universities, state.colleges, slaPolicies]
  );

  const filteredGrievances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedGrievances.filter((g) => {
      if (statusFilter !== 'All' && g.status !== statusFilter) return false;
      if (
        urgentOnly &&
        g.status !== 'Escalated' &&
        !(g.status !== 'Resolved' && g.status !== 'Closed' && g.slaHoursRemaining <= 12)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        g.id.toLowerCase().includes(q) ||
        g.studentName.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.assignedQueue.toLowerCase().includes(q) ||
        (g.assignedToName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [scopedGrievances, search, statusFilter, urgentOnly]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredGrievances.length / pageSize)));
  const pagedGrievances = useMemo(
    () => filteredGrievances.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredGrievances, safePage, pageSize]
  );

  const activeTicket = useMemo(
    () => (drawerTicketId ? scopedGrievances.find((g) => g.id === drawerTicketId) ?? null : null),
    [scopedGrievances, drawerTicketId]
  );

  const activeIndex = useMemo(
    () => (activeTicket ? filteredGrievances.findIndex((g) => g.id === activeTicket.id) : -1),
    [filteredGrievances, activeTicket]
  );

  useEffect(() => {
    setReplyText('');
    setIsInternalNote(false);
    setEscalateReason('');
    setResolutionProofRef(activeTicket?.resolutionProofRef ?? '');
    setResolutionSummary(activeTicket?.resolutionSummary ?? '');
    setAssigneeName(activeTicket?.assignedToName ?? NODAL_STAFF_OPTIONS[0]);
    setApiError(null);
  }, [activeTicket?.id]);

  useEffect(() => {
    if (!drawerTicketId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerTicketId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerTicketId]);

  const handleRunGrievanceTriage = async () => {
    if (!activeTicket) return;
    setApiError(null);
    setEvaluatingId(activeTicket.id);
    try {
      const uni = state.universities.find((u) => u.id === activeTicket.universityId);
      const col = state.colleges.find((c) => c.id === activeTicket.collegeId);
      const report = await runGrievanceTriageDecision({
        ticket: {
          ...activeTicket,
          universityName: uni?.name ?? 'State University',
          collegeName: col?.name ?? 'Participating College',
        },
      });
      saveGrievanceDecisionReport(activeTicket.id, report);
      notify(`Calibrated auto-routing & SLA urgency triage completed for ${activeTicket.id}.`, 'success');
    } catch (err) {
      setApiError((err as Error).message);
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleApplyTriageRecommendation = () => {
    if (!activeTicket?.decisionReport) return;
    const { target_queue, sla_urgency_rubric, requires_immediate_escalation } = activeTicket.decisionReport.answers;
    const score = sla_urgency_rubric?.score ?? 1;
    const priority = score >= 2.3 ? 'Critical' : score >= 1.5 ? 'High' : score >= 0.8 ? 'Medium' : 'Low';
    const escalate = (requires_immediate_escalation?.noul ?? 0) >= 0.65;

    updateGrievanceTicket(
      activeTicket.id,
      {
        assignedQueue: target_queue?.choice ?? activeTicket.assignedQueue,
        priority,
        status: escalate ? 'Escalated' : 'In Progress',
      },
      `Applied calibrated triage routing to ${target_queue?.choice?.replace(/_/g, ' ') ?? activeTicket.assignedQueue} (Priority: ${priority}).`,
      false
    );
  };

  const allOnPageSelected =
    pagedGrievances.length > 0 && pagedGrievances.every((t) => selectedTicketIds.has(t.id));

  const breakdownRows =
    analyticsDim === 'university'
      ? analytics.byUniversity
      : analyticsDim === 'college'
        ? analytics.byCollege
        : analytics.byCategory;

  return (
    <div className="space-y-6">
      {/* Header + Academic Year + Auto-Escalate Control */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A]">Helpdesk &amp; Multi-Tier Grievance SLA Engine</h2>
          <p className="text-xs text-[#475569] mt-0.5">
            College → University → State Chancellor escalation routing, internal vs. public officer replies, nodal staff assignment, and live SLA ageing analytics.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSessionId}
            onChange={(e) => {
              setSelectedSessionId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter grievances by Academic Year"
            className="min-h-[38px] rounded-md border border-[#CBD5E1] bg-[#EEF4FA] px-3 py-1.5 text-xs font-mono font-semibold text-[#0F294A]"
          >
            {ACADEMIC_YEAR_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.shortLabel}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => autoEscalateOverdueGrievances()}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#C2571A] hover:bg-[#9E4312] text-white text-xs font-semibold cursor-pointer"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Auto-Escalate Overdue SLA</span>
          </button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
        {(
          [
            { id: 'queue', label: `Ticket Queue (${scopedGrievances.length})` },
            { id: 'analytics', label: 'SLA & Ageing Analytics' },
            { id: 'sla_config', label: 'SLA Policy Config' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#0F294A] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#475569] hover:text-[#0F294A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: TICKET QUEUE */}
      {activeTab === 'queue' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setUrgentOnly(false);
                setPage(1);
              }}
              className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                statusFilter === 'All' && !urgentOnly
                  ? 'border-[#0F294A] bg-[#EEF4FA]/60'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-xs text-[#475569]">Total Tickets · SLA {analytics.slaCompliancePct}%</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">{analytics.total}</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('In Progress');
                setUrgentOnly(false);
                setPage(1);
              }}
              className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                statusFilter === 'In Progress' && !urgentOnly
                  ? 'border-[#C2571A] bg-[#FFF7ED]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-xs text-[#475569]">Active / Open Queue</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#C2571A]">{analytics.active}</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setUrgentOnly(true);
                setPage(1);
              }}
              className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                urgentOnly
                  ? 'border-[#B91C1C] bg-[#FEF2F2]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-xs text-[#475569]">Escalated / Overdue</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#B91C1C]">
                {analytics.escalated}
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('Resolved');
                setUrgentOnly(false);
                setPage(1);
              }}
              className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                statusFilter === 'Resolved' && !urgentOnly
                  ? 'border-[#15803D] bg-[#F0FDF4]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
              }`}
            >
              <div className="text-xs text-[#475569]">
                Resolved / Closed · Avg {analytics.avgResolutionDays.toFixed(1)}d
              </div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">
                {analytics.resolvedOrClosed}
              </div>
            </button>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-sm font-bold text-[#0F294A]">
                  Student Grievance Queue ({filteredGrievances.length})
                </h3>
                {selectedTicketIds.size > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        bulkUpdateGrievances(
                          Array.from(selectedTicketIds),
                          { status: 'Resolved' },
                          'Batch resolved from Helpdesk SLA Console.'
                        );
                        setSelectedTicketIds(new Set());
                      }}
                      className="min-h-[34px] px-3 py-1 text-xs font-bold text-white bg-[#15803D] rounded hover:bg-[#166534] cursor-pointer"
                    >
                      Resolve ({selectedTicketIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        selectedTicketIds.forEach((id) =>
                          escalateGrievanceTicket(id, 'Bulk escalated to next authority tier for SLA review.')
                        );
                        setSelectedTicketIds(new Set());
                      }}
                      className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      Escalate Next Tier ({selectedTicketIds.size})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTicketIds(new Set())}
                      className="text-xs text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search ticket, student, staff..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as 'All' | GrievanceTicket['status']);
                    setUrgentOnly(false);
                    setPage(1);
                  }}
                  aria-label="Filter tickets by status"
                  className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F294A]"
                >
                  {(
                    [
                      'All',
                      'Submitted',
                      'Assigned',
                      'Open',
                      'In Progress',
                      'Escalated',
                      'Resolved',
                      'Closed',
                      'Reopened',
                    ] as const
                  ).map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all tickets on page"
                        checked={allOnPageSelected}
                        onChange={(e) => {
                          setSelectedTicketIds((prev) => {
                            const next = new Set(prev);
                            pagedGrievances.forEach((t) => {
                              if (e.target.checked) next.add(t.id);
                              else next.delete(t.id);
                            });
                            return next;
                          });
                        }}
                        className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] cursor-pointer"
                      />
                    </th>
                    <th className="py-3 px-4">Ticket &amp; Logged On</th>
                    <th className="py-3 px-4">Subject &amp; Category</th>
                    <th className="py-3 px-4">Student &amp; Authority Tier</th>
                    <th className="py-3 px-4">Ageing &amp; SLA Due</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {pagedGrievances.map((tkt) => {
                    const isSelected = selectedTicketIds.has(tkt.id);
                    const isActive = drawerTicketId === tkt.id;
                    const tier = getTierFromEscalationLevel(tkt.escalationLevel);
                    const ageDays = getTicketAgeDays(tkt);
                    const bucket = getAgeingBucket(ageDays);
                    const slaCritical =
                      tkt.status !== 'Resolved' &&
                      tkt.status !== 'Closed' &&
                      (tkt.slaHoursRemaining <= 12 || bucket === '15+ Days Overdue');
                    return (
                      <tr
                        key={tkt.id}
                        className={isActive ? 'bg-[#EEF4FA]' : isSelected ? 'bg-[#EEF4FA]/50' : 'hover:bg-[#F8FAFC]'}
                      >
                        <td className="py-3.5 px-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedTicketIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(tkt.id)) next.delete(tkt.id);
                                else next.add(tkt.id);
                                return next;
                              });
                            }}
                            aria-label={`Select ticket ${tkt.id}`}
                            className="h-4 w-4 rounded border-[#CBD5E1] accent-[#0F294A] cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setDrawerTicketId(tkt.id)}
                            className="font-mono font-bold text-[#0F294A] hover:underline cursor-pointer"
                          >
                            {tkt.id}
                          </button>
                          <div className="font-mono tabular-nums text-[11px] text-[#64748B] mt-0.5">
                            {formatDateDDMMYYYY(tkt.createdAt)} · {formatSessionShort(tkt.sessionId ?? 'SES-2026-27')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-xs">
                          <button
                            type="button"
                            onClick={() => setDrawerTicketId(tkt.id)}
                            className="font-semibold text-[13px] text-[#0F172A] hover:text-[#0F294A] hover:underline text-left line-clamp-1 cursor-pointer"
                          >
                            {tkt.subject}
                          </button>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            {tkt.category} · {tkt.priority}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenDetail?.({ type: 'student', studentId: tkt.studentId })}
                            className="font-semibold text-[#0F172A] hover:text-[#C2571A] hover:underline text-left cursor-pointer"
                          >
                            {tkt.studentName}
                          </button>
                          <div className="text-[11px] text-[#64748B] mt-0.5">
                            <span className="font-semibold text-[#0F294A]">{tier}</span>
                            {tkt.assignedToName ? ` · ${tkt.assignedToName.split('(')[0].trim()}` : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className={`font-mono text-[11px] font-semibold ${slaCritical ? 'text-[#B91C1C]' : 'text-[#0F172A]'}`}>
                            {ageDays.toFixed(1)}d · {bucket}
                          </div>
                          <div className="font-mono tabular-nums text-[11px] text-[#64748B] mt-0.5">
                            Due {formatDateDDMMYYYY(tkt.slaDeadline)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusText status={tkt.status} />
                          {tkt.studentFeedback && (
                            <div className="font-mono text-[10px] text-[#15803D] font-semibold mt-0.5">
                              Rated {tkt.studentFeedback.rating}/5 ★
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDrawerTicketId(tkt.id)}
                              title="Inspect & Take Action (Side Drawer)"
                              aria-label="Inspect & Take Action"
                              className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] text-[#0F294A] hover:bg-[#0F294A] hover:text-white transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {onOpenDetail && (
                              <button
                                type="button"
                                onClick={() => onOpenDetail({ type: 'grievance', grievanceId: tkt.id })}
                                title="Open Full Case Page"
                                aria-label="Open Full Case Page"
                                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#EEF4FA] hover:text-[#0F294A] transition-colors cursor-pointer"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {tkt.status !== 'Resolved' && tkt.status !== 'Closed' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateGrievanceTicket(
                                    tkt.id,
                                    { status: 'Resolved', resolutionProofRef: `ORD-${tkt.id.slice(-4)}` },
                                    'Issue verified and resolved within SLA.',
                                    false
                                  )
                                }
                                title="Mark Ticket Resolved"
                                aria-label="Mark Ticket Resolved"
                                className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredGrievances.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-xs text-[#64748B]">
                        No grievance tickets match your current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar
              currentPage={safePage}
              totalItems={filteredGrievances.length}
              pageSize={pageSize}
              pageSizeOptions={[10, 20, 50]}
              onPageSizeChange={setPageSize}
              onPageChange={setPage}
              itemLabel="tickets"
            />
          </div>
        </>
      )}

      {/* TAB 2: SLA & AGEING ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          {/* 4 Ageing Buckets */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { label: '0–3 Days (Within College SLA)', key: '0–3 Days' as const, tone: 'text-[#15803D]' },
                { label: '4–7 Days (University Window)', key: '4–7 Days' as const, tone: 'text-[#0F294A]' },
                { label: '8–15 Days (State Review)', key: '8–15 Days' as const, tone: 'text-[#B45309]' },
                { label: '15+ Days Overdue', key: '15+ Days Overdue' as const, tone: 'text-[#B91C1C]' },
              ] as const
            ).map((b) => (
              <div key={b.key} className="rounded-lg border border-[#E2E8F0] bg-white p-4">
                <div className="text-xs text-[#475569]">{b.label}</div>
                <div className={`mt-1 text-2xl font-bold font-mono tabular-nums ${b.tone}`}>
                  {analytics.ageingBuckets[b.key]}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#0F294A]">
                  SLA Compliance &amp; Ageing Breakdown ({formatSessionShort(selectedSessionId)})
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Overall SLA Compliance: <strong className="font-mono text-[#15803D]">{analytics.slaCompliancePct}%</strong> · Avg Resolution: <strong className="font-mono">{analytics.avgResolutionDays.toFixed(1)} days</strong> · Satisfaction: <strong className="font-mono">{analytics.avgSatisfactionRating ? `${analytics.avgSatisfactionRating}/5 ★` : 'N/A'}</strong>
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded bg-[#EEF2F6]">
                {(
                  [
                    { id: 'university', label: 'By University' },
                    { id: 'college', label: 'By College' },
                    { id: 'category', label: 'By Category' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setAnalyticsDim(d.id)}
                    className={`min-h-[30px] px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                      analyticsDim === d.id ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                    <th className="py-3 px-4">Entity / Category</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">0–3d</th>
                    <th className="py-3 px-4 text-right">4–7d</th>
                    <th className="py-3 px-4 text-right">8–15d</th>
                    <th className="py-3 px-4 text-right">15+ Overdue</th>
                    <th className="py-3 px-4 text-right">Escalated</th>
                    <th className="py-3 px-4 text-right">SLA %</th>
                    <th className="py-3 px-4 text-right">Avg Days</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {breakdownRows.map((row) => (
                    <tr key={row.key} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#0F294A]">{row.label}</div>
                        <div className="text-[11px] text-[#64748B]">{row.subtitle}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold tabular-nums">{row.total}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#15803D]">{row.bucket0to3}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.bucket4to7}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#B45309]">{row.bucket8to15}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#B91C1C]">{row.bucket15Plus}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#C2571A]">{row.escalated}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#15803D]">
                        {row.slaCompliancePct}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{row.avgResolutionDays.toFixed(1)}d</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONFIGURABLE CATEGORY-WISE SLA POLICIES */}
      {activeTab === 'sla_config' && (
        <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
            <h3 className="text-sm font-bold text-[#0F294A]">Configurable Category-Wise SLA Timelines</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Define resolution days per tier before automatic escalation triggers (Default: 3 days College → 7 days University → 15 days State Chancellor).
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-white border-b border-[#E2E8F0] text-[#475569] font-semibold">
                  <th className="py-3 px-4">Grievance Category</th>
                  <th className="py-3 px-4">Default Routing Queue</th>
                  <th className="py-3 px-4 text-right">Tier 0 · College (Days)</th>
                  <th className="py-3 px-4 text-right">Tier 1 · University (Days)</th>
                  <th className="py-3 px-4 text-right">Tier 2 · State Chancellor (Days)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {slaPolicies.map((pol) => (
                  <tr key={pol.category} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-semibold text-[#0F294A]">{pol.category}</td>
                    <td className="py-3 px-4 font-mono text-[#64748B]">{pol.defaultQueue}</td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={pol.collegeDays}
                        onChange={(e) =>
                          updateGrievanceSlaPolicy(pol.category, {
                            collegeDays: Math.max(1, Number(e.target.value) || 3),
                          })
                        }
                        aria-label={`${pol.category} College SLA days`}
                        className="w-20 text-right font-mono rounded border border-[#CBD5E1] px-2 py-1"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        min={1}
                        max={45}
                        value={pol.universityDays}
                        onChange={(e) =>
                          updateGrievanceSlaPolicy(pol.category, {
                            universityDays: Math.max(1, Number(e.target.value) || 7),
                          })
                        }
                        aria-label={`${pol.category} University SLA days`}
                        className="w-20 text-right font-mono rounded border border-[#CBD5E1] px-2 py-1"
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={pol.stateDays}
                        onChange={(e) =>
                          updateGrievanceSlaPolicy(pol.category, {
                            stateDays: Math.max(1, Number(e.target.value) || 15),
                          })
                        }
                        aria-label={`${pol.category} State SLA days`}
                        className="w-20 text-right font-mono rounded border border-[#CBD5E1] px-2 py-1"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Spacious Slide-Over Grievance Action Drawer */}
      {activeTicket && (() => {
        const currentTier = getTierFromEscalationLevel(activeTicket.escalationLevel);
        const nextTier = getNextEscalationTier(activeTicket.escalationLevel);
        return (
          <div className="fixed inset-0 z-50 flex justify-end">
            <div
              className="fixed inset-0 bg-[#0F172A]/40 backdrop-blur-[1px]"
              onClick={() => setDrawerTicketId(null)}
              aria-hidden="true"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label={`Grievance Ticket ${activeTicket.id}`}
              className="relative z-10 w-full max-w-2xl bg-white h-full flex flex-col border-l border-[#CBD5E1] shadow-2xl"
            >
              {/* Sticky Drawer Header */}
              <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#64748B]">
                    <span className="font-bold text-[#0F294A]">{activeTicket.id}</span>
                    <span>·</span>
                    <span>{activeTicket.category}</span>
                    <span>·</span>
                    <span className="font-sans font-semibold text-[#0F294A]">{currentTier} Tier</span>
                    <StatusText status={activeTicket.status} />
                  </div>
                  <h3 className="text-base font-bold text-[#0F294A] mt-1 line-clamp-2">{activeTicket.subject}</h3>
                  <div className="text-xs text-[#475569] mt-0.5">
                    Student: <strong>{activeTicket.studentName}</strong> · Assigned:{' '}
                    <span className="font-medium">{activeTicket.assignedToName ?? activeTicket.assignedQueue}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => {
                      if (activeIndex > 0) setDrawerTicketId(filteredGrievances[activeIndex - 1].id);
                    }}
                    title="Previous Ticket"
                    aria-label="Previous Ticket"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= filteredGrievances.length - 1}
                    onClick={() => {
                      if (activeIndex >= 0 && activeIndex < filteredGrievances.length - 1) {
                        setDrawerTicketId(filteredGrievances[activeIndex + 1].id);
                      }
                    }}
                    title="Next Ticket"
                    aria-label="Next Ticket"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  {onOpenDetail && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerTicketId(null);
                        onOpenDetail({ type: 'grievance', grievanceId: activeTicket.id });
                      }}
                      title="Open Full Case Page"
                      className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Full Page</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDrawerTicketId(null)}
                    title="Close Drawer"
                    aria-label="Close Drawer"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#FEF2F2] hover:text-[#B91C1C] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Drawer Body */}
              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Metadata Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-md border border-[#F59E0B]/40 bg-[#FFFBEB]">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#92400E]">SLA Due &amp; Age</div>
                    <div className="font-mono tabular-nums font-bold text-[#0F172A] mt-0.5">
                      {formatDateDDMMYYYY(activeTicket.slaDeadline)} · {getTicketAgeDays(activeTicket).toFixed(1)}d
                    </div>
                  </div>
                  <div className="p-3 rounded-md border border-[#0F294A]/20 bg-[#EEF4FA]">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F294A]">Authority Tier</div>
                    <div className="font-semibold text-[#0F172A] mt-0.5">
                      {currentTier} (Level {activeTicket.escalationLevel ?? 0})
                    </div>
                  </div>
                  <div className="p-3 rounded-md border border-[#CBD5E1] bg-[#F8FAFC]">
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#475569]">Logged On</div>
                    <div className="font-mono tabular-nums font-semibold text-[#0F172A] mt-0.5">
                      {formatDateDDMMYYYY(activeTicket.createdAt)}
                    </div>
                  </div>
                </div>

                <div className="text-sm text-[#334155] leading-relaxed bg-[#F8FAFC] p-4 rounded-md border border-[#E2E8F0]">
                  {activeTicket.description}
                  {activeTicket.attachmentName && (
                    <div className="mt-2 pt-2 border-t border-[#E2E8F0] text-xs font-mono text-[#0F294A]">
                      Attachment: {activeTicket.attachmentName}
                    </div>
                  )}
                </div>

                {/* Nodal Staff / Committee Assignment */}
                <div className="rounded-md border border-[#E2E8F0] bg-white p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#0F294A]">Assign Nodal Officer / Grievance Committee</div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={assigneeName}
                      onChange={(e) => setAssigneeName(e.target.value)}
                      className="flex-1 min-w-[200px] rounded border border-[#CBD5E1] px-2.5 py-2 text-xs bg-white"
                    >
                      {NODAL_STAFF_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateGrievanceTicket(
                          activeTicket.id,
                          {
                            assignedToName: assigneeName,
                            status: activeTicket.status === 'Submitted' || activeTicket.status === 'Open' ? 'Assigned' : activeTicket.status,
                          },
                          `Assigned to ${assigneeName} for verification and redressal.`,
                          false
                        )
                      }
                      className="px-3.5 py-2 rounded bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163A66] cursor-pointer"
                    >
                      Assign Staff
                    </button>
                  </div>
                </div>

                {/* Multi-Tier Escalation Controls & Trail */}
                <div className="rounded-md border border-[#FECACA] bg-[#FEF2F2]/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-[#991B1B]">
                      Escalation Ladder: College → University → State Chancellor
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#991B1B]">Current: {currentTier}</span>
                  </div>
                  {(activeTicket.escalationHistory?.length ?? 0) > 0 && (
                    <div className="space-y-1.5 text-[11px]">
                      {activeTicket.escalationHistory?.map((h, i) => (
                        <div key={i} className="bg-white border border-[#FECACA] rounded px-3 py-1.5 text-[#334155]">
                          <strong className="text-[#991B1B]">
                            {h.fromTier} → {h.toTier}
                          </strong>{' '}
                          ({formatDateDDMMYYYY(h.escalatedAt)} · {h.auto ? 'Auto SLA' : h.escalatedBy}): {h.reason}
                        </div>
                      ))}
                    </div>
                  )}
                  {nextTier ? (
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={escalateReason}
                        onChange={(e) => setEscalateReason(e.target.value)}
                        placeholder={`Reason to escalate to ${nextTier.tier}...`}
                        className="flex-1 min-w-[200px] rounded border border-[#FCA5A5] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          escalateGrievanceTicket(
                            activeTicket.id,
                            escalateReason.trim() || `Manual escalation to ${nextTier.tier} Authority for SLA action.`
                          );
                          setEscalateReason('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#B91C1C] text-white text-xs font-semibold hover:bg-[#991B1B] cursor-pointer"
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Escalate to {nextTier.tier}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="text-[11px] font-semibold text-[#991B1B]">
                      Ticket is at apex State Chancellor escalation tier.
                    </div>
                  )}
                </div>

                {/* Calibrated Triage */}
                <div className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#0F294A] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-[#C2571A]" />
                        <span>Calibrated Grievance Auto-Routing &amp; SLA Priority Check</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={evaluatingId === activeTicket.id}
                      onClick={handleRunGrievanceTriage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      {evaluatingId === activeTicket.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Scoring...</span>
                        </>
                      ) : (
                        <span>Run Auto-Route Check</span>
                      )}
                    </button>
                  </div>
                  {apiError && <ApiErrorAlert error={apiError} onDismiss={() => setApiError(null)} />}
                  {activeTicket.decisionReport && (
                    <div className="pt-2 border-t border-[#CBD5E1] bg-white rounded p-3.5 space-y-2">
                      <DecisionChoiceBlock
                        label="Recommended Target Queue"
                        answer={activeTicket.decisionReport.answers.target_queue}
                      />
                      <DecisionRubricBlock
                        label="SLA Urgency & Impact Rubric"
                        answer={activeTicket.decisionReport.answers.sla_urgency_rubric}
                        scaleMax={activeTicket.decisionReport.rubricScaleMax}
                        invertTone
                      />
                      <DecisionNoulRow
                        label="Immediate Supervisor Escalation Required"
                        answer={activeTicket.decisionReport.answers.requires_immediate_escalation}
                      />
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={handleApplyTriageRecommendation}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded hover:bg-[#9E4312] cursor-pointer"
                        >
                          Apply Recommended Routing &amp; Priority
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Student Satisfaction Feedback Display */}
                {activeTicket.studentFeedback && (
                  <div className="rounded-md border border-[#86EFAC] bg-[#F0FDF4] p-3.5 text-xs text-[#14532D]">
                    <div className="font-bold">
                      Student Satisfaction Rating: {activeTicket.studentFeedback.rating}/5 ★
                    </div>
                    {activeTicket.studentFeedback.comment && (
                      <p className="mt-1">{activeTicket.studentFeedback.comment}</p>
                    )}
                  </div>
                )}

                {/* Threaded Comments (Public vs Internal Officer Notes) */}
                <div className="space-y-3">
                  <div className="text-xs font-bold text-[#0F294A]">
                    Threaded Remarks &amp; Internal Notes ({activeTicket.comments.length})
                  </div>
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {activeTicket.comments.map((c) => (
                      <div
                        key={c.id}
                        className={`text-xs p-3 rounded border ${
                          c.isInternal
                            ? 'bg-[#FFFBEB] border-[#FCD34D]'
                            : 'bg-[#F8FAFC] border-[#E2E8F0]'
                        }`}
                      >
                        <div className="flex justify-between items-center gap-2 text-[11px] text-[#64748B]">
                          <div>
                            <strong className="text-[#0F172A]">{c.authorName}</strong>
                            {c.isInternal && (
                              <span className="ml-2 font-mono text-[10px] font-bold text-[#92400E]">
                                · INTERNAL NOTE (HIDDEN FROM STUDENT)
                              </span>
                            )}
                          </div>
                          <span className="font-mono tabular-nums">{formatDateTimeDDMMYYYY(c.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-[#334155]">{c.message}</p>
                      </div>
                    ))}
                    {activeTicket.comments.length === 0 && (
                      <p className="text-xs text-[#64748B]">No remarks recorded yet.</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#475569] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                        className="accent-[#B45309]"
                      />
                      <span>Post as Internal Officer Note (hidden from student portal)</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={
                          isInternalNote
                            ? 'Add private internal officer deliberation...'
                            : 'Add public reply visible to student...'
                        }
                        className="flex-1 rounded border border-[#CBD5E1] px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!replyText.trim()) return;
                          updateGrievanceTicket(
                            activeTicket.id,
                            { status: activeTicket.status === 'Submitted' || activeTicket.status === 'Open' ? 'In Progress' : activeTicket.status },
                            replyText.trim(),
                            isInternalNote
                          );
                          setReplyText('');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isInternalNote ? 'Save Note' : 'Send Reply'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Resolution Proof Input */}
                {activeTicket.status !== 'Closed' && (
                  <div className="rounded-md border border-[#BBF7D0] bg-[#F0FDF4]/60 p-4 space-y-2.5">
                    <div className="text-xs font-bold text-[#14532D]">Resolution Proof / Official Order Reference</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={resolutionProofRef}
                        onChange={(e) => setResolutionProofRef(e.target.value)}
                        placeholder="e.g. ORD-UNI-2026-884"
                        className="rounded border border-[#86EFAC] bg-white px-3 py-1.5 text-xs font-mono"
                      />
                      <input
                        type="text"
                        value={resolutionSummary}
                        onChange={(e) => setResolutionSummary(e.target.value)}
                        placeholder="Summary of resolution action taken..."
                        className="rounded border border-[#86EFAC] bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Drawer Footer */}
              <div className="px-6 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-2">
                  {activeTicket.status !== 'Resolved' && activeTicket.status !== 'Closed' ? (
                    <button
                      type="button"
                      onClick={() =>
                        updateGrievanceTicket(
                          activeTicket.id,
                          {
                            status: 'Resolved',
                            resolutionProofRef: resolutionProofRef.trim() || `ORD-${activeTicket.id.slice(-4)}`,
                            resolutionSummary: resolutionSummary.trim() || 'Issue verified and resolved within SLA.',
                          },
                          `Resolved (${resolutionProofRef.trim() || `ORD-${activeTicket.id.slice(-4)}`}): ${
                            resolutionSummary.trim() || 'Issue verified and resolved within SLA.'
                          }`,
                          false
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        updateGrievanceTicket(
                          activeTicket.id,
                          { status: 'Reopened' },
                          'Ticket reopened by Officer for follow-up review.',
                          false
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reopen Ticket</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerTicketId(null)}
                  className="px-4 py-2 text-xs font-semibold text-[#334155] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#F1F5F9] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </aside>
          </div>
        );
      })()}
    </div>
  );
};
