import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  User,
  Building2,
  GraduationCap,
  BookOpen,
  FileText,
  CreditCard,
  Headphones,
  ArrowRight,
  Fingerprint,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import { DetailRoute } from './InnerDetailPages';

function formatApaarDisplay(id: string): string {
  const digits = id.replace(/\D/g, '');
  return digits.length === 12 ? `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}` : id;
}

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectDetail: (route: DetailRoute) => void;
  onNavigateSection?: (navId: string) => void;
}

type SearchCategory = 'ALL' | 'students' | 'institutes' | 'courses' | 'applications' | 'finance';

interface SearchResultItem {
  id: string;
  category: Exclude<SearchCategory, 'ALL'>;
  title: string;
  subtitle: string;
  meta: string;
  route: DetailRoute;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  open,
  onClose,
  onSelectDetail,
  onNavigateSection,
}) => {
  const { state, currentUser } = usePortal();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('ALL');
  const inputRef = useRef<HTMLInputElement>(null);

  const isStudent = currentUser?.role === 'student';

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setCategory('ALL');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const allResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultItem[] = [];

    // 1. Students & APAAR ID (Admin/Officer scope, or self for student)
    const studentsPool = isStudent
      ? state.students.filter((s) => s.id === currentUser?.studentId)
      : state.students;

    for (const stu of studentsPool) {
      const hay = `${stu.fullName} ${stu.id} ${stu.apaarId ?? ''} ${stu.abcId ?? ''} ${stu.email} ${stu.district} ${stu.mobile}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `stu-${stu.id}`,
          category: 'students',
          title: stu.fullName,
          subtitle: `${stu.id} · APAAR ${stu.apaarId ? formatApaarDisplay(stu.apaarId) : 'Pending'}`,
          meta: `${stu.category} · ${stu.district}`,
          route: { type: 'student', studentId: stu.id },
        });
      }
    }

    // 2. Universities
    for (const uni of state.universities) {
      const hay = `${uni.name} ${uni.code} ${uni.id} ${uni.aisheCode ?? ''} ${uni.city} ${uni.viceChancellor}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const colCount = state.colleges.filter((c) => c.universityId === uni.id).length;
        list.push({
          id: `uni-${uni.id}`,
          category: 'institutes',
          title: uni.name,
          subtitle: `University · ${uni.code} · ${uni.aisheCode ?? uni.id}`,
          meta: `${colCount} Institutes · ${uni.city}`,
          route: { type: 'university', universityId: uni.id },
        });
      }
    }

    // 3. Colleges, Schools & Skill Institutes
    for (const col of state.colleges) {
      const parentUni = state.universities.find((u) => u.id === col.universityId);
      const hay = `${col.name} ${col.code} ${col.id} ${col.aisheCode ?? ''} ${col.district} ${col.institutionType ?? ''} ${parentUni?.code ?? ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        const crsCount = state.courses.filter((c) => c.collegeId === col.id).length;
        list.push({
          id: `col-${col.id}`,
          category: 'institutes',
          title: col.name,
          subtitle: `${col.institutionType ?? col.category} · ${col.code} · ${parentUni?.code ?? ''}`,
          meta: `${crsCount} Branches · ${col.district}`,
          route: { type: 'college', collegeId: col.id },
        });
      }
    }

    // 4. Branches & Programmes
    for (const crs of state.courses) {
      const col = state.colleges.find((c) => c.id === crs.collegeId);
      const hay = `${crs.name} ${crs.code} ${crs.department} ${crs.level} ${col?.name ?? ''}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `crs-${crs.id}`,
          category: 'courses',
          title: crs.name,
          subtitle: `${crs.code} · ${crs.level} · ${col?.name ?? 'Campus'}`,
          meta: `${crs.filledSeats}/${crs.totalSeats} seats`,
          route: { type: 'course', courseId: crs.id },
        });
      }
    }

    // 5. Admission Applications
    const appsPool = isStudent
      ? state.applications.filter((a) => a.studentId === currentUser?.studentId)
      : state.applications;

    for (const app of appsPool) {
      const hay = `${app.id} ${app.studentName} ${app.studentId} ${app.stream} ${app.category} ${app.status}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `app-${app.id}`,
          category: 'applications',
          title: `${app.id} — ${app.studentName}`,
          subtitle: `${app.stream} · ${app.category} · ${app.percentageMarks.toFixed(1)}%`,
          meta: app.status,
          route: { type: 'application', applicationId: app.id },
        });
      }
    }

    // 6. Payments & Grievances
    const paysPool = isStudent
      ? state.payments.filter((p) => p.studentId === currentUser?.studentId)
      : state.payments;

    for (const pay of paysPool) {
      const hay = `${pay.id} ${pay.gatewayRef} ${pay.studentName} ${pay.purpose} ${pay.status}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `pay-${pay.id}`,
          category: 'finance',
          title: `${pay.id} — INR ${pay.amount.toLocaleString('en-IN')}`,
          subtitle: `${pay.studentName} · ${pay.purpose} · ${pay.gatewayRef}`,
          meta: pay.status,
          route: { type: 'payment', paymentId: pay.id },
        });
      }
    }

    const ticketsPool = isStudent
      ? state.grievances.filter((g) => g.studentId === currentUser?.studentId)
      : state.grievances;

    for (const tkt of ticketsPool) {
      const hay = `${tkt.id} ${tkt.subject} ${tkt.studentName} ${tkt.category} ${tkt.status}`.toLowerCase();
      if (!q || hay.includes(q)) {
        list.push({
          id: `grv-${tkt.id}`,
          category: 'finance',
          title: `${tkt.id} — ${tkt.subject}`,
          subtitle: `${tkt.studentName} · ${tkt.category}`,
          meta: tkt.status,
          route: { type: 'grievance', grievanceId: tkt.id },
        });
      }
    }

    return list;
  }, [query, state, isStudent, currentUser?.studentId]);

  const counts = useMemo(() => {
    const c: Record<SearchCategory, number> = {
      ALL: allResults.length,
      students: 0,
      institutes: 0,
      courses: 0,
      applications: 0,
      finance: 0,
    };
    for (const r of allResults) {
      c[r.category] += 1;
    }
    return c;
  }, [allResults]);

  const visibleResults = useMemo(() => {
    const filtered = category === 'ALL' ? allResults : allResults.filter((r) => r.category === category);
    return filtered.slice(0, query.trim() ? 30 : 12);
  }, [allResults, category, query]);

  if (!open) return null;

  const getCategoryIcon = (item: SearchResultItem) => {
    switch (item.route.type) {
      case 'student':
        return <User className="w-4 h-4 text-[#0F294A]" />;
      case 'university':
        return <Building2 className="w-4 h-4 text-[#C2571A]" />;
      case 'college':
        return <GraduationCap className="w-4 h-4 text-[#0F766E]" />;
      case 'course':
        return <BookOpen className="w-4 h-4 text-[#0F294A]" />;
      case 'application':
        return <FileText className="w-4 h-4 text-[#C2571A]" />;
      case 'payment':
        return <CreditCard className="w-4 h-4 text-[#15803D]" />;
      case 'grievance':
        return <Headphones className="w-4 h-4 text-[#B91C1C]" />;
      default:
        return <Search className="w-4 h-4 text-[#64748B]" />;
    }
  };

  const handleOpenItem = (route: DetailRoute) => {
    onClose();
    if (isStudent && route.type === 'student' && onNavigateSection) {
      onNavigateSection('profile');
      return;
    }
    onSelectDetail(route);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#091B33]/60 backdrop-blur-[2px] px-4 pt-12 sm:pt-20 pb-6"
      role="dialog"
      aria-modal="true"
      aria-label="Global Portal Search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-[#CBD5E1] bg-white shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E2E8F0] flex items-center gap-3">
          <Search className="w-5 h-5 text-[#0F294A] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isStudent
                ? 'Search universities, colleges, branches, or your applications...'
                : 'Search student name, 12-digit APAAR ID, institute code, branch, app ID...'
            }
            className="flex-1 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none bg-transparent min-w-0"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            title="Close (Esc)"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 sm:px-5 py-2 bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'ALL', label: 'All Results' },
              { id: 'students', label: 'Students & APAAR' },
              { id: 'institutes', label: 'Institutes' },
              { id: 'courses', label: 'Branches' },
              { id: 'applications', label: 'Applications' },
              { id: 'finance', label: 'Finance & Desk' },
            ] as const
          ).map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'text-[#475569] hover:bg-white hover:text-[#0F294A]'
                }`}
              >
                {tab.label}{' '}
                <span className={`font-mono text-[11px] ${active ? 'text-[#CBD5E1]' : 'text-[#94A3B8]'}`}>
                  ({counts[tab.id]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
          {!query.trim() && (
            <div className="px-5 py-2.5 bg-[#F8FAFC]/70 text-[11px] font-semibold text-[#64748B] flex items-center justify-between">
              <span>Quick Directory Access</span>
              <span className="inline-flex items-center gap-1 font-mono text-[#0F294A]">
                <Fingerprint className="w-3.5 h-3.5 text-[#0F766E]" />
                <span>APAAR ID search enabled</span>
              </span>
            </div>
          )}

          {visibleResults.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleOpenItem(item.route)}
              className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F8FAFC] transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#F1F5F9] group-hover:bg-white border border-[#E2E8F0] flex items-center justify-center shrink-0">
                  {getCategoryIcon(item)}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A] group-hover:text-[#0F294A] truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-[#64748B] font-mono truncate mt-0.5">{item.subtitle}</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="hidden sm:inline text-xs font-medium text-[#475569]">{item.meta}</span>
                <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#C2571A] transition-colors" />
              </div>
            </button>
          ))}

          {visibleResults.length === 0 && (
            <div className="px-6 py-12 text-center space-y-1.5">
              <div className="text-sm font-semibold text-[#0F294A]">No matching records found</div>
              <p className="text-xs text-[#64748B]">
                Try searching by a 12-digit APAAR ID, student name, institute code (e.g. SCU-SXC), or application ID.
              </p>
            </div>
          )}
        </div>

        {/* Footer with Dual Close Control & Hints */}
        <div className="px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3 text-xs">
          <div className="text-[#64748B] hidden sm:flex items-center gap-3">
            <span>
              Press <kbd className="px-1.5 py-0.5 font-mono text-[11px] bg-white border border-[#CBD5E1] rounded">Esc</kbd> to close
            </span>
            <span>·</span>
            <span>Showing {visibleResults.length} of {counts[category]}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto min-h-[34px] px-4 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
