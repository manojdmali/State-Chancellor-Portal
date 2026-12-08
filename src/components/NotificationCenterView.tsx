import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  BookOpen,
  IndianRupee,
  CheckCheck,
  Trash2,
  ArrowRight,
  Search,
  AlertTriangle,
  Info,
  Clock,
  ShieldCheck,
  GraduationCap,
  FileWarning,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { PortalNotification } from '../types/portal';
import { PaginationBar } from './PaginationBar';
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dateFormat';

interface NotificationCenterViewProps {
  onNavigate?: (navId: string) => void;
}

type NotificationBucket = 'ALL' | 'DATES' | 'EXAM' | 'ADMIN' | 'FINANCE' | 'OTHER';

function classifyBucket(n: PortalNotification): Exclude<NotificationBucket, 'ALL'> {
  if (n.category === 'Examination') return 'EXAM';
  if (n.category === 'Important Dates') return 'DATES';
  if (
    n.category === 'Admin Notice' ||
    n.category === 'Document Verification' ||
    n.category === 'Admission' ||
    n.category === 'Merit & Seat'
  ) {
    return 'ADMIN';
  }
  if (n.category === 'Fee & Finance') return 'FINANCE';
  return 'OTHER';
}

function isImportantDateItem(n: PortalNotification): boolean {
  return n.category === 'Important Dates' || Boolean(n.dueDate);
}

export const NotificationCenterView: React.FC<NotificationCenterViewProps> = ({ onNavigate }) => {
  const {
    currentUser,
    getVisibleNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = usePortal();

  const [bucketFilter, setBucketFilter] = useState<NotificationBucket>('ALL');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const uid = currentUser?.id ?? '';
  const visible = getVisibleNotifications();

  const unreadCount = useMemo(
    () => visible.filter((n) => !n.readByUserIds.includes(uid)).length,
    [visible, uid]
  );

  // Three Spotlight Priority Boards: Important Dates, Examination Notifications, Admin & Verification Notifications
  const importantDatesBoard = useMemo(
    () =>
      visible
        .filter((n) => isImportantDateItem(n))
        .sort((a, b) => (a.dueDate ?? '9999-99-99').localeCompare(b.dueDate ?? '9999-99-99')),
    [visible]
  );

  const examBoard = useMemo(
    () => visible.filter((n) => n.category === 'Examination'),
    [visible]
  );

  const adminBoard = useMemo(
    () =>
      visible.filter((n) =>
        ['Document Verification', 'Admin Notice', 'Admission', 'Merit & Seat'].includes(n.category)
      ),
    [visible]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visible.filter((n) => {
      const isRead = n.readByUserIds.includes(uid);
      if (onlyUnread && isRead) return false;
      if (bucketFilter === 'DATES' && !isImportantDateItem(n)) return false;
      if (bucketFilter === 'EXAM' && n.category !== 'Examination') return false;
      if (bucketFilter === 'ADMIN' && classifyBucket(n) !== 'ADMIN') return false;
      if (bucketFilter === 'FINANCE' && n.category !== 'Fee & Finance') return false;
      if (bucketFilter === 'OTHER' && !['Grievance', 'Bulk & System'].includes(n.category)) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        (n.subjectOrCourse?.toLowerCase().includes(q) ?? false) ||
        (n.referenceId?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [visible, uid, onlyUnread, bucketFilter, search]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  const openItemSection = (item: PortalNotification) => {
    markNotificationRead(item.id);
    if (item.actionNav && onNavigate) {
      onNavigate(item.actionNav);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F294A] flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#C2571A]" />
            <span>Notification Center & Priority Notice Board</span>
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Dedicated highlights for Important Dates, Examination schedules & admit cards, and Admin or Document Verification alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setOnlyUnread((prev) => !prev);
              setPage(1);
            }}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
              onlyUnread
                ? 'bg-[#0F294A] text-white border-[#0F294A]'
                : 'bg-white text-[#0F294A] border-[#CBD5E1] hover:bg-[#EEF4FA]'
            }`}
          >
            Unread Only ({unreadCount})
          </button>
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded hover:bg-[#EEF4FA] disabled:opacity-40 cursor-pointer"
          >
            <CheckCheck className="w-3.5 h-3.5" />
            <span>Mark All Read</span>
          </button>
        </div>
      </div>

      {/* 3-Board Highlight Grid: Important Dates | Exam Notifications | Admin & Verification Notices */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Board 1: Important Dates & Deadlines */}
        <section className="rounded-lg border border-[#F59E0B]/45 bg-white overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 bg-[#FFFBEB] border-b border-[#F59E0B]/30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#C2571A] text-white flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-[#92400E] uppercase tracking-wide">Important Dates</h3>
                <div className="text-[11px] font-mono text-[#B45309] tabular-nums">
                  {importantDatesBoard.length} upcoming deadline{importantDatesBoard.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBucketFilter('DATES');
                setPage(1);
              }}
              className="text-[11px] font-semibold text-[#C2571A] hover:underline cursor-pointer shrink-0"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-[#E2E8F0] flex-1">
            {importantDatesBoard.slice(0, 3).map((item) => {
              const isRead = item.readByUserIds.includes(uid);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-1.5 ${isRead ? 'bg-white' : 'bg-[#FFFBEB]/35'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-bold text-[#92400E] tabular-nums">
                      Due: {item.dueDate}
                    </span>
                    <span
                      className={`font-semibold ${
                        item.priority === 'Urgent' ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                    {item.title}
                  </div>
                  {item.subjectOrCourse && (
                    <div className="text-[11px] text-[#475569] truncate">{item.subjectOrCourse}</div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {typeof item.feeAmount === 'number' ? (
                      <span className="font-mono text-[11px] font-bold text-[#166534] tabular-nums">
                        INR {item.feeAmount.toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-[#64748B]">{item.referenceId ?? item.category}</span>
                    )}
                    {item.actionNav && onNavigate && (
                      <button
                        type="button"
                        onClick={() => openItemSection(item)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C2571A] hover:underline cursor-pointer"
                      >
                        <span>Open</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {importantDatesBoard.length === 0 && (
              <div className="p-6 text-center text-xs text-[#64748B]">No upcoming important dates scheduled.</div>
            )}
          </div>
        </section>

        {/* Board 2: Examination Notifications */}
        <section className="rounded-lg border border-[#0F294A]/25 bg-white overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 bg-[#EEF4FA] border-b border-[#0F294A]/15 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#0F294A] text-white flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide">Exam Notifications</h3>
                <div className="text-[11px] font-mono text-[#334155] tabular-nums">
                  {examBoard.length} exam alert{examBoard.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBucketFilter('EXAM');
                setPage(1);
              }}
              className="text-[11px] font-semibold text-[#0F294A] hover:underline cursor-pointer shrink-0"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-[#E2E8F0] flex-1">
            {examBoard.slice(0, 3).map((item) => {
              const isRead = item.readByUserIds.includes(uid);
              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-1.5 ${isRead ? 'bg-white' : 'bg-[#EEF4FA]/40'}`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-semibold text-[#0F294A] tabular-nums">
                      {item.dueDate ? `Date: ${formatDateDDMMYYYY(item.dueDate)}` : formatDateDDMMYYYY(item.createdAt)}
                    </span>
                    {!isRead && <span className="font-bold text-[#C2571A] uppercase text-[10px]">New</span>}
                  </div>
                  <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                    {item.title}
                  </div>
                  {item.subjectOrCourse && (
                    <div className="text-[11px] text-[#475569] truncate">{item.subjectOrCourse}</div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {typeof item.feeAmount === 'number' ? (
                      <span className="font-mono text-[11px] font-bold text-[#166534] tabular-nums">
                        Exam Fee INR {item.feeAmount.toLocaleString('en-IN')}
                      </span>
                    ) : (
                      <span className="font-mono text-[10px] text-[#64748B]">{item.referenceId ?? 'Examination'}</span>
                    )}
                    {item.actionNav && onNavigate && (
                      <button
                        type="button"
                        onClick={() => openItemSection(item)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F294A] hover:text-[#C2571A] cursor-pointer"
                      >
                        <span>Open Exams</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {examBoard.length === 0 && (
              <div className="p-6 text-center text-xs text-[#64748B]">No active examination notifications.</div>
            )}
          </div>
        </section>

        {/* Board 3: Admin & Verification Notifications */}
        <section className="rounded-lg border border-[#CBD5E1] bg-white overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-md bg-[#15803D] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold text-[#0F294A] uppercase tracking-wide">Admin & Verification</h3>
                <div className="text-[11px] font-mono text-[#475569] tabular-nums">
                  {adminBoard.length} institutional notice{adminBoard.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setBucketFilter('ADMIN');
                setPage(1);
              }}
              className="text-[11px] font-semibold text-[#0F294A] hover:underline cursor-pointer shrink-0"
            >
              View All
            </button>
          </div>

          <div className="divide-y divide-[#E2E8F0] flex-1">
            {adminBoard.slice(0, 3).map((item) => {
              const isRead = item.readByUserIds.includes(uid);
              const isDocRejection = item.category === 'Document Verification' && item.priority === 'Urgent';
              return (
                <div
                  key={item.id}
                  className={`p-3.5 space-y-1.5 ${
                    isDocRejection ? 'bg-[#FEF2F2]/65' : isRead ? 'bg-white' : 'bg-[#F8FBFF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className={`font-bold ${
                        isDocRejection ? 'text-[#B91C1C]' : 'text-[#0F294A]'
                      }`}
                    >
                      {item.category}
                    </span>
                    <span className="font-mono text-[#64748B] tabular-nums">{formatDateDDMMYYYY(item.createdAt)}</span>
                  </div>
                  <div className="text-xs font-bold text-[#0F172A] leading-snug line-clamp-2">
                    {item.title}
                  </div>
                  <div className="text-[11px] text-[#475569] line-clamp-2">{item.message}</div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="font-mono text-[10px] text-[#64748B]">{item.referenceId ?? 'Official Notice'}</span>
                    {item.actionNav && onNavigate && (
                      <button
                        type="button"
                        onClick={() => openItemSection(item)}
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer ${
                          isDocRejection ? 'text-[#B91C1C]' : 'text-[#0F294A]'
                        }`}
                      >
                        <span>{isDocRejection ? 'Re-upload Now' : 'Open'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {adminBoard.length === 0 && (
              <div className="p-6 text-center text-xs text-[#64748B]">No admin or verification notices right now.</div>
            )}
          </div>
        </section>
      </div>

      {/* Filterable Full Notification Feed */}
      <div className="rounded-lg border border-[#E2E8F0] bg-white overflow-hidden">
        <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, reference ID, subject, course, or date..."
              className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded bg-[#EEF2F6] overflow-x-auto max-w-full">
            {(
              [
                { id: 'ALL', label: `All (${visible.length})` },
                { id: 'DATES', label: `Important Dates (${importantDatesBoard.length})` },
                { id: 'EXAM', label: `Exam Notices (${examBoard.length})` },
                { id: 'ADMIN', label: `Admin & Docs (${adminBoard.length})` },
                { id: 'FINANCE', label: 'Fee & Finance' },
                { id: 'OTHER', label: 'Grievance & System' },
              ] as Array<{ id: NotificationBucket; label: string }>
            ).map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => {
                  setBucketFilter(tabItem.id);
                  setPage(1);
                }}
                className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                  bucketFilter === tabItem.id ? 'bg-white text-[#0F294A] font-semibold shadow-xs' : 'text-[#475569]'
                }`}
              >
                {tabItem.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {paged.map((item) => {
            const isRead = item.readByUserIds.includes(uid);
            const isUrgent = item.priority === 'Urgent';
            const isAction = item.priority === 'Action Required';
            const isDocAlert = item.category === 'Document Verification';
            const isExamAlert = item.category === 'Examination';
            const isDateAlert = item.category === 'Important Dates';

            return (
              <div
                key={item.id}
                className={`p-5 transition-colors ${
                  isDocAlert && isUrgent
                    ? 'bg-[#FEF2F2]/55'
                    : isRead
                      ? 'bg-white'
                      : 'bg-[#F8FBFF]'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2.5 flex-1 min-w-0">
                    {/* Clean Unboxed Typographic Metadata Line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-bold ${
                          isUrgent ? 'text-[#B91C1C]' : isAction ? 'text-[#C2571A]' : 'text-[#0F294A]'
                        }`}
                      >
                        {isDocAlert ? (
                          <FileWarning className="w-3.5 h-3.5 shrink-0" />
                        ) : isExamAlert ? (
                          <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        ) : isDateAlert ? (
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                        ) : isUrgent ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : isAction ? (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Info className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{item.priority}</span>
                      </span>
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="font-semibold text-[#0F294A]">{item.category}</span>
                      {item.referenceId && (
                        <>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-mono font-semibold text-[#334155]">{item.referenceId}</span>
                        </>
                      )}
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="font-mono text-[#64748B] tabular-nums">
                        {formatDateTimeDDMMYYYY(item.createdAt)}
                      </span>
                      {!isRead && (
                        <>
                          <span className="text-[#CBD5E1]">·</span>
                          <span className="font-bold text-[#C2571A] uppercase text-[10px]">Unread</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">{item.title}</h3>
                    <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{item.message}</p>

                    {/* Structured Key Elements Strip (Date, Subject/Course, Fee) */}
                    {(item.dueDate || item.subjectOrCourse || typeof item.feeAmount === 'number') && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                        {item.dueDate && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded border border-[#F59E0B]/35 bg-[#FFFBEB] text-[#92400E]">
                            <Calendar className="w-3.5 h-3.5 text-[#C2571A] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] uppercase tracking-wide text-[#B45309]">Important Date</div>
                              <div className="font-mono font-bold tabular-nums">{formatDateDDMMYYYY(item.dueDate)}</div>
                            </div>
                          </div>
                        )}
                        {item.subjectOrCourse && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded border border-[#0F294A]/15 bg-[#EEF4FA] text-[#0F294A]">
                            <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] uppercase tracking-wide text-[#475569]">Subject / Scope</div>
                              <div className="font-semibold truncate">{item.subjectOrCourse}</div>
                            </div>
                          </div>
                        )}
                        {typeof item.feeAmount === 'number' && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded border border-[#15803D]/25 bg-[#F0FDF4] text-[#166534]">
                            <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[10px] uppercase tracking-wide text-[#15803D]">Applicable Fee</div>
                              <div className="font-mono font-bold tabular-nums">
                                INR {item.feeAmount.toLocaleString('en-IN')}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap md:flex-col items-stretch gap-2 shrink-0">
                    {item.actionNav && onNavigate && (
                      <button
                        type="button"
                        onClick={() => openItemSection(item)}
                        className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white rounded cursor-pointer whitespace-nowrap ${
                          isDocAlert && isUrgent
                            ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                            : 'bg-[#0F294A] hover:bg-[#163A66]'
                        }`}
                      >
                        <span>{isDocAlert && isUrgent ? 'Re-upload Document' : 'Open Section'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {!isRead && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(item.id)}
                        className="min-h-[36px] px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
                      >
                        Mark Read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => dismissNotification(item.id)}
                      className="min-h-[36px] inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-[#64748B] border border-[#E2E8F0] bg-white rounded hover:text-[#B91C1C] hover:border-[#FCA5A5] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Dismiss</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-10 text-center space-y-2">
              <div className="text-xs font-semibold text-[#0F172A]">No notifications match your active filters.</div>
              <button
                type="button"
                onClick={() => {
                  setBucketFilter('ALL');
                  setOnlyUnread(false);
                  setSearch('');
                  setPage(1);
                }}
                className="text-xs font-semibold text-[#0F294A] hover:underline cursor-pointer"
              >
                Reset Notification Filters
              </button>
            </div>
          )}
        </div>

        <PaginationBar
          currentPage={safePage}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          itemLabel="notifications"
        />
      </div>
    </div>
  );
};
