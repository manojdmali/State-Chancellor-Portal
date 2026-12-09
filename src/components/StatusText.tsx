import React from 'react';
import { AlertCircle, CheckCircle2, Clock, XCircle, Info } from 'lucide-react';
import {
  DecisionChoiceAnswer,
  DecisionNoulAnswer,
  DecisionScoreAnswer,
} from '../types/portal';

const POSITIVE = new Set([
  'verified',
  'registered',
  'eligible',
  'admission_confirmed',
  'published',
  'approved',
  'active',
  'resolved',
  'closed',
  'processed',
  'admit card issued',
  'result published',
  'confirmed',
  'selected',
  'pass',
]);

const WARNING = new Set([
  'pending',
  'under_scrutiny',
  'submitted',
  'correction_required',
  'waitlisted',
  'merit_selected',
  'draft',
  'in progress',
  'open',
  'high',
  'medium',
  'held',
  'correction requested',
  'approved for re-check',
  'assigned',
  'reopened',
]);

const DANGER = new Set(['rejected', 'failed', 'escalated', 'critical', 'refunded', 're-appear']);

export const StatusText: React.FC<{ status: string }> = ({ status }) => {
  const normalized = status.toLowerCase();
  const display = status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  if (POSITIVE.has(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  if (DANGER.has(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C] whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  if (WARNING.has(normalized)) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{display}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] whitespace-nowrap">
      <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{display}</span>
    </span>
  );
};

export const DecisionNoulRow: React.FC<{ label: string; answer?: DecisionNoulAnswer }> = ({ label, answer }) => {
  if (!answer) return null;
  const pct = Math.round(answer.noul * 100);
  const conf = Math.round(answer.confidence * 100);
  const verdict = answer.noul >= 0.5 ? 'Yes' : 'No';
  const barColor = answer.noul >= 0.7 ? 'bg-[#15803D]' : answer.noul >= 0.45 ? 'bg-[#B45309]' : 'bg-[#B91C1C]';

  return (
    <div className="space-y-1.5 py-2 border-b border-[#E2E8F0] last:border-b-0">
      <div className="flex items-center justify-between gap-4 text-xs">
        <span className="font-medium text-[#0F172A]">{label}</span>
        <span className="font-mono tabular-nums text-[#334155]">
          {verdict} · P(yes) {pct}% · Conf {conf}%
        </span>
      </div>
      <div className="h-1.5 w-full rounded bg-[#E2E8F0] overflow-hidden">
        <div className={`h-full ${barColor} transition-all duration-200`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export const DecisionChoiceBlock: React.FC<{ label: string; answer?: DecisionChoiceAnswer }> = ({ label, answer }) => {
  if (!answer) return null;
  const sorted = Object.entries(answer.probabilities).sort(([, a], [, b]) => b - a);
  const formattedChoice = answer.choice.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="py-2.5 border-b border-[#E2E8F0] last:border-b-0">
      <div className="flex items-center justify-between gap-4 text-xs mb-2">
        <span className="font-medium text-[#0F172A]">{label}</span>
        <span className="font-semibold text-[#0F294A] font-mono tabular-nums">
          {formattedChoice} ({Math.round(answer.confidence * 100)}%)
        </span>
      </div>
      <div className="space-y-1">
        {sorted.slice(0, 4).map(([key, prob]) => {
          const pct = Math.round(prob * 100);
          return (
            <div key={key} className="flex items-center gap-3 text-xs text-[#475569]">
              <span className="w-40 truncate">{key.replace(/_/g, ' ')}</span>
              <div className="flex-1 h-1.5 bg-[#E2E8F0] rounded overflow-hidden">
                <div
                  className={`h-full ${key === answer.choice ? 'bg-[#0F294A]' : 'bg-[#94A3B8]'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-10 text-right font-mono tabular-nums">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const DecisionRubricBlock: React.FC<{
  label: string;
  answer?: DecisionScoreAnswer;
  scaleMax: number;
  invertTone?: boolean;
}> = ({ label, answer, scaleMax, invertTone = false }) => {
  if (!answer) return null;
  const norm = scaleMax > 0 ? Math.min(1, Math.max(0, answer.score / scaleMax)) : 0;
  const pct = Math.round(norm * 100);
  const topKey = Object.entries(answer.probabilities).sort(([, a], [, b]) => b - a)[0]?.[0];
  const topDesc = topKey ? answer.legend[topKey] : '';
  const color = invertTone
    ? norm >= 0.66
      ? 'bg-[#B91C1C]'
      : norm >= 0.33
        ? 'bg-[#B45309]'
        : 'bg-[#15803D]'
    : norm >= 0.66
      ? 'bg-[#15803D]'
      : norm >= 0.33
        ? 'bg-[#B45309]'
        : 'bg-[#B91C1C]';

  return (
    <div className="py-2.5">
      <div className="flex items-center justify-between gap-4 text-xs mb-1.5">
        <span className="font-medium text-[#0F172A]">{label}</span>
        <span className="font-mono tabular-nums font-semibold text-[#0F172A]">
          {answer.score.toFixed(2)} / {scaleMax.toFixed(1)} · Conf {Math.round(answer.confidence * 100)}%
        </span>
      </div>
      <div className="h-2 w-full rounded bg-[#E2E8F0] overflow-hidden mb-1.5">
        <div className={`h-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      {topDesc && <p className="text-xs text-[#475569] leading-relaxed">{topDesc}</p>}
    </div>
  );
};

export const ApiErrorAlert: React.FC<{ error: string; onDismiss?: () => void }> = ({ error, onDismiss }) => (
  <div
    role="alert"
    className="flex items-start justify-between gap-3 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#991B1B]"
  >
    <div className="flex items-start gap-2">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{error}</span>
    </div>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        className="text-xs font-semibold underline shrink-0 cursor-pointer"
      >
        Dismiss
      </button>
    )}
  </div>
);
