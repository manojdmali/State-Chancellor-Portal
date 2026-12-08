import React from 'react';
import { Calendar, BookOpen, IndianRupee, Award, Clock } from 'lucide-react';
import { formatDatesInText } from '../utils/dateFormat';

interface KeyDetailHighlightsProps {
  dateLabel?: string;
  dateValue?: string;
  deadlineValue?: string;
  subjects?: string[];
  subjectLabel?: string;
  feeItems?: Array<{ label: string; amount: number; status?: string }>;
  meritLabel?: string;
  meritValue?: string;
  compact?: boolean;
}

export const KeyDetailHighlights: React.FC<KeyDetailHighlightsProps> = ({
  dateLabel = 'Key Date',
  dateValue,
  deadlineValue,
  subjects,
  subjectLabel = 'Subjects / Papers',
  feeItems,
  meritLabel,
  meritValue,
  compact = false,
}) => {
  const pad = compact ? 'p-3' : 'p-3.5 sm:p-4';
  const formattedDate = dateValue ? formatDatesInText(dateValue) : undefined;
  const formattedDeadline = deadlineValue ? formatDatesInText(deadlineValue) : undefined;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
      {/* Important Date & Deadline Highlight */}
      {(formattedDate || formattedDeadline) && (
        <div className={`${pad} rounded-md border border-[#F59E0B]/40 bg-[#FFFBEB] space-y-1`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#92400E]">
            <Calendar className="w-3.5 h-3.5 text-[#C2571A] shrink-0" />
            <span>{dateLabel}</span>
          </div>
          {formattedDate && (
            <div className="font-mono tabular-nums text-sm font-bold text-[#0F172A]">{formattedDate}</div>
          )}
          {formattedDeadline && (
            <div className="flex items-center gap-1 text-[11px] font-mono font-semibold text-[#B45309]">
              <Clock className="w-3 h-3 shrink-0" />
              <span>Due: {formattedDeadline}</span>
            </div>
          )}
        </div>
      )}

      {/* Subjects / Papers Highlight */}
      {subjects && subjects.length > 0 && (
        <div className={`${pad} rounded-md border border-[#0F294A]/20 bg-[#EEF4FA] space-y-1.5`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#0F294A]">
            <BookOpen className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
            <span>{subjectLabel} ({subjects.length})</span>
          </div>
          <div className="text-xs font-semibold text-[#0F172A] leading-snug">
            {subjects.join(' · ')}
          </div>
        </div>
      )}

      {/* Fee Breakdown Highlight */}
      {feeItems && feeItems.length > 0 && (
        <div className={`${pad} rounded-md border border-[#15803D]/30 bg-[#F0FDF4] space-y-1`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#166534]">
            <IndianRupee className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
            <span>Fee Structure & Status</span>
          </div>
          <div className="space-y-0.5">
            {feeItems.map((item) => (
              <div key={item.label} className="flex items-center justify-between gap-2 font-mono tabular-nums">
                <span className="text-[#334155] font-sans">{item.label}</span>
                <span className="font-bold text-[#14532D]">
                  INR {item.amount.toLocaleString('en-IN')}
                  {item.status ? ` (${item.status})` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Merit / Marks Highlight */}
      {meritLabel && meritValue && (
        <div className={`${pad} rounded-md border border-[#CBD5E1] bg-[#F8FAFC] space-y-1`}>
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#475569]">
            <Award className="w-3.5 h-3.5 text-[#C2571A] shrink-0" />
            <span>{meritLabel}</span>
          </div>
          <div className="font-mono tabular-nums text-sm font-bold text-[#0F294A]">{meritValue}</div>
        </div>
      )}
    </div>
  );
};
