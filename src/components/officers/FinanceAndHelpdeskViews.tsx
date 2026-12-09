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
  const { state, currentUser, updateGrievanceTicket, bulkUpdateGrievances, saveGrievanceDecisionReport, notify } =
    usePortal();
  const [drawerTicketId, setDrawerTicketId] = useState<string | null>(null);
  const [selectedTicketIds, setSelectedTicketIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'In Progress' | 'Escalated' | 'Resolved'>('All');
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [replyText, setReplyText] = useState('');
  const [assigneeName, setAssigneeName] = useState('');
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // Strict Multi-Tenant Scope Enforcement (SRS TC-010)
  const scopedGrievances = useMemo(() => {
    return state.grievances.filter((g) => {
      if (currentUser?.collegeId && g.collegeId !== currentUser.collegeId) return false;
      if (currentUser?.universityId && g.universityId !== currentUser.universityId) return false;
      return true;
    });
  }, [state.grievances, currentUser]);

  const kpis = useMemo(() => {
    const openCount = scopedGrievances.filter((g) => g.status === 'Open' || g.status === 'In Progress').length;
    const urgentCount = scopedGrievances.filter(
      (g) => g.status === 'Escalated' || (g.status !== 'Resolved' && g.slaHoursRemaining <= 12)
    ).length;
    const resolvedCount = scopedGrievances.filter((g) => g.status === 'Resolved').length;
    const closedCount = scopedGrievances.filter((g) => g.status === 'Closed').length;
    const escalatedCount = scopedGrievances.filter((g) => g.status === 'Escalated' || (g.escalationLevel ?? 0) > 0).length;
    const ageHours = (createdAt: string) => Math.max(0, (Date.now() - new Date(createdAt).getTime()) / 3600000);
    const openTickets = scopedGrievances.filter((g) => g.status !== 'Resolved' && g.status !== 'Closed');
    const ageing = {
      under24: openTickets.filter((g) => ageHours(g.createdAt) < 24).length,
      under48: openTickets.filter((g) => ageHours(g.createdAt) >= 24 && ageHours(g.createdAt) < 48).length,
      under72: openTickets.filter((g) => ageHours(g.createdAt) >= 48 && ageHours(g.createdAt) < 72).length,
      over72: openTickets.filter((g) => ageHours(g.createdAt) >= 72).length,
    };
    return { total: scopedGrievances.length, openCount, urgentCount, resolvedCount, closedCount, escalatedCount, ageing };
  }, [scopedGrievances]);

  const filteredGrievances = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedGrievances.filter((g) => {
      if (statusFilter !== 'All' && g.status !== statusFilter) return false;
      if (urgentOnly && g.status !== 'Escalated' && !(g.status !== 'Resolved' && g.slaHoursRemaining <= 12)) {
        return false;
      }
      if (!q) return true;
      return (
        g.id.toLowerCase().includes(q) ||
        g.studentName.toLowerCase().includes(q) ||
        g.subject.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.assignedQueue.toLowerCase().includes(q)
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
      `Applied calibrated triage routing to ${target_queue?.choice?.replace(/_/g, ' ') ?? activeTicket.assignedQueue} (Priority: ${priority}).`
    );
  };

  const allOnPageSelected =
    pagedGrievances.length > 0 && pagedGrievances.every((t) => selectedTicketIds.has(t.id));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0F294A]">Helpdesk & Grievance SLA Operations Console</h2>
        <p className="text-xs text-[#475569] mt-0.5">
          Route student tickets across college, university, exam, and finance queues with calibrated SLA urgency scoring and quick side-drawer resolution.
        </p>
      </div>

      {/* Clickable KPI Filter Cards */}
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
          <div className="text-xs text-[#475569]">Total Tickets</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0F294A]">{kpis.total}</div>
        </button>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('Open');
            setUrgentOnly(false);
            setPage(1);
          }}
          className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
            statusFilter === 'Open' && !urgentOnly
              ? 'border-[#C2571A] bg-[#FFF7ED]'
              : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
          }`}
        >
          <div className="text-xs text-[#475569]">Open / Active Queue</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#C2571A]">{kpis.openCount}</div>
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
          <div className="text-xs text-[#475569]">SLA Urgent / Escalated</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#B91C1C]">{kpis.urgentCount}</div>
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
          <div className="text-xs text-[#475569]">Resolved Within SLA</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#15803D]">{kpis.resolvedCount}</div>
        </button>
      </div>

      {/* Full-Width Grievance Queue Table */}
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
                    bulkUpdateGrievances(
                      Array.from(selectedTicketIds),
                      { status: 'Escalated', priority: 'Critical' },
                      'Batch escalated to Nodal Officer for SLA priority action.'
                    );
                    setSelectedTicketIds(new Set());
                  }}
                  className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded hover:bg-[#FEE2E2] cursor-pointer"
                >
                  Escalate ({selectedTicketIds.size})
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
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ticket, student, queue..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
              />
            </div>
            <div className="flex items-center gap-1 p-1 rounded bg-[#EEF2F6] overflow-x-auto max-w-full">
              {(['All', 'Open', 'In Progress', 'Escalated', 'Resolved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    setUrgentOnly(false);
                    setPage(1);
                  }}
                  className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === st && !urgentOnly ? 'bg-white text-[#0F294A] shadow-xs' : 'text-[#475569]'
                  }`}
                >
                  {st}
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
                <th className="py-3 px-4">Ticket & Logged On</th>
                <th className="py-3 px-4">Subject & Category</th>
                <th className="py-3 px-4">Student & Queue</th>
                <th className="py-3 px-4">Priority & SLA Due</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pagedGrievances.map((tkt) => {
                const isSelected = selectedTicketIds.has(tkt.id);
                const isActive = drawerTicketId === tkt.id;
                const slaCritical = tkt.status !== 'Resolved' && tkt.slaHoursRemaining <= 12;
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
                        {formatDateDDMMYYYY(tkt.createdAt)}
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
                      <div className="text-[11px] text-[#64748B] mt-0.5">{tkt.category}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => onOpenDetail?.({ type: 'student', studentId: tkt.studentId })}
                        className="font-semibold text-[#0F172A] hover:text-[#C2571A] hover:underline text-left cursor-pointer"
                      >
                        {tkt.studentName}
                      </button>
                      <div className="text-[11px] text-[#64748B] mt-0.5 capitalize">
                        {tkt.assignedQueue.replace(/_/g, ' ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A]">{tkt.priority}</div>
                      <div
                        className={`font-mono tabular-nums text-[11px] mt-0.5 ${
                          slaCritical ? 'text-[#B91C1C] font-bold' : 'text-[#64748B]'
                        }`}
                      >
                        {formatDateDDMMYYYY(tkt.slaDeadline)} · {tkt.slaHoursRemaining}h left
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusText status={tkt.status} />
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
                        {tkt.status !== 'Resolved' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateGrievanceTicket(
                                tkt.id,
                                { status: 'Resolved' },
                                'Issue verified and resolved within SLA.'
                              )
                            }
                            title="Mark Ticket Resolved"
                            aria-label="Mark Ticket Resolved"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#15803D] hover:text-white transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onOpenDetail && (
                          <button
                            type="button"
                            onClick={() => onOpenDetail({ type: 'student', studentId: tkt.studentId })}
                            title="View Student Profile"
                            aria-label="View Student Profile"
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#EEF4FA] hover:text-[#0F294A] transition-colors cursor-pointer"
                          >
                            <User className="w-3.5 h-3.5" />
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

      {/* Spacious Slide-Over Grievance Action Drawer */}
      {activeTicket && (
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
                  <StatusText status={activeTicket.status} />
                </div>
                <h3 className="text-base font-bold text-[#0F294A] mt-1 line-clamp-2">{activeTicket.subject}</h3>
                <div className="text-xs text-[#475569] mt-0.5">
                  Student: <strong>{activeTicket.studentName}</strong> · Queue:{' '}
                  <span className="capitalize font-medium">{activeTicket.assignedQueue.replace(/_/g, ' ')}</span>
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
                  <>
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
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerTicketId(null);
                        onOpenDetail({ type: 'student', studentId: activeTicket.studentId });
                      }}
                      title="View Student Profile"
                      className="h-8 inline-flex items-center gap-1 px-2.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Student</span>
                    </button>
                  </>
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
              {/* Highlighted SLA & Metadata Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-md border border-[#F59E0B]/40 bg-[#FFFBEB]">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#92400E]">SLA Deadline</div>
                  <div className="font-mono tabular-nums font-bold text-[#0F172A] mt-0.5">
                    {formatDateDDMMYYYY(activeTicket.slaDeadline)} ({activeTicket.slaHoursRemaining}h left)
                  </div>
                </div>
                <div className="p-3 rounded-md border border-[#0F294A]/20 bg-[#EEF4FA]">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#0F294A]">Priority & Queue</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5 truncate capitalize">
                    {activeTicket.priority} · {activeTicket.assignedQueue.replace(/_/g, ' ')}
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
              </div>

              {/* Calibrated Grievance Auto-Routing & SLA Triage */}
              <div className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#0F294A] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#C2571A]" />
                      <span>Calibrated Grievance Auto-Routing & SLA Priority Check</span>
                    </div>
                    <p className="text-[11px] text-[#475569] mt-0.5">
                      Classifies optimal institutional queue, scores SLA impact rubric, and flags escalation risk.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={evaluatingId === activeTicket.id}
                    onClick={handleRunGrievanceTriage}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] disabled:opacity-60 cursor-pointer whitespace-nowrap"
                  >
                    {evaluatingId === activeTicket.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scoring...</span>
                      </>
                    ) : (
                      <span>Run Auto-Route & SLA Check</span>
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
                        Apply Recommended Routing & Priority
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Resolution Log & Quick Reply */}
              <div className="space-y-3">
                <div className="text-xs font-bold text-[#0F294A]">
                  Resolution Log & Remarks ({activeTicket.comments.length})
                </div>
                <div className="space-y-2 max-h-52 overflow-y-auto">
                  {activeTicket.comments.map((c) => (
                    <div key={c.id} className="text-xs p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="flex justify-between text-[11px] text-[#64748B]">
                        <strong className="text-[#0F172A]">{c.authorName}</strong>
                        <span className="font-mono tabular-nums">{formatDateTimeDDMMYYYY(c.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-[#334155]">{c.message}</p>
                    </div>
                  ))}
                  {activeTicket.comments.length === 0 && (
                    <p className="text-xs text-[#64748B]">No operator remarks recorded yet.</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Add resolution update or routing remark..."
                    className="flex-1 rounded border border-[#CBD5E1] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!replyText.trim()) return;
                      updateGrievanceTicket(activeTicket.id, { status: 'In Progress' }, replyText.trim());
                      setReplyText('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Post</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Sticky Drawer Footer with Dual Close + Primary Actions */}
            <div className="px-6 py-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                {activeTicket.status !== 'Resolved' ? (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        updateGrievanceTicket(
                          activeTicket.id,
                          { status: 'Resolved' },
                          'Issue verified and resolved within SLA.'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateGrievanceTicket(
                          activeTicket.id,
                          { status: 'Escalated', priority: 'Critical' },
                          'Escalated to Nodal Officer for immediate SLA intervention.'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#B91C1C] border border-[#FCA5A5] bg-[#FEF2F2] rounded-md hover:bg-[#FEE2E2] cursor-pointer"
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Escalate Ticket</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateGrievanceTicket(
                        activeTicket.id,
                        { status: 'In Progress' },
                        'Ticket reopened by Helpdesk Operator for follow-up review.'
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
      )}
    </div>
  );
};
