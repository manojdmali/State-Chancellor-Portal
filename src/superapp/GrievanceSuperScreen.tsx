import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  Clock,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { GrievanceTicket } from '../types/portal';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dateFormat';
import {
  DEFAULT_GRIEVANCE_SLA_POLICIES,
  getSlaDaysForTier,
  getTierFromEscalationLevel,
} from '../utils/grievanceSla';
import { StatusText } from '../components/StatusText';
import { BackBar, type AppApi } from './screens';

const GRIEVANCE_CATEGORIES: GrievanceTicket['category'][] = [
  'Admission',
  'Examination',
  'Fees / Scholarships',
  'Certificates / DigiLocker',
  'Campus / Academic',
  'Technical',
];

export function SuperGrievanceScreen({
  api,
  studentId,
}: {
  api: AppApi;
  studentId?: string;
}) {
  const {
    state,
    selectedSessionId,
    createGrievanceTicket,
    updateGrievanceTicket,
    submitGrievanceFeedback,
  } = usePortal();

  const student =
    state.students.find((s) => s.id === studentId) ??
    (api.personaId === 'new'
      ? state.students.find((s) => s.id === 'STU-2026-002') ?? state.students[0]
      : state.students.find((s) => s.id === 'STU-2026-001') ?? state.students[0]);

  // Auto-map student's enrolled College & parent University from latest registration or application
  const mappedContext = useMemo(() => {
    const reg = state.registrations.find((r) => r.studentId === student.id);
    const app = state.applications.find((a) => a.studentId === student.id);
    const collegeId =
      reg?.collegeId ??
      app?.allottedCollegeId ??
      app?.preferences[0]?.collegeId ??
      state.colleges[0]?.id ??
      'COL-001';
    const col = state.colleges.find((c) => c.id === collegeId) ?? state.colleges[0];
    const universityId =
      reg?.universityId ??
      app?.allottedUniversityId ??
      app?.preferences[0]?.universityId ??
      col?.universityId ??
      state.universities[0]?.id ??
      'UNI-001';
    const uni = state.universities.find((u) => u.id === universityId) ?? state.universities[0];
    return {
      collegeId: col?.id ?? 'COL-001',
      collegeName: col?.name ?? 'Government Science & Arts Constituent College',
      universityId: uni?.id ?? 'UNI-001',
      universityName: uni?.name ?? 'State Central University',
    };
  }, [state.registrations, state.applications, state.colleges, state.universities, student.id]);

  const myTickets = useMemo(
    () => state.grievances.filter((g) => g.studentId === student.id),
    [state.grievances, student.id]
  );

  const [mode, setMode] = useState<'list' | 'new'>('list');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Raise form state
  const [category, setCategory] = useState<GrievanceTicket['category']>('Examination');
  const [priority, setPriority] = useState<GrievanceTicket['priority']>('Medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState('');

  // Follow-up & feedback state
  const [replyText, setReplyText] = useState('');
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  const slaPolicies = state.grievanceSlaPolicies ?? DEFAULT_GRIEVANCE_SLA_POLICIES;
  const activeSlaDays = getSlaDaysForTier(slaPolicies, category, 0);

  const selectedTicket = myTickets.find((t) => t.id === selectedTicketId) ?? null;

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 5 || description.trim().length < 10) {
      api.notify('Enter a clear subject and description before filing.');
      return;
    }
    const created = createGrievanceTicket({
      universityId: mappedContext.universityId,
      collegeId: mappedContext.collegeId,
      category,
      priority,
      subject: subject.trim(),
      description: description.trim(),
      studentId: student.id,
      studentName: student.fullName,
      sessionId: selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId,
      attachmentName: attachmentName || undefined,
    });
    setSubject('');
    setDescription('');
    setAttachmentName('');
    setSelectedTicketId(created.id);
    setMode('list');
    api.notify(`Ticket ${created.id} submitted to ${mappedContext.collegeName}.`);
  };

  if (selectedTicket) {
    const tier = getTierFromEscalationLevel(selectedTicket.escalationLevel);
    const publicComments = selectedTicket.comments.filter((c) => !c.isInternal);
    const col = state.colleges.find((c) => c.id === selectedTicket.collegeId);
    const uni = state.universities.find((u) => u.id === selectedTicket.universityId);

    const timelineSteps = [
      { key: 'Submitted', done: true },
      {
        key: 'Assigned',
        done: ['Assigned', 'In Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened'].includes(selectedTicket.status),
      },
      {
        key: 'In Progress',
        done: ['In Progress', 'Escalated', 'Resolved', 'Closed', 'Reopened'].includes(selectedTicket.status),
      },
      ...((selectedTicket.escalationLevel ?? 0) > 0 || selectedTicket.status === 'Escalated'
        ? [{ key: `Escalated (${tier})`, done: true }]
        : []),
      {
        key: 'Resolved',
        done: ['Resolved', 'Closed'].includes(selectedTicket.status),
      },
      {
        key: selectedTicket.status === 'Reopened' ? 'Reopened' : 'Closed',
        done: selectedTicket.status === 'Closed' || selectedTicket.status === 'Reopened',
      },
    ];

    return (
      <div>
        <BackBar title={`Ticket ${selectedTicket.id}`} onBack={() => setSelectedTicketId(null)} />
        <div className="p-4 space-y-3">
          {/* Header Card */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-xs font-bold text-[#0F294A]">{selectedTicket.id}</div>
                <div className="text-sm font-semibold text-[#0F172A] mt-0.5">{selectedTicket.subject}</div>
              </div>
              <StatusText status={selectedTicket.status} />
            </div>
            <p className="text-xs text-[#475569] leading-relaxed">{selectedTicket.description}</p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#F1F5F9] text-[11px]">
              <div>
                <div className="text-[#64748B]">Authority Tier</div>
                <div className="font-semibold text-[#0F294A]">{tier}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Expected Resolution</div>
                <div className="font-mono font-semibold text-[#0F294A]">
                  {formatDateDDMMYYYY(selectedTicket.slaDeadline)}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-[#64748B]">Assigned Nodal Desk</div>
                <div className="font-medium text-[#0F172A]">
                  {selectedTicket.assignedToName} · {col?.code ?? selectedTicket.collegeId} / {uni?.code ?? selectedTicket.universityId}
                </div>
              </div>
            </div>
          </div>

          {/* Visual Timeline Stepper */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2">
            <div className="text-xs font-semibold text-[#0F294A]">Resolution Progress</div>
            <ol className="space-y-2">
              {timelineSteps.map((st, idx) => (
                <li key={st.key} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`h-5 w-5 rounded-full grid place-items-center text-[10px] font-bold shrink-0 ${
                      st.done ? 'bg-[#15803D] text-white' : 'bg-[#E2E8F0] text-[#64748B]'
                    }`}
                  >
                    {st.done ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span className={st.done ? 'font-semibold text-[#0F294A]' : 'text-[#64748B]'}>{st.key}</span>
                </li>
              ))}
            </ol>
            {selectedTicket.resolutionProofRef && (
              <div className="rounded-lg bg-[#F0FDF4] border border-[#86EFAC] px-3 py-2 text-[11px] text-[#14532D] mt-2">
                <div className="font-semibold">Resolution Proof / Order Ref: {selectedTicket.resolutionProofRef}</div>
                {selectedTicket.resolutionSummary && <p className="mt-0.5">{selectedTicket.resolutionSummary}</p>}
              </div>
            )}
          </div>

          {/* Satisfaction Rating & Close/Reopen (Shown when Resolved) */}
          {selectedTicket.status === 'Resolved' && (
            <div className="bg-[#FFFBEB] border border-[#FCD34D] rounded-xl p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-[#92400E]">Rate Resolution &amp; Confirm Closure</div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="h-9 w-9 rounded-lg border border-[#FDE68A] bg-white inline-flex items-center justify-center cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= rating ? 'fill-[#D97706] text-[#D97706]' : 'text-[#CBD5E1]'
                      }`}
                    />
                  </button>
                ))}
                <span className="font-mono text-xs font-bold text-[#92400E] ml-1">{rating}/5</span>
              </div>
              <textarea
                rows={2}
                className="field text-xs"
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="Optional feedback on resolution quality..."
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    submitGrievanceFeedback(selectedTicket.id, rating, feedbackComment.trim(), 'close');
                    setFeedbackComment('');
                    api.notify(`Ticket ${selectedTicket.id} rated ${rating}/5 & closed.`);
                  }}
                  className="min-h-[42px] rounded-lg bg-[#15803D] text-white text-xs font-semibold cursor-pointer"
                >
                  Confirm &amp; Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    submitGrievanceFeedback(
                      selectedTicket.id,
                      rating,
                      feedbackComment.trim() || 'Issue persists; requesting further review.',
                      'reopen'
                    );
                    setFeedbackComment('');
                    api.notify(`Ticket ${selectedTicket.id} reopened & escalated.`);
                  }}
                  className="min-h-[42px] rounded-lg border border-[#B91C1C] bg-white text-[#B91C1C] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reopen
                </button>
              </div>
            </div>
          )}

          {selectedTicket.studentFeedback && (
            <div className="bg-[#F0FDF4] border border-[#86EFAC] rounded-xl px-3.5 py-2.5 text-xs text-[#14532D] flex items-center justify-between">
              <span>Your Rating: <strong>{selectedTicket.studentFeedback.rating}/5 ★</strong></span>
              <span className="font-mono text-[11px]">{selectedTicket.status}</span>
            </div>
          )}

          {/* Public Officer Comments Thread (Internal Officer Notes strictly hidden) */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2.5">
            <div className="text-xs font-semibold text-[#0F294A] inline-flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" /> Conversation ({publicComments.length})
            </div>
            <div className="space-y-2">
              {publicComments.map((c) => (
                <div
                  key={c.id}
                  className={`rounded-lg p-2.5 text-xs ${
                    c.authorRole === 'student'
                      ? 'bg-[#EEF4FA] text-[#0F294A]'
                      : 'bg-[#F8FAFC] border border-[#E2E8F0] text-[#334155]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-semibold">
                    <span>{c.authorName}</span>
                    <span className="font-mono text-[#64748B]">{formatDateTimeDDMMYYYY(c.createdAt)}</span>
                  </div>
                  <p className="mt-1 leading-relaxed">{c.message}</p>
                </div>
              ))}
            </div>

            {selectedTicket.status !== 'Closed' && (
              <div className="flex gap-2 pt-1">
                <input
                  className="field text-xs"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a follow-up reply..."
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!replyText.trim()) return;
                    updateGrievanceTicket(selectedTicket.id, {}, replyText.trim(), false);
                    setReplyText('');
                    api.notify('Follow-up sent to assigned officer.');
                  }}
                  aria-label="Send reply"
                  className="min-h-[40px] w-11 rounded-lg bg-[#0F294A] text-white inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <BackBar title="Grievance Portal" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-1.5 bg-white p-1 rounded-xl border border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer ${
              mode === 'list' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
            }`}
          >
            My Tickets ({myTickets.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`min-h-[40px] rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-1 ${
              mode === 'new' ? 'bg-[#C2571A] text-white' : 'text-[#475569]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" /> Raise Grievance
          </button>
        </div>

        {mode === 'list' ? (
          <div className="space-y-2.5">
            {myTickets.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 text-center space-y-2">
                <ShieldCheck className="w-8 h-8 text-[#94A3B8] mx-auto" />
                <div className="text-sm font-semibold text-[#0F294A]">No grievances filed</div>
                <p className="text-xs text-[#64748B]">
                  All grievances are auto-routed to your College Nodal Desk with automatic SLA escalation to University &amp; State Chancellor.
                </p>
              </div>
            ) : (
              myTickets.map((t) => {
                const tier = getTierFromEscalationLevel(t.escalationLevel);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTicketId(t.id)}
                    className="w-full text-left bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2 cursor-pointer hover:border-[#0F294A]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-[#0F294A]">{t.id}</div>
                        <div className="text-xs font-semibold text-[#0F172A] mt-0.5 line-clamp-2">{t.subject}</div>
                      </div>
                      <StatusText status={t.status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#64748B] font-mono">
                      <span>{t.category}</span>
                      <span>·</span>
                      <span className="text-[#0F294A] font-sans font-medium">{tier}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Due {formatDateDDMMYYYY(t.slaDeadline)}
                      </span>
                    </div>
                    {t.status === 'Resolved' && !t.studentFeedback && (
                      <div className="rounded-md bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1.5 text-[11px] font-semibold text-[#92400E]">
                        Resolved — Tap to submit 1–5★ rating &amp; close ticket
                      </div>
                    )}
                    {t.status === 'Escalated' && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C]">
                        <AlertTriangle className="w-3.5 h-3.5" /> Escalated to {tier} Authority
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitTicket} className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-3">
            {/* Auto-mapped Institution Routing Card */}
            <div className="rounded-lg bg-[#EEF4FA] border border-[#0F294A]/15 p-2.5 space-y-1 text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-[#0F294A]">
                <Building2 className="w-3.5 h-3.5" /> Auto-Routed Institution
              </div>
              <div className="text-[11px] text-[#334155]">
                {mappedContext.collegeName} → {mappedContext.universityName}
              </div>
              <div className="text-[10px] font-mono text-[#0F766E]">
                College SLA: {activeSlaDays} days · Auto-escalates to University &amp; State Chancellor
              </div>
            </div>

            <label className="block text-xs font-semibold text-[#0F172A]">
              Category
              <select
                className="field mt-1"
                value={category}
                onChange={(e) => setCategory(e.target.value as GrievanceTicket['category'])}
              >
                {GRIEVANCE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#0F172A]">
              Priority
              <select
                className="field mt-1"
                value={priority}
                onChange={(e) => setPriority(e.target.value as GrievanceTicket['priority'])}
              >
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Low">Low</option>
                <option value="Critical">Critical</option>
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#0F172A]">
              Subject
              <input
                className="field mt-1"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Semester II Practical Paper Missing"
                required
              />
            </label>

            <label className="block text-xs font-semibold text-[#0F172A]">
              Detailed Description
              <textarea
                rows={3}
                className="field mt-1"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide registration/application ref and exact issue..."
                required
              />
            </label>

            <label className="min-h-[40px] px-3 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-semibold text-[#0F294A] inline-flex items-center gap-2 cursor-pointer">
              <Paperclip className="w-3.5 h-3.5" />
              <span className="truncate">{attachmentName || 'Attach supporting document (optional)'}</span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setAttachmentName(e.target.files?.[0]?.name ?? '')}
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer"
            >
              Submit Grievance Ticket
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
