import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileJson,
  Printer,
  Filter,
  Calendar,
  Building2,
  BookOpen,
  IndianRupee,
  Award,
  Headphones,
  Users,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { ROLE_LABELS } from '../../i18n/translations';
import { PaginationBar } from '../PaginationBar';
import { formatDateDDMMYYYY } from '../../utils/dateFormat';
import { ACADEMIC_YEAR_OPTIONS, formatSessionShort } from '../../data/annualLifecycleSeed';
import { computeGrievanceSlaAnalytics } from '../../utils/grievanceSla';

type ReportTypeId =
  | 'seat_matrix'
  | 'category_roster'
  | 'fee_reconciliation'
  | 'merit_cutoff'
  | 'exam_summary'
  | 'grievance_sla'
  | 'student_master';

interface ReportDefinition {
  id: ReportTypeId;
  code: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

const REPORT_CATALOG: ReportDefinition[] = [
  {
    id: 'seat_matrix',
    code: 'STAT-RPT-01',
    title: 'Seat Matrix & Vacancy Statement',
    subtitle: 'Intake, filled seats, vacancies, occupancy %, and fee structure per programme.',
    icon: Building2,
  },
  {
    id: 'category_roster',
    code: 'STAT-RPT-02',
    title: 'Category Reservation & Roster Compliance',
    subtitle: 'Statutory category-wise intake breakdown (General, OBC, SC, ST, EWS) & average marks.',
    icon: ShieldCheck,
  },
  {
    id: 'fee_reconciliation',
    code: 'STAT-RPT-03',
    title: 'Fee Collection & Refund Reconciliation',
    subtitle: 'Verified revenue, pending dues, refunds processed, and blocked duplicate callbacks.',
    icon: IndianRupee,
  },
  {
    id: 'merit_cutoff',
    code: 'STAT-RPT-04',
    title: 'Merit Cut-Off & Selection Summary',
    subtitle: 'Provisional & final merit lists, General/Reserved cut-offs, selected & waitlisted counts.',
    icon: Award,
  },
  {
    id: 'exam_summary',
    code: 'STAT-RPT-05',
    title: 'Examination Attendance & Result Summary',
    subtitle: 'Exam dates, attendance compliance, admit cards issued, results & revaluation counts.',
    icon: BookOpen,
  },
  {
    id: 'grievance_sla',
    code: 'STAT-RPT-06',
    title: 'Grievance SLA Compliance & Ageing',
    subtitle: 'Department queue backlog, escalations, resolution rate, and SLA breach tracking.',
    icon: Headphones,
  },
  {
    id: 'student_master',
    code: 'STAT-RPT-07',
    title: 'Student Admission Master Register',
    subtitle: 'Complete register highlighting submission dates, subjects, marks, fees, ABC ID & Reg No.',
    icon: Users,
  },
];

interface ReportColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
  highlight?: 'date' | 'fee' | 'subject' | 'code';
}

interface BuiltReport {
  columns: ReportColumn[];
  rows: Array<Record<string, string | number | undefined>>;
  totalsRow?: Record<string, string | number | undefined>;
  kpis: Array<{ label: string; value: string; tone?: 'navy' | 'emerald' | 'amber' | 'saffron' }>;
}

function escapeCsvCell(val: string | number | undefined): string {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ReportGeneratorView: React.FC = () => {
  const {
    state,
    currentUser,
    notify,
    selectedSessionId,
    setSelectedSessionId,
    getCourseSeatsForSession,
    getCourseFeeForSession,
  } = usePortal();

  const lockedUni = currentUser?.universityId ?? '';
  const lockedCol = currentUser?.collegeId ?? '';

  const [reportId, setReportId] = useState<ReportTypeId>('seat_matrix');
  const [selectedUni, setSelectedUni] = useState<string>(lockedUni || 'ALL');
  const [selectedCol, setSelectedCol] = useState<string>(lockedCol || 'ALL');
  const [selectedCourse, setSelectedCourse] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [grievanceBreakdown, setGrievanceBreakdown] = useState<'category' | 'university' | 'college'>('category');
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  const effectiveUni = lockedUni || selectedUni;
  const effectiveCol = lockedCol || selectedCol;

  const availableColleges = useMemo(
    () =>
      state.colleges.filter((c) => {
        if (lockedCol) return c.id === lockedCol;
        if (effectiveUni !== 'ALL') return c.universityId === effectiveUni;
        return true;
      }),
    [state.colleges, lockedCol, effectiveUni]
  );

  const availableCourses = useMemo(
    () =>
      state.courses.filter((c) => {
        if (effectiveCol !== 'ALL') return c.collegeId === effectiveCol;
        if (effectiveUni !== 'ALL') return c.universityId === effectiveUni;
        return true;
      }),
    [state.courses, effectiveUni, effectiveCol]
  );

  const inDateRange = (isoDate?: string) => {
    if (!isoDate) return true;
    const d = isoDate.slice(0, 10);
    if (dateFrom && d < dateFrom) return false;
    if (dateTo && d > dateTo) return false;
    return true;
  };

  const activeDef = REPORT_CATALOG.find((r) => r.id === reportId) ?? REPORT_CATALOG[0];

  const builtReport = useMemo<BuiltReport>(() => {
    const uniMap = new Map(state.universities.map((u) => [u.id, u]));
    const colMap = new Map(state.colleges.map((c) => [c.id, c]));
    const crsMap = new Map(state.courses.map((c) => [c.id, c]));
    const stuMap = new Map(state.students.map((s) => [s.id, s]));

    const targetSession = selectedSessionId === 'ALL' ? 'SES-2026-27' : selectedSessionId;

    const filteredCourses = state.courses.filter((c) => {
      if (effectiveUni !== 'ALL' && c.universityId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && c.collegeId !== effectiveCol) return false;
      if (selectedCourse !== 'ALL' && c.id !== selectedCourse) return false;
      return true;
    });

    const filteredApps = state.applications.filter((a) => {
      if (selectedSessionId !== 'ALL' && a.sessionId !== selectedSessionId) return false;
      const uId = a.allottedUniversityId ?? a.preferences[0]?.universityId;
      const cId = a.allottedCollegeId ?? a.preferences[0]?.collegeId;
      const crsId = a.allottedCourseId ?? a.preferences[0]?.courseId;
      if (effectiveUni !== 'ALL' && uId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && cId !== effectiveCol) return false;
      if (selectedCourse !== 'ALL' && crsId !== selectedCourse) return false;
      return inDateRange(a.submittedAt);
    });

    const filteredPayments = state.payments.filter((p) => {
      if (selectedSessionId !== 'ALL' && (p.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (effectiveUni !== 'ALL' && p.universityId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && p.collegeId !== effectiveCol) return false;
      return inDateRange(p.createdAt);
    });

    const filteredMerit = state.meritLists.filter((m) => {
      if (selectedSessionId !== 'ALL' && m.sessionId !== selectedSessionId) return false;
      if (effectiveUni !== 'ALL' && m.universityId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && m.collegeId !== effectiveCol) return false;
      if (selectedCourse !== 'ALL' && m.courseId !== selectedCourse) return false;
      return inDateRange(m.publishedAt);
    });

    const filteredExams = state.examApplications.filter((e) => {
      if (selectedSessionId !== 'ALL' && (e.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (effectiveUni !== 'ALL' && e.universityId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && e.collegeId !== effectiveCol) return false;
      if (selectedCourse !== 'ALL' && e.courseId !== selectedCourse) return false;
      return true;
    });

    const filteredGrievances = state.grievances.filter((g) => {
      if (selectedSessionId !== 'ALL' && (g.sessionId ?? 'SES-2026-27') !== selectedSessionId) return false;
      if (effectiveUni !== 'ALL' && g.universityId !== effectiveUni) return false;
      if (effectiveCol !== 'ALL' && g.collegeId !== effectiveCol) return false;
      return inDateRange(g.createdAt);
    });

    switch (reportId) {
      case 'seat_matrix': {
        const rows = filteredCourses.map((c) => {
          const seatInfo = getCourseSeatsForSession(c.id, targetSession);
          const feeInfo = getCourseFeeForSession(c.id, targetSession);
          const vacant = Math.max(0, seatInfo.totalSeats - c.filledSeats);
          const occ = seatInfo.totalSeats > 0 ? Math.round((c.filledSeats / seatInfo.totalSeats) * 100) : 0;
          const estFee = c.filledSeats * feeInfo.admissionFee;
          return {
            code: c.code,
            programme: `${c.name} (${c.level})`,
            institution: `${colMap.get(c.collegeId)?.name ?? c.collegeId} · ${uniMap.get(c.universityId)?.code ?? ''}`,
            subjects: c.subjects.slice(0, 3).join(', '),
            totalSeats: seatInfo.totalSeats,
            filledSeats: c.filledSeats,
            vacantSeats: vacant,
            occupancy: `${occ}%`,
            fees: `App INR ${feeInfo.applicationFee} / Adm INR ${feeInfo.admissionFee.toLocaleString('en-IN')} (${feeInfo.version})`,
            estCollection: `INR ${estFee.toLocaleString('en-IN')}`,
          };
        });
        const totalIntake = rows.reduce((s, r) => s + Number(r.totalSeats), 0);
        const totalFilled = rows.reduce((s, r) => s + Number(r.filledSeats), 0);
        const totalVacant = Math.max(0, totalIntake - totalFilled);
        const avgOcc = totalIntake > 0 ? Math.round((totalFilled / totalIntake) * 100) : 0;
        const totalEst = filteredCourses.reduce(
          (s, c) => s + c.filledSeats * getCourseFeeForSession(c.id, targetSession).admissionFee,
          0
        );

        return {
          columns: [
            { key: 'code', label: 'Code', highlight: 'code' },
            { key: 'programme', label: 'Programme' },
            { key: 'institution', label: 'College & University' },
            { key: 'subjects', label: 'Core Subjects', highlight: 'subject' },
            { key: 'totalSeats', label: 'Intake', align: 'right' },
            { key: 'filledSeats', label: 'Filled', align: 'right' },
            { key: 'vacantSeats', label: 'Vacant', align: 'right' },
            { key: 'occupancy', label: 'Occupancy', align: 'right' },
            { key: 'fees', label: 'Fee Structure', highlight: 'fee' },
            { key: 'estCollection', label: 'Est. Admission Fee', align: 'right', highlight: 'fee' },
          ],
          rows,
          totalsRow: {
            code: 'TOTAL',
            programme: `${filteredCourses.length} Programmes`,
            institution: 'Consolidated Scope',
            subjects: '—',
            totalSeats: totalIntake,
            filledSeats: totalFilled,
            vacantSeats: totalVacant,
            occupancy: `${avgOcc}%`,
            fees: '—',
            estCollection: `INR ${totalEst.toLocaleString('en-IN')}`,
          },
          kpis: [
            { label: 'Total Intake Capacity', value: totalIntake.toLocaleString('en-IN'), tone: 'navy' },
            { label: 'Filled Seats', value: totalFilled.toLocaleString('en-IN'), tone: 'emerald' },
            { label: 'Vacant Seats', value: totalVacant.toLocaleString('en-IN'), tone: 'amber' },
            { label: 'Overall Occupancy', value: `${avgOcc}%`, tone: 'saffron' },
          ],
        };
      }

      case 'category_roster': {
        const categories: Array<'General' | 'OBC' | 'SC' | 'ST' | 'EWS'> = ['General', 'OBC', 'SC', 'ST', 'EWS'];
        const totalApps = Math.max(1, filteredApps.length);
        const rows = categories.map((cat) => {
          const group = filteredApps.filter((a) => a.category === cat);
          const eligible = group.filter((a) =>
            ['eligible', 'merit_selected', 'waitlisted', 'admission_confirmed', 'registered'].includes(a.status)
          ).length;
          const selected = group.filter((a) =>
            ['merit_selected', 'admission_confirmed', 'registered'].includes(a.status)
          ).length;
          const confirmed = group.filter((a) => ['admission_confirmed', 'registered'].includes(a.status)).length;
          const avgMarks =
            group.length > 0 ? (group.reduce((s, a) => s + a.percentageMarks, 0) / group.length).toFixed(1) : '0.0';
          const share = ((group.length / totalApps) * 100).toFixed(1);
          return {
            category: cat,
            applicants: group.length,
            share: `${share}%`,
            eligible,
            selected,
            confirmed,
            avgMarks: `${avgMarks}%`,
          };
        });
        const totalConfirmed = filteredApps.filter((a) => ['admission_confirmed', 'registered'].includes(a.status)).length;
        const reservedShare = (
          (filteredApps.filter((a) => a.category !== 'General').length / totalApps) *
          100
        ).toFixed(1);
        const overallAvg =
          filteredApps.length > 0
            ? (filteredApps.reduce((s, a) => s + a.percentageMarks, 0) / filteredApps.length).toFixed(1)
            : '0.0';

        return {
          columns: [
            { key: 'category', label: 'Reservation Category', highlight: 'code' },
            { key: 'applicants', label: 'Total Applicants', align: 'right' },
            { key: 'share', label: 'Share %', align: 'right' },
            { key: 'eligible', label: 'Eligible', align: 'right' },
            { key: 'selected', label: 'Merit Selected', align: 'right' },
            { key: 'confirmed', label: 'Confirmed / Registered', align: 'right' },
            { key: 'avgMarks', label: 'Avg Qualifying %', align: 'right' },
          ],
          rows,
          totalsRow: {
            category: 'ALL CATEGORIES',
            applicants: filteredApps.length,
            share: '100.0%',
            eligible: rows.reduce((s, r) => s + Number(r.eligible), 0),
            selected: rows.reduce((s, r) => s + Number(r.selected), 0),
            confirmed: totalConfirmed,
            avgMarks: `${overallAvg}%`,
          },
          kpis: [
            { label: 'Total Screened Applicants', value: String(filteredApps.length), tone: 'navy' },
            { label: 'Reserved Category Share', value: `${reservedShare}%`, tone: 'saffron' },
            { label: 'Confirmed / Enrolled', value: String(totalConfirmed), tone: 'emerald' },
            { label: 'Cohort Avg Marks', value: `${overallAvg}%`, tone: 'amber' },
          ],
        };
      }

      case 'fee_reconciliation': {
        const purposes: Array<
          'Application Fee' | 'Admission Fee' | 'Annual Promotion / Tuition Fee' | 'Examination Fee' | 'Revaluation Fee'
        > = [
          'Application Fee',
          'Admission Fee',
          'Annual Promotion / Tuition Fee',
          'Examination Fee',
          'Revaluation Fee',
        ];
        const rows = purposes.map((purpose) => {
          const list = filteredPayments.filter((p) => p.purpose === purpose);
          const verified = list.filter((p) => p.status === 'Verified');
          const pending = list.filter((p) => p.status === 'Pending');
          const failed = list.filter((p) => p.status === 'Failed' || p.status === 'Refunded');
          const verifiedAmt = verified.reduce((s, p) => s + p.amount, 0);
          const pendingAmt = pending.reduce((s, p) => s + p.amount, 0);
          const blocked = list.reduce((s, p) => s + p.duplicateAttemptsBlocked, 0);
          return {
            purpose,
            totalTxns: list.length,
            verifiedTxns: verified.length,
            verifiedAmt: `INR ${verifiedAmt.toLocaleString('en-IN')}`,
            pendingTxns: pending.length,
            pendingAmt: `INR ${pendingAmt.toLocaleString('en-IN')}`,
            failedOrRefunded: failed.length,
            blockedDuplicates: blocked,
          };
        });
        const totalVerifiedAmt = filteredPayments
          .filter((p) => p.status === 'Verified')
          .reduce((s, p) => s + p.amount, 0);
        const totalPendingAmt = filteredPayments
          .filter((p) => p.status === 'Pending')
          .reduce((s, p) => s + p.amount, 0);
        const totalBlocked = filteredPayments.reduce((s, p) => s + p.duplicateAttemptsBlocked, 0);
        const pendingRefunds = state.refunds.filter((r) => r.status === 'Pending').length;

        return {
          columns: [
            { key: 'purpose', label: 'Fee Head / Purpose', highlight: 'code' },
            { key: 'totalTxns', label: 'Total Txns', align: 'right' },
            { key: 'verifiedTxns', label: 'Verified Txns', align: 'right' },
            { key: 'verifiedAmt', label: 'Verified Collection', align: 'right', highlight: 'fee' },
            { key: 'pendingTxns', label: 'Pending Txns', align: 'right' },
            { key: 'pendingAmt', label: 'Pending Value', align: 'right', highlight: 'fee' },
            { key: 'failedOrRefunded', label: 'Failed / Refunded', align: 'right' },
            { key: 'blockedDuplicates', label: 'Duplicate Blocks', align: 'right' },
          ],
          rows,
          totalsRow: {
            purpose: 'CONSOLIDATED LEDGER',
            totalTxns: filteredPayments.length,
            verifiedTxns: filteredPayments.filter((p) => p.status === 'Verified').length,
            verifiedAmt: `INR ${totalVerifiedAmt.toLocaleString('en-IN')}`,
            pendingTxns: filteredPayments.filter((p) => p.status === 'Pending').length,
            pendingAmt: `INR ${totalPendingAmt.toLocaleString('en-IN')}`,
            failedOrRefunded: filteredPayments.filter((p) => p.status === 'Failed' || p.status === 'Refunded').length,
            blockedDuplicates: totalBlocked,
          },
          kpis: [
            { label: 'Verified Collection', value: `INR ${totalVerifiedAmt.toLocaleString('en-IN')}`, tone: 'emerald' },
            { label: 'Pending Gateway Settlement', value: `INR ${totalPendingAmt.toLocaleString('en-IN')}`, tone: 'amber' },
            { label: 'Duplicate Callbacks Blocked', value: String(totalBlocked), tone: 'navy' },
            { label: 'Pending Refund Requests', value: String(pendingRefunds), tone: 'saffron' },
          ],
        };
      }

      case 'merit_cutoff': {
        const rows = filteredMerit.map((m) => {
          const crs = crsMap.get(m.courseId);
          const col = colMap.get(m.collegeId);
          const selected = m.entries.filter((e) => e.allocationStatus === 'Selected' || e.allocationStatus === 'Confirmed').length;
          const waitlisted = m.entries.filter((e) => e.allocationStatus === 'Waitlisted').length;
          return {
            id: m.id,
            programme: crs?.name ?? m.courseId,
            college: col?.name ?? m.collegeId,
            listType: `${m.listType} (${m.status})`,
            publishedDate: m.publishedAt ? formatDateDDMMYYYY(m.publishedAt) : 'Draft — Unpublished',
            cutoffGen: `${m.cutoffGeneral}%`,
            cutoffRes: `${m.cutoffReserved}%`,
            ranked: m.entries.length,
            selected,
            waitlisted,
          };
        });
        const totalRanked = filteredMerit.reduce((s, m) => s + m.entries.length, 0);
        const totalPublished = filteredMerit.filter((m) => m.status === 'Published').length;
        const avgGenCutoff =
          filteredMerit.length > 0
            ? (filteredMerit.reduce((s, m) => s + m.cutoffGeneral, 0) / filteredMerit.length).toFixed(1)
            : '0.0';

        return {
          columns: [
            { key: 'id', label: 'Merit List ID', highlight: 'code' },
            { key: 'programme', label: 'Programme' },
            { key: 'college', label: 'College' },
            { key: 'listType', label: 'Type & Status' },
            { key: 'publishedDate', label: 'Publication Date', highlight: 'date' },
            { key: 'cutoffGen', label: 'Gen Cutoff', align: 'right' },
            { key: 'cutoffRes', label: 'Res Cutoff', align: 'right' },
            { key: 'ranked', label: 'Ranked', align: 'right' },
            { key: 'selected', label: 'Selected', align: 'right' },
            { key: 'waitlisted', label: 'Waitlisted', align: 'right' },
          ],
          rows,
          totalsRow: {
            id: 'SUMMARY',
            programme: `${filteredMerit.length} Merit Lists`,
            college: `${totalPublished} Published`,
            listType: '—',
            publishedDate: '—',
            cutoffGen: `Avg ${avgGenCutoff}%`,
            cutoffRes: '—',
            ranked: totalRanked,
            selected: rows.reduce((s, r) => s + Number(r.selected), 0),
            waitlisted: rows.reduce((s, r) => s + Number(r.waitlisted), 0),
          },
          kpis: [
            { label: 'Total Merit Lists', value: String(filteredMerit.length), tone: 'navy' },
            { label: 'Published Lists', value: String(totalPublished), tone: 'emerald' },
            { label: 'Total Ranked Candidates', value: String(totalRanked), tone: 'saffron' },
            { label: 'Avg General Cutoff', value: `${avgGenCutoff}%`, tone: 'amber' },
          ],
        };
      }

      case 'exam_summary': {
        const rows = filteredExams.map((ex) => {
          const crs = crsMap.get(ex.courseId);
          return {
            examId: ex.id,
            student: `${ex.studentName} (${ex.registrationNumber})`,
            programme: `${crs?.name ?? ex.courseId} · ${ex.semester}`,
            subjects: ex.subjects.join(', '),
            examDates: ex.examDateRange ?? '14 Dec 2026 – 22 Dec 2026',
            attendance: `${ex.attendancePercent}%`,
            examFee: `INR ${(crs?.examFee ?? 1000).toLocaleString('en-IN')} (${ex.feeStatus})`,
            status: ex.status,
            result: ex.publishedScore
              ? `SGPA ${ex.publishedScore.sgpa} (${ex.publishedScore.grade})`
              : ex.admitCardNumber ?? 'Pending Admit Card',
          };
        });
        const admitCount = filteredExams.filter((e) => Boolean(e.admitCardNumber)).length;
        const resultCount = filteredExams.filter((e) => Boolean(e.publishedScore)).length;
        const revalCount = filteredExams.filter((e) => Boolean(e.revaluationRequest)).length;
        const avgAtt =
          filteredExams.length > 0
            ? (filteredExams.reduce((s, e) => s + e.attendancePercent, 0) / filteredExams.length).toFixed(1)
            : '0.0';

        return {
          columns: [
            { key: 'examId', label: 'Exam Form ID', highlight: 'code' },
            { key: 'student', label: 'Student & Enrolment No.' },
            { key: 'programme', label: 'Programme & Sem' },
            { key: 'subjects', label: 'Registered Papers', highlight: 'subject' },
            { key: 'examDates', label: 'Exam Schedule', highlight: 'date' },
            { key: 'attendance', label: 'Attendance', align: 'right' },
            { key: 'examFee', label: 'Exam Fee', highlight: 'fee' },
            { key: 'status', label: 'Status' },
            { key: 'result', label: 'Admit Card / SGPA' },
          ],
          rows,
          totalsRow: {
            examId: 'TOTAL',
            student: `${filteredExams.length} Candidates`,
            programme: '—',
            subjects: '—',
            examDates: '—',
            attendance: `Avg ${avgAtt}%`,
            examFee: '—',
            status: `${admitCount} Admit Cards`,
            result: `${resultCount} Results / ${revalCount} Reval`,
          },
          kpis: [
            { label: 'Registered Exam Forms', value: String(filteredExams.length), tone: 'navy' },
            { label: 'Admit Cards Issued', value: String(admitCount), tone: 'emerald' },
            { label: 'Avg Attendance', value: `${avgAtt}%`, tone: 'amber' },
            { label: 'Revaluation Requests', value: String(revalCount), tone: 'saffron' },
          ],
        };
      }

      case 'grievance_sla': {
        const analytics = computeGrievanceSlaAnalytics(
          filteredGrievances,
          state.universities,
          state.colleges,
          state.grievanceSlaPolicies
        );
        const sourceRows =
          grievanceBreakdown === 'university'
            ? analytics.byUniversity
            : grievanceBreakdown === 'college'
              ? analytics.byCollege
              : analytics.byCategory;

        const dimLabel =
          grievanceBreakdown === 'university'
            ? 'University'
            : grievanceBreakdown === 'college'
              ? 'College / Institution'
              : 'Grievance Category';

        const rows = sourceRows.map((item) => ({
          dimension: item.label,
          total: item.total,
          b03: item.bucket0to3,
          b47: item.bucket4to7,
          b815: item.bucket8to15,
          b15p: item.bucket15Plus,
          escalated: item.escalated,
          resolved: item.resolved,
          compliance: `${item.slaCompliancePct}%`,
          avgDays: `${item.avgResolutionDays.toFixed(1)}d`,
        }));

        return {
          columns: [
            { key: 'dimension', label: dimLabel, highlight: 'code' },
            { key: 'total', label: 'Total', align: 'right' },
            { key: 'b03', label: '0–3 Days', align: 'right' },
            { key: 'b47', label: '4–7 Days', align: 'right' },
            { key: 'b815', label: '8–15 Days', align: 'right' },
            { key: 'b15p', label: '15+ Overdue', align: 'right' },
            { key: 'escalated', label: 'Escalated', align: 'right' },
            { key: 'resolved', label: 'Resolved / Closed', align: 'right' },
            { key: 'compliance', label: 'SLA Compliance', align: 'right' },
            { key: 'avgDays', label: 'Avg Resolution', align: 'right' },
          ],
          rows,
          totalsRow: {
            dimension: `CONSOLIDATED (${grievanceBreakdown.toUpperCase()})`,
            total: analytics.total,
            b03: analytics.ageingBuckets['0–3 Days'],
            b47: analytics.ageingBuckets['4–7 Days'],
            b815: analytics.ageingBuckets['8–15 Days'],
            b15p: analytics.ageingBuckets['15+ Days Overdue'],
            escalated: analytics.escalated,
            resolved: analytics.resolvedOrClosed,
            compliance: `${analytics.slaCompliancePct}%`,
            avgDays: `${analytics.avgResolutionDays.toFixed(1)}d`,
          },
          kpis: [
            { label: 'SLA Compliance %', value: `${analytics.slaCompliancePct}%`, tone: 'emerald' },
            { label: 'Avg Resolution Time', value: `${analytics.avgResolutionDays.toFixed(1)} Days`, tone: 'navy' },
            { label: 'Escalated Cases', value: String(analytics.escalated), tone: 'saffron' },
            {
              label: '15+ Days Overdue',
              value: String(analytics.ageingBuckets['15+ Days Overdue']),
              tone: 'amber',
            },
          ],
        };
      }

      case 'student_master':
      default: {
        const rows = filteredApps.map((a) => {
          const stu = stuMap.get(a.studentId);
          const crs = crsMap.get(a.allottedCourseId ?? a.preferences[0]?.courseId ?? '');
          const col = colMap.get(a.allottedCollegeId ?? a.preferences[0]?.collegeId ?? '');
          return {
            appId: a.id,
            student: `${a.studentName} (${a.studentId})`,
            abcAndCat: `${stu?.abcId ?? '—'} · ${a.category}`,
            submittedDate: formatDateDDMMYYYY(a.submittedAt),
            programme: `${crs?.name ?? '—'} (${col?.code ?? '—'})`,
            subjects: a.subjectsStudied.slice(0, 4).join(', '),
            marks: `${a.percentageMarks}%`,
            fees: `App INR ${a.applicationFee} (${a.paymentStatus}) / Adm INR ${(crs?.admissionFee ?? 0).toLocaleString('en-IN')}`,
            status: a.status.replace(/_/g, ' '),
            regNo: a.registrationNumber ?? 'Pending',
          };
        });
        const verifiedCount = filteredApps.filter((a) => a.paymentStatus === 'Verified').length;
        const registeredCount = filteredApps.filter((a) => Boolean(a.registrationNumber)).length;
        const appFeeSum = filteredApps.reduce((s, a) => s + a.applicationFee, 0);

        return {
          columns: [
            { key: 'appId', label: 'Application ID', highlight: 'code' },
            { key: 'student', label: 'Student Name & ID' },
            { key: 'abcAndCat', label: 'ABC ID & Category' },
            { key: 'submittedDate', label: 'Submitted Date', highlight: 'date' },
            { key: 'programme', label: 'Programme & College' },
            { key: 'subjects', label: 'Subjects Studied', highlight: 'subject' },
            { key: 'marks', label: 'Marks %', align: 'right' },
            { key: 'fees', label: 'Application & Admission Fees', highlight: 'fee' },
            { key: 'status', label: 'Status' },
            { key: 'regNo', label: 'University Reg. No.', highlight: 'code' },
          ],
          rows,
          totalsRow: {
            appId: 'TOTAL',
            student: `${filteredApps.length} Records`,
            abcAndCat: '—',
            submittedDate: '—',
            programme: '—',
            subjects: '—',
            marks: '—',
            fees: `App Fees Total INR ${appFeeSum.toLocaleString('en-IN')}`,
            status: `${verifiedCount} Paid`,
            regNo: `${registeredCount} Registered`,
          },
          kpis: [
            { label: 'Master Register Rows', value: String(filteredApps.length), tone: 'navy' },
            { label: 'Verified Fee Payments', value: String(verifiedCount), tone: 'emerald' },
            { label: 'Issued Reg. Numbers', value: String(registeredCount), tone: 'saffron' },
            { label: 'Application Fee Sum', value: `INR ${appFeeSum.toLocaleString('en-IN')}`, tone: 'amber' },
          ],
        };
      }
    }
  }, [
    reportId,
    state,
    selectedSessionId,
    getCourseSeatsForSession,
    getCourseFeeForSession,
    effectiveUni,
    effectiveCol,
    selectedCourse,
    dateFrom,
    dateTo,
    grievanceBreakdown,
  ]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(builtReport.rows.length / pageSize)));
  const visibleRows = builtReport.rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const reportRefNo = `${activeDef.code}-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;
  const generatedTimestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handleExportCsv = () => {
    const header = builtReport.columns.map((c) => escapeCsvCell(c.label)).join(',');
    const body = builtReport.rows.map((r) =>
      builtReport.columns.map((c) => escapeCsvCell(r[c.key])).join(',')
    );
    if (builtReport.totalsRow) {
      body.push(
        builtReport.columns.map((c) => escapeCsvCell(builtReport.totalsRow?.[c.key])).join(',')
      );
    }
    const csv = `\uFEFF${[header, ...body].join('\n')}`;
    triggerDownload(`${reportRefNo}_${reportId}.csv`, csv, 'text/csv;charset=utf-8');
    notify(`Exported ${builtReport.rows.length} rows to Excel-ready CSV (${reportRefNo}.csv).`, 'success');
  };

  const handleExportJson = () => {
    const payload = {
      reportRef: reportRefNo,
      title: activeDef.title,
      generatedAt: new Date().toISOString(),
      generatedBy: currentUser?.name ?? 'Authorized Officer',
      filters: {
        universityId: effectiveUni,
        collegeId: effectiveCol,
        courseId: selectedCourse,
        dateFrom: dateFrom || null,
        dateTo: dateTo || null,
      },
      summaryKpis: builtReport.kpis,
      totals: builtReport.totalsRow ?? null,
      records: builtReport.rows,
    };
    triggerDownload(`${reportRefNo}_${reportId}.json`, JSON.stringify(payload, null, 2), 'application/json');
    notify(`Exported structured JSON report (${reportRefNo}.json).`, 'success');
  };

  const resetFilters = () => {
    if (!lockedUni) setSelectedUni('ALL');
    if (!lockedCol) setSelectedCol('ALL');
    setSelectedCourse('ALL');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]" style={{ fontFamily: 'var(--font-display)' }}>
            Statutory & Operational Report Generator
          </h1>
          <p className="text-xs text-[#475569] mt-0.5">
            Generate audit-stamped institutional statements with dynamic filters and Excel CSV, JSON, or Print-to-PDF export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#15803D] text-white text-xs font-semibold hover:bg-[#166534] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export CSV (Excel)</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] text-xs font-semibold hover:bg-[#F8FAFC] cursor-pointer"
          >
            <FileJson className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163A66] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {REPORT_CATALOG.map((rep) => {
          const Icon = rep.icon;
          const active = rep.id === reportId;
          return (
            <button
              key={rep.id}
              type="button"
              onClick={() => {
                setReportId(rep.id);
                setPage(1);
              }}
              className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F294A] bg-[#EEF4FA] ring-1 ring-[#0F294A]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#94A3B8]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="font-mono text-[10px] font-bold text-[#C2571A]">{rep.code}</span>
                <Icon className={`w-4 h-4 ${active ? 'text-[#0F294A]' : 'text-[#64748B]'}`} />
              </div>
              <div className="text-xs font-bold text-[#0F294A] leading-snug">{rep.title}</div>
              <div className="text-[11px] text-[#64748B] mt-1 line-clamp-2">{rep.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* Filters Panel */}
      <div className="no-print bg-white rounded-lg border border-[#E2E8F0] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F294A]">
            <Filter className="w-3.5 h-3.5 text-[#C2571A]" />
            <span>Report Scope & Date Window Filters</span>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#64748B] hover:text-[#0F294A] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Filters</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">Academic Year</label>
            <select
              value={selectedSessionId}
              onChange={(e) => {
                setSelectedSessionId(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 bg-[#EEF4FA] font-mono font-semibold text-[#0F294A]"
            >
              {ACADEMIC_YEAR_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">University</label>
            <select
              value={effectiveUni}
              disabled={Boolean(lockedUni)}
              onChange={(e) => {
                setSelectedUni(e.target.value);
                setSelectedCol('ALL');
                setSelectedCourse('ALL');
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 bg-white disabled:bg-[#F1F5F9]"
            >
              <option value="ALL">All Participating Universities</option>
              {state.universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code} — {u.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">College / Institution</label>
            <select
              value={effectiveCol}
              disabled={Boolean(lockedCol)}
              onChange={(e) => {
                setSelectedCol(e.target.value);
                setSelectedCourse('ALL');
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 bg-white disabled:bg-[#F1F5F9]"
            >
              <option value="ALL">All Colleges in Scope</option>
              {availableColleges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">Programme</label>
            <select
              value={selectedCourse}
              onChange={(e) => {
                setSelectedCourse(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 bg-white"
            >
              <option value="ALL">All Programmes</option>
              {availableCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">From Date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#475569] mb-1">To Date</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono text-xs"
            />
          </div>
        </div>
        {reportId === 'grievance_sla' && (
          <div className="mt-3 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#475569]">
              Grievance SLA &amp; Ageing Breakdown Dimension:
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded bg-[#EEF2F6]">
              {(
                [
                  { id: 'category', label: 'By Category' },
                  { id: 'university', label: 'By University' },
                  { id: 'college', label: 'By College' },
                ] as const
              ).map((dim) => (
                <button
                  key={dim.id}
                  type="button"
                  onClick={() => {
                    setGrievanceBreakdown(dim.id);
                    setPage(1);
                  }}
                  className={`min-h-[30px] px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                    grievanceBreakdown === dim.id
                      ? 'bg-white text-[#0F294A] shadow-xs'
                      : 'text-[#475569]'
                  }`}
                >
                  {dim.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Printable Official Report Document */}
      <div className="bg-white rounded-lg border border-[#CBD5E1] shadow-sm overflow-hidden">
        {/* Official Letterhead */}
        <div className="p-5 sm:p-6 border-b-2 border-[#0F294A] bg-[#F8FAFC]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#C2571A]">
                State Chancellor Portal · Department of Higher & Technical Education
              </div>
              <h2 className="text-lg font-bold text-[#0F294A] mt-1" style={{ fontFamily: 'var(--font-display)' }}>
                {activeDef.title}
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">{activeDef.subtitle}</p>
            </div>

            <div className="text-xs font-mono text-right space-y-0.5 bg-white border border-[#E2E8F0] rounded p-3">
              <div className="font-bold text-[#0F294A]">Ref: {reportRefNo}</div>
              <div className="text-[#C2571A] font-semibold">
                Academic Year: {formatSessionShort(selectedSessionId)}
              </div>
              <div className="text-[#475569]">Generated: {generatedTimestamp}</div>
              <div className="text-[#475569]">
                Officer: {currentUser?.name ?? 'Authorized Officer'} ({currentUser ? ROLE_LABELS[currentUser.role].en : ''})
              </div>
              {(dateFrom || dateTo) && (
                <div className="text-[#B45309] font-semibold">
                  Window: {dateFrom ? formatDateDDMMYYYY(dateFrom) : 'Start'} → {dateTo ? formatDateDDMMYYYY(dateTo) : 'Present'}
                </div>
              )}
            </div>
          </div>

          {/* 4-KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
            {builtReport.kpis.map((kpi) => {
              const valueClass =
                kpi.tone === 'emerald'
                  ? 'text-[#15803D]'
                  : kpi.tone === 'amber'
                    ? 'text-[#B45309]'
                    : kpi.tone === 'saffron'
                      ? 'text-[#C2571A]'
                      : 'text-[#0F294A]';
              return (
                <div
                  key={kpi.label}
                  className="bg-white rounded-md border border-[#E2E8F0] p-3.5"
                >
                  <div className="text-[11px] font-medium text-[#64748B]">{kpi.label}</div>
                  <div className={`font-mono tabular-nums text-base sm:text-lg font-bold mt-0.5 ${valueClass}`}>
                    {kpi.value}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0F294A] text-white">
                {builtReport.columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-3.5 font-semibold whitespace-nowrap ${
                      col.align === 'right' ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={builtReport.columns.length} className="py-10 text-center text-[#64748B]">
                    No records match the selected university, college, programme, or date window filters.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#F8FAFC]">
                    {builtReport.columns.map((col) => {
                      const val = row[col.key];
                      let cellClass = 'py-2.5 px-3.5 text-[#0F172A]';
                      if (col.align === 'right') cellClass += ' text-right font-mono tabular-nums';
                      if (col.highlight === 'date') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFBEB] border border-[#F59E0B]/35 font-mono text-[11px] font-semibold text-[#92400E]">
                              <Calendar className="w-3 h-3 text-[#C2571A]" />
                              {String(val ?? '—')}
                            </span>
                          </td>
                        );
                      }
                      if (col.highlight === 'fee') {
                        return (
                          <td
                            key={col.key}
                            className={`py-2.5 px-3.5 whitespace-nowrap font-mono tabular-nums font-semibold text-[#166534] ${
                              col.align === 'right' ? 'text-right' : ''
                            }`}
                          >
                            {String(val ?? '—')}
                          </td>
                        );
                      }
                      if (col.highlight === 'subject') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 max-w-[230px]">
                            <span className="inline-block px-2 py-0.5 rounded bg-[#EEF4FA] text-[#0F294A] font-medium text-[11px]">
                              {String(val ?? '—')}
                            </span>
                          </td>
                        );
                      }
                      if (col.highlight === 'code') {
                        return (
                          <td key={col.key} className="py-2.5 px-3.5 whitespace-nowrap font-mono font-bold text-[#0F294A]">
                            {String(val ?? '—')}
                          </td>
                        );
                      }
                      return (
                        <td key={col.key} className={cellClass}>
                          {String(val ?? '—')}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
            {builtReport.totalsRow && builtReport.rows.length > 0 && (
              <tfoot>
                <tr className="bg-[#EEF4FA] border-t-2 border-[#0F294A] font-bold text-[#0F294A]">
                  {builtReport.columns.map((col) => (
                    <td
                      key={col.key}
                      className={`py-3 px-3.5 whitespace-nowrap font-mono tabular-nums ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {String(builtReport.totalsRow?.[col.key] ?? '')}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="no-print">
          <PaginationBar
            currentPage={safePage}
            totalItems={builtReport.rows.length}
            pageSize={pageSize}
            onPageChange={setPage}
            pageSizeOptions={[10, 25, 50]}
            onPageSizeChange={setPageSize}
            itemLabel="report rows"
          />
        </div>

        {/* Official Signatory Footer */}
        <div className="p-5 border-t border-[#E2E8F0] bg-[#F8FAFC] grid grid-cols-1 sm:grid-cols-3 gap-6 text-xs">
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[#64748B]">Prepared By</div>
            <div className="font-semibold text-[#0F294A] mt-3 pt-1.5 border-t border-[#CBD5E1]">
              {currentUser?.name ?? 'Portal Officer'}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[#64748B]">Verified By (Academic / Finance Desk)</div>
            <div className="font-semibold text-[#0F294A] mt-3 pt-1.5 border-t border-[#CBD5E1]">
              Authorized Signatory & Date
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wide text-[#64748B]">Official Seal & Audit Reference</div>
            <div className="font-mono text-[#475569] mt-3 pt-1.5 border-t border-[#CBD5E1]">
              {reportRefNo} · System Verified
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
