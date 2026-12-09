import {
  AcademicSession,
  AdmissionApplication,
  AnnualFeeSchedule,
  AnnualSeatRevision,
  CategorySeatMatrix,
  Course,
  ExamApplication,
  GrievanceTicket,
  MeritList,
  NoticeCircular,
  PaymentTransaction,
  PortalState,
  StudentProfile,
  StudentProgressionRecord,
  StudentRegistration,
} from '../types/portal';
import { getDefaultStudentPhoto } from '../utils/studentPhotos';
import { DEFAULT_GRIEVANCE_SLA_POLICIES } from '../utils/grievanceSla';

export const ACADEMIC_YEAR_OPTIONS = [
  { id: 'SES-2026-27', shortLabel: '2026–27', label: 'Academic Year 2026–27 (Active)' },
  { id: 'SES-2025-26', shortLabel: '2025–26', label: 'Academic Year 2025–26' },
  { id: 'SES-2024-25', shortLabel: '2024–25', label: 'Academic Year 2024–25' },
  { id: 'ALL', shortLabel: 'All Years', label: 'All Academic Years (2024–27)' },
] as const;

export function getNextSessionId(sessionId: string): string {
  if (sessionId === 'SES-2024-25') return 'SES-2025-26';
  if (sessionId === 'SES-2025-26') return 'SES-2026-27';
  return 'SES-2026-27';
}

export function getNextSemesterLabel(currentSemester: string): string {
  const map: Record<string, string> = {
    'Semester I': 'Semester II',
    'Semester II': 'Semester III (2nd Year)',
    'Semester III': 'Semester IV',
    'Semester III (2nd Year)': 'Semester IV (2nd Year)',
    'Semester IV': 'Semester V (3rd Year)',
    'Semester IV (2nd Year)': 'Semester V (3rd Year)',
    'Semester V': 'Semester VI',
    'Semester V (3rd Year)': 'Semester VI (3rd Year)',
    '1st Year': '2nd Year',
    '2nd Year': '3rd Year',
    '3rd Year': '4th Year',
  };
  return map[currentSemester] ?? 'Next Semester';
}

export function formatSessionShort(sessionId?: string): string {
  if (!sessionId || sessionId === 'ALL') return 'All Years';
  return sessionId.replace('SES-', '').replace('-', '–');
}

function scaleCategorySeats(base: CategorySeatMatrix, factor: number): CategorySeatMatrix {
  const open = Math.max(8, Math.round((base.open * factor) / 2) * 2);
  const obc = Math.max(4, Math.round((base.obc * factor) / 2) * 2);
  const sc = Math.max(2, Math.round(base.sc * factor));
  const st = Math.max(2, Math.round(base.st * factor));
  const ews = Math.max(2, Math.round(base.ews * factor));
  return { open, obc, sc, st, ews };
}

function defaultCategorySeatsFromTotal(total: number): CategorySeatMatrix {
  const open = Math.round(total * 0.4);
  const obc = Math.round(total * 0.27);
  const sc = Math.round(total * 0.15);
  const st = Math.round(total * 0.08);
  const ews = Math.max(2, total - open - obc - sc - st);
  return { open, obc, sc, st, ews };
}

export function buildAnnualSeatRevisions(courses: Course[]): AnnualSeatRevision[] {
  const revisions: AnnualSeatRevision[] = [];
  for (const crs of courses) {
    const base26 = crs.categorySeats ?? defaultCategorySeatsFromTotal(crs.totalSeats);
    const total26 = base26.open + base26.obc + base26.sc + base26.st + base26.ews;

    const seats25 = scaleCategorySeats(base26, 0.9);
    const total25 = seats25.open + seats25.obc + seats25.sc + seats25.st + seats25.ews;

    const seats24 = scaleCategorySeats(base26, 0.8);
    const total24 = seats24.open + seats24.obc + seats24.sc + seats24.st + seats24.ews;

    revisions.push(
      {
        id: `SEAT-${crs.id}-2024-25-V1`,
        courseId: crs.id,
        collegeId: crs.collegeId,
        universityId: crs.universityId,
        sessionId: 'SES-2024-25',
        version: 'v2024.1',
        categorySeats: seats24,
        totalSeats: total24,
        effectiveDate: '2024-05-15',
        regulatoryRef: `DHE-INTAKE/2024/${crs.code}`,
        revisedBy: 'Higher Education Approval Council',
        remarks: 'Sanctioned baseline intake approved for Academic Year 2024–25.',
      },
      {
        id: `SEAT-${crs.id}-2025-26-V1`,
        courseId: crs.id,
        collegeId: crs.collegeId,
        universityId: crs.universityId,
        sessionId: 'SES-2025-26',
        version: 'v2025.1',
        categorySeats: seats25,
        totalSeats: total25,
        effectiveDate: '2025-05-20',
        regulatoryRef: `DHE-INTAKE/2025/${crs.code}`,
        revisedBy: 'University Affiliation & Senate Board',
        remarks: 'Annual intake expansion following faculty recruitment & EWS roster adjustment.',
      },
      {
        id: `SEAT-${crs.id}-2026-27-V1`,
        courseId: crs.id,
        collegeId: crs.collegeId,
        universityId: crs.universityId,
        sessionId: 'SES-2026-27',
        version: 'v2026.1',
        categorySeats: base26,
        totalSeats: total26,
        effectiveDate: '2026-05-18',
        regulatoryRef: `AICTE-UGC-DHE/2026/${crs.code}`,
        revisedBy: 'State Chancellor Regulatory Cell',
        remarks: 'Sanctioned 2026–27 branch intake with updated NEP 2020 laboratory capacity.',
      }
    );
  }
  return revisions;
}

export function buildAnnualFeeSchedules(courses: Course[]): AnnualFeeSchedule[] {
  const schedules: AnnualFeeSchedule[] = [];
  for (const crs of courses) {
    const tuition26 = Math.round(crs.admissionFee * 1.45 / 50) * 50;
    const dev26 = Math.round(crs.admissionFee * 0.25 / 50) * 50;
    const total26 = crs.admissionFee + tuition26 + crs.examFee + dev26;

    const app25 = Math.max(300, Math.round((crs.applicationFee * 0.9) / 50) * 50);
    const adm25 = Math.round((crs.admissionFee * 0.92) / 50) * 50;
    const tui25 = Math.round((tuition26 * 0.92) / 50) * 50;
    const exm25 = Math.round((crs.examFee * 0.92) / 50) * 50;
    const dev25 = Math.round((dev26 * 0.9) / 50) * 50;

    const app24 = Math.max(250, Math.round((crs.applicationFee * 0.82) / 50) * 50);
    const adm24 = Math.round((crs.admissionFee * 0.85) / 50) * 50;
    const tui24 = Math.round((tuition26 * 0.85) / 50) * 50;
    const exm24 = Math.round((crs.examFee * 0.85) / 50) * 50;
    const dev24 = Math.round((dev26 * 0.8) / 50) * 50;

    schedules.push(
      {
        id: `FEE-${crs.id}-2024-25-V1`,
        courseId: crs.id,
        universityId: crs.universityId,
        sessionId: 'SES-2024-25',
        version: 'v2024.1',
        applicationFee: app24,
        tuitionFee: tui24,
        admissionFee: adm24,
        examFee: exm24,
        developmentFee: dev24,
        totalAnnualFee: adm24 + tui24 + exm24 + dev24,
        effectiveDate: '2024-05-10',
        updatedBy: 'State Fee Fixation Committee',
        changeNote: 'Baseline state university fee schedule for Academic Year 2024–25.',
      },
      {
        id: `FEE-${crs.id}-2025-26-V1`,
        courseId: crs.id,
        universityId: crs.universityId,
        sessionId: 'SES-2025-26',
        version: 'v2025.1',
        applicationFee: app25,
        tuitionFee: tui25,
        admissionFee: adm25,
        examFee: exm25,
        developmentFee: dev25,
        totalAnnualFee: adm25 + tui25 + exm25 + dev25,
        effectiveDate: '2025-05-12',
        updatedBy: 'State Fee Fixation Committee',
        changeNote: 'Standard 7% indexation for lab modernization and digital library credits.',
      },
      {
        id: `FEE-${crs.id}-2026-27-V1`,
        courseId: crs.id,
        universityId: crs.universityId,
        sessionId: 'SES-2026-27',
        version: 'v2026.1',
        applicationFee: crs.applicationFee,
        tuitionFee: tuition26,
        admissionFee: crs.admissionFee,
        examFee: crs.examFee,
        developmentFee: dev26,
        totalAnnualFee: total26,
        effectiveDate: '2026-05-15',
        updatedBy: 'State Higher Education Finance Board',
        changeNote: 'Updated 2026–27 fee schedule aligned with NEP 2020 & APAAR/ABC exam digitization.',
      }
    );
  }
  return schedules;
}

export function enrichSeedWithAnnualLifecycle(base: PortalState): PortalState {
  // 1. Ensure all 3 academic sessions exist (2026-27, 2025-26, 2024-25)
  const sessions: AcademicSession[] = [
    ...base.sessions,
    ...(base.sessions.some((s) => s.id === 'SES-2024-25')
      ? []
      : [
          {
            id: 'SES-2024-25',
            label: 'Academic Session 2024–25',
            startDate: '2024-07-01',
            endDate: '2025-05-31',
            applicationOpen: false,
            correctionWindowOpen: false,
            active: false,
          },
        ]),
  ];

  // 2. Build year-wise seat revisions & annual fee schedules for all courses
  const seatRevisions = buildAnnualSeatRevisions(base.courses);
  const feeSchedules = buildAnnualFeeSchedules(base.courses);

  const feeLookup = new Map<string, AnnualFeeSchedule>();
  for (const fs of feeSchedules) {
    feeLookup.set(`${fs.courseId}::${fs.sessionId}`, fs);
  }

  // 3. Assign realistic portrait photos + multi-year cohort metadata to every student
  const students: StudentProfile[] = base.students.map((stu, idx) => {
    const photoUrl = stu.photoUrl || getDefaultStudentPhoto(stu.id, stu.gender);
    // Keep primary demo student (STU-2026-001) as active 2026-27 student, and designate a realistic mix of continuing seniors from 2024-25 and 2025-26
    const isSenior2024 = idx > 4 && idx % 6 === 0;
    const isSenior2025 = idx > 3 && !isSenior2024 && idx % 4 === 0;
    const admissionSessionId = isSenior2024
      ? 'SES-2024-25'
      : isSenior2025
        ? 'SES-2025-26'
        : 'SES-2026-27';
    const currentYearOrSemester = isSenior2024
      ? 'Semester V (3rd Year)'
      : isSenior2025
        ? 'Semester III (2nd Year)'
        : 'Semester I (1st Year)';
    const cohortType: StudentProfile['cohortType'] =
      admissionSessionId === 'SES-2026-27' ? 'Fresh Intake' : 'Promoted Senior';

    return {
      ...stu,
      photoUrl,
      admissionSessionId: stu.admissionSessionId ?? admissionSessionId,
      currentSessionId: stu.currentSessionId ?? 'SES-2026-27',
      currentYearOrSemester: stu.currentYearOrSemester ?? currentYearOrSemester,
      cohortType: stu.cohortType ?? cohortType,
    };
  });

  // 4. Tag existing payments, exams, and notices with sessionId & targetAudience
  const payments: PaymentTransaction[] = base.payments.map((pay) => ({
    ...pay,
    sessionId: pay.sessionId ?? 'SES-2026-27',
    feeVersion: pay.feeVersion ?? 'v2026.1',
  }));

  const examApplications: ExamApplication[] = base.examApplications.map((ex) => ({
    ...ex,
    sessionId: ex.sessionId ?? 'SES-2026-27',
  }));

  const notices: NoticeCircular[] = base.notices.map((n, idx) => ({
    ...n,
    sessionId: n.sessionId ?? 'SES-2026-27',
    targetAudience:
      n.targetAudience ??
      (n.category === 'Examination'
        ? 'Exam Cell'
        : n.category === 'Merit List'
          ? 'Students'
          : idx % 3 === 0
            ? 'All'
            : 'Colleges'),
    priority: n.priority ?? (idx < 2 ? 'Urgent' : 'Important'),
    dueDate: n.dueDate ?? (idx === 0 ? '2026-12-13' : idx === 1 ? '2026-12-12' : '2026-12-18'),
  }));

  // 5. Seed rich Historical 2024-25 & 2025-26 Records (Applications, Registrations, Rate-Locked Payments, Exams, Merit Lists, Progressions)
  const histApps: AdmissionApplication[] = [];
  const histRegs: StudentRegistration[] = [];
  const histPays: PaymentTransaction[] = [];
  const histExams: ExamApplication[] = [];
  const histMerits: MeritList[] = [];
  const progressions: StudentProgressionRecord[] = [];

  const seniorStudents = students.filter((s) => s.admissionSessionId !== 'SES-2026-27').slice(0, 14);
  seniorStudents.forEach((stu, idx) => {
    const crs = base.courses[idx % Math.min(8, base.courses.length)];
    const uni = base.universities.find((u) => u.id === crs.universityId) ?? base.universities[0];
    const admSes = stu.admissionSessionId ?? 'SES-2025-26';
    const admYearNum = admSes === 'SES-2024-25' ? '2024' : '2025';
    const feeSch = feeLookup.get(`${crs.id}::${admSes}`);
    const fee26 = feeLookup.get(`${crs.id}::SES-2026-27`);

    const appId = `APP-${admYearNum}-H${String(idx + 1).padStart(3, '0')}`;
    const regNo = `REG-${uni.code}-${admYearNum}-00${String(201 + idx)}`;
    const payId = `TXN-${admYearNum}-H${String(idx + 1).padStart(3, '0')}`;
    const examId = `EXM-${admYearNum}-H${String(idx + 1).padStart(3, '0')}`;
    const sgpa = Number((7.2 + ((idx * 17) % 24) * 0.1).toFixed(2));
    const totalMarks = Math.round(sgpa * 40);

    histApps.push({
      id: appId,
      studentId: stu.id,
      studentName: stu.fullName,
      sessionId: admSes,
      category: stu.category,
      qualifyingExam: stu.qualifyingExam,
      boardOrUniversity: stu.boardOrUniversity,
      stream: stu.stream,
      percentageMarks: stu.percentageMarks,
      subjectsStudied: stu.subjectsStudied,
      preferences: [
        {
          rank: 1,
          universityId: crs.universityId,
          collegeId: crs.collegeId,
          courseId: crs.id,
          subjectCombination: crs.subjectCombinations?.[0] ?? crs.subjects.slice(0, 3).join(' + '),
        },
      ],
      documents: [
        {
          id: `DOC-${admYearNum}-${idx}-1`,
          docType: 'Photograph',
          fileName: `${stu.id.toLowerCase()}_photo.jpg`,
          mimeType: 'image/jpeg',
          sizeKb: 64,
          uploadedAt: `${admYearNum}-07-08`,
          verified: 'Verified',
          reviewedBy: 'Admission Officer',
          reviewedAt: `${admYearNum}-07-12T10:15:00Z`,
        },
        {
          id: `DOC-${admYearNum}-${idx}-2`,
          docType: '12th Marksheet',
          fileName: `${stu.id.toLowerCase()}_12th_marksheet.pdf`,
          mimeType: 'application/pdf',
          sizeKb: 312,
          uploadedAt: `${admYearNum}-07-08`,
          verified: 'Verified',
          reviewedBy: 'Admission Officer',
          reviewedAt: `${admYearNum}-07-12T10:18:00Z`,
        },
      ],
      status: 'registered',
      paymentStatus: 'Verified',
      paymentTxnId: payId,
      applicationFee: feeSch?.applicationFee ?? crs.applicationFee,
      submittedAt: `${admYearNum}-07-08`,
      meritScore: stu.percentageMarks,
      meritRank: idx + 1,
      allottedCourseId: crs.id,
      allottedCollegeId: crs.collegeId,
      allottedUniversityId: crs.universityId,
      registrationNumber: regNo,
      scrutinyRemarks: `Verified and admitted in ${admSes} cohort.`,
      correctionHistory: [],
    });

    histRegs.push({
      id: `REGREC-${admYearNum}-${idx + 1}`,
      registrationNumber: regNo,
      applicationId: appId,
      studentId: stu.id,
      studentName: stu.fullName,
      universityId: crs.universityId,
      collegeId: crs.collegeId,
      courseId: crs.id,
      sessionId: admSes,
      subjects: crs.subjects,
      issuedAt: `${admYearNum}-08-14`,
      approvedBy: 'University Registrar',
      status: 'Verified',
    });

    // Historical rate-locked payment (locked to 2024-25 or 2025-26 fee schedule)
    histPays.push({
      id: payId,
      idempotencyKey: `IDEMP-${payId}`,
      studentId: stu.id,
      studentName: stu.fullName,
      universityId: crs.universityId,
      collegeId: crs.collegeId,
      sessionId: admSes,
      feeVersion: feeSch?.version ?? `v${admYearNum}.1`,
      referenceId: appId,
      purpose: 'Admission Fee',
      amount: feeSch?.totalAnnualFee ?? crs.admissionFee,
      method: idx % 2 === 0 ? 'UPI' : 'NetBanking',
      gatewayRef: `PGW-${admYearNum}-${70010 + idx}`,
      status: 'Verified',
      createdAt: `${admYearNum}-07-24T11:30:00Z`,
      duplicateAttemptsBlocked: 0,
    });

    const isAlreadyPromoted = idx < 7;
    const fromSem = admSes === 'SES-2024-25' ? 'Semester II' : 'Semester II';
    const toSem = admSes === 'SES-2024-25' ? 'Semester III (2nd Year)' : 'Semester III (2nd Year)';

    histExams.push({
      id: examId,
      studentId: stu.id,
      studentName: stu.fullName,
      registrationNumber: regNo,
      universityId: crs.universityId,
      collegeId: crs.collegeId,
      courseId: crs.id,
      sessionId: admSes,
      semester: fromSem,
      examSession: admSes === 'SES-2024-25' ? 'Summer 2025 End-Semester Exam' : 'Summer 2026 End-Semester Exam',
      subjects: crs.subjects,
      attendancePercent: 82 + (idx % 14),
      feeStatus: 'Verified',
      status: 'Result Published',
      admitCardNumber: `ADM-${uni.code}-${admYearNum.slice(2)}S-${String(301 + idx)}`,
      examCentre: 'Main University Examination Block',
      examDateRange: admSes === 'SES-2024-25' ? '12-05-2025 to 22-05-2025' : '11-05-2026 to 21-05-2026',
      publishedScore: {
        totalMarks,
        maxMarks: 400,
        sgpa,
        grade: sgpa >= 8.5 ? 'A+' : sgpa >= 7.5 ? 'A' : 'B+',
        resultStatus: 'Pass',
      },
      promotedToSessionId: isAlreadyPromoted ? getNextSessionId(admSes) : undefined,
      promotedAt: isAlreadyPromoted ? (admSes === 'SES-2024-25' ? '2025-07-10' : '2026-07-12') : undefined,
      remarks: isAlreadyPromoted
        ? `Passed and promoted to ${getNextSessionId(admSes)}.`
        : 'Passed annual examination; eligible for promotion to next academic year.',
    });

    const promoPayId = isAlreadyPromoted ? `TXN-PROMO-${admYearNum}-${idx + 1}` : undefined;
    const nextSes = getNextSessionId(admSes);
    const nextFee = feeLookup.get(`${crs.id}::${nextSes}`) ?? fee26;

    if (isAlreadyPromoted && promoPayId) {
      histPays.push({
        id: promoPayId,
        idempotencyKey: `IDEMP-${promoPayId}`,
        studentId: stu.id,
        studentName: stu.fullName,
        universityId: crs.universityId,
        collegeId: crs.collegeId,
        sessionId: nextSes,
        feeVersion: nextFee?.version ?? 'v2026.1',
        referenceId: regNo,
        purpose: 'Annual Promotion / Tuition Fee',
        amount: nextFee ? nextFee.tuitionFee + nextFee.developmentFee : crs.admissionFee,
        method: 'UPI',
        gatewayRef: `PGW-PRM-${80100 + idx}`,
        status: 'Verified',
        createdAt: nextSes === 'SES-2025-26' ? '2025-07-18T10:00:00Z' : '2026-07-19T10:30:00Z',
        duplicateAttemptsBlocked: 0,
      });
    }

    progressions.push({
      id: `PRG-${admYearNum}-${String(idx + 1).padStart(3, '0')}`,
      studentId: stu.id,
      studentName: stu.fullName,
      registrationNumber: regNo,
      universityId: crs.universityId,
      collegeId: crs.collegeId,
      courseId: crs.id,
      fromSessionId: admSes,
      toSessionId: nextSes,
      fromSemester: fromSem,
      toSemester: toSem,
      qualifyingExamId: examId,
      sgpa,
      resultStatus: 'Pass',
      status: isAlreadyPromoted ? 'Promoted' : 'Eligible',
      promotedAt: isAlreadyPromoted ? (nextSes === 'SES-2025-26' ? '2025-07-10' : '2026-07-12') : undefined,
      promotedBy: isAlreadyPromoted ? 'Controller of Examinations' : undefined,
      feeDemandAmount: nextFee ? nextFee.tuitionFee + nextFee.developmentFee : crs.admissionFee,
      feeVersion: nextFee?.version ?? 'v2026.1',
      feePaymentId: promoPayId,
      feePaymentStatus: isAlreadyPromoted ? 'Verified' : 'Pending',
    });
  });

  // Historical Merit Lists for 2024-25 and 2025-26
  const topCourses = base.courses.slice(0, 3);
  for (const histSes of ['SES-2025-26', 'SES-2024-25'] as const) {
    const yr = histSes === 'SES-2025-26' ? '2025' : '2024';
    topCourses.forEach((crs, i) => {
      const matching = histApps.filter((a) => a.sessionId === histSes && a.allottedCourseId === crs.id);
      histMerits.push({
        id: `ML-${yr}-${crs.code}-0${i + 1}`,
        sessionId: histSes,
        universityId: crs.universityId,
        collegeId: crs.collegeId,
        courseId: crs.id,
        listType: 'Final',
        status: 'Published',
        publishedAt: `${yr}-07-18`,
        approvedBy: 'Central Admission Officer',
        cutoffGeneral: Number((81.5 - (histSes === 'SES-2024-25' ? 1.8 : 0.7) + i).toFixed(1)),
        cutoffReserved: Number((69.0 - (histSes === 'SES-2024-25' ? 1.5 : 0.5) + i).toFixed(1)),
        entries: matching.map((a, idx) => ({
          applicationId: a.id,
          studentId: a.studentId,
          studentName: a.studentName,
          category: a.category,
          percentageMarks: a.percentageMarks,
          meritScore: a.meritScore ?? a.percentageMarks,
          rank: idx + 1,
          allocationStatus: 'Confirmed',
        })),
      });
    });
  }

  // Academic Year Tagged Notices for 2024-25, 2025-26 & 2026-27
  const annualNotices: NoticeCircular[] = [
    {
      id: 'NOT-2026-PR1',
      title: '2026–27 Annual Promotion & Continuing Student Enrolment Open (Sem II → Sem III)',
      titleHi: '2026–27 वार्षिक पदोन्नति एवं वरिष्ठ छात्र नामांकन पोर्टल खुला',
      scope: 'State Department',
      sessionId: 'SES-2026-27',
      targetAudience: 'Students',
      category: 'Promotion',
      priority: 'Urgent',
      dueDate: '2026-12-20',
      publishedAt: '2026-12-06',
      publishedBy: 'Controller of Examinations & Registrar Cell',
      summary:
        'Passed students from 2025–26 examinations can verify their progression status and settle revised 2026–27 tuition & development fees via the unified payment desk.',
      active: true,
    },
    {
      id: 'NOT-2026-FIN1',
      title: 'Revised 2026–27 Annual Fee Schedule & Sanctioned Seat Matrix Effective',
      scope: 'State Department',
      sessionId: 'SES-2026-27',
      targetAudience: 'Colleges',
      category: 'Finance',
      priority: 'Important',
      dueDate: '2026-12-18',
      publishedAt: '2026-12-04',
      publishedBy: 'State Higher Education Finance Board',
      summary:
        'Updated 2026–27 fee schedules (v2026.1) and AICTE/UGC category-wise seat expansions apply to new admissions and promotions; prior year receipts remain rate-locked.',
      active: true,
    },
    {
      id: 'NOT-2025-01',
      title: 'Academic Session 2025–26 Summer End-Semester Results & Promotion Roster Published',
      scope: 'University',
      universityId: 'UNI-001',
      sessionId: 'SES-2025-26',
      targetAudience: 'Exam Cell',
      category: 'Examination',
      priority: 'Important',
      dueDate: '2026-06-15',
      publishedAt: '2026-06-02',
      publishedBy: 'Controller of Examinations (SCU)',
      summary:
        'Consolidated 2025–26 grade cards have been synced to APAAR / DigiLocker vaults. Colleges must complete next-year promotion verification.',
      active: true,
    },
    {
      id: 'NOT-2025-02',
      title: '2025–26 Centralized CAP Round II Final Seat Allotment & Fee Settlement Closed',
      scope: 'State Department',
      sessionId: 'SES-2025-26',
      targetAudience: 'All',
      category: 'Admission',
      priority: 'Standard',
      dueDate: '2025-08-25',
      publishedAt: '2025-08-10',
      publishedBy: 'Director, Higher & Technical Education',
      summary:
        'All participating state universities have concluded 2025–26 fresh admissions and locked institutional seat matrices for statutory reporting.',
      active: true,
    },
    {
      id: 'NOT-2024-01',
      title: 'Academic Session 2024–25 Annual Audit, ABC Credit Ledger & Progression Archive',
      scope: 'State Department',
      sessionId: 'SES-2024-25',
      targetAudience: 'All',
      category: 'General',
      priority: 'Standard',
      dueDate: '2025-05-30',
      publishedAt: '2025-05-12',
      publishedBy: 'Department of Higher & Technical Education',
      summary:
        'Session 2024–25 admission registers, verified fee receipts (v2024.1), and annual exam marksheets are archived in read-only compliance mode.',
      active: true,
    },
  ];

  // Also add an immediately promotable Winter 2026 passed exam progression entry for Ananya Verma (STU-2026-001) so officers & students can test promotion right away in 2026-27
  const ananyaExam = examApplications.find((e) => e.id === 'EXM-2026-001');
  if (ananyaExam && ananyaExam.publishedScore) {
    const crs = base.courses.find((c) => c.id === ananyaExam.courseId);
    const fee26 = crs ? feeLookup.get(`${crs.id}::SES-2026-27`) : undefined;
    progressions.unshift({
      id: 'PRG-2026-001',
      studentId: ananyaExam.studentId,
      studentName: ananyaExam.studentName,
      registrationNumber: ananyaExam.registrationNumber,
      universityId: ananyaExam.universityId,
      collegeId: ananyaExam.collegeId,
      courseId: ananyaExam.courseId,
      fromSessionId: 'SES-2026-27',
      toSessionId: 'SES-2026-27',
      fromSemester: ananyaExam.semester,
      toSemester: getNextSemesterLabel(ananyaExam.semester),
      qualifyingExamId: ananyaExam.id,
      sgpa: ananyaExam.publishedScore.sgpa,
      resultStatus: ananyaExam.publishedScore.resultStatus,
      status: 'Eligible',
      feeDemandAmount: fee26 ? fee26.examFee + Math.round(fee26.tuitionFee * 0.5) : 3200,
      feeVersion: fee26?.version ?? 'v2026.1',
      feePaymentStatus: 'Pending',
    });
  }

  const nowMs = Date.now();
  const daysAgoIso = (days: number) => new Date(nowMs - days * 86400000).toISOString();
  const daysFromNowIso = (days: number) => new Date(nowMs + days * 86400000).toISOString();

  const normalizedBaseGrievances: GrievanceTicket[] = base.grievances.map((g, idx) => ({
    ...g,
    sessionId: g.sessionId ?? 'SES-2026-27',
    escalationLevel: g.escalationLevel ?? (g.status === 'Escalated' ? 1 : 0),
    assignedToName:
      g.assignedToName ??
      (idx === 0
        ? 'CA Vikramaditya Rao (Finance & Scholarship Cell)'
        : idx === 1
          ? 'Shri R. K. Verma (Examination Branch Controller)'
          : 'Dr. P. K. Mohanty (College Nodal Officer)'),
    assignedToRole: g.assignedToRole ?? (g.status === 'Escalated' ? 'University Nodal Officer' : 'College Nodal Officer'),
    createdAt: idx === 0 ? daysAgoIso(2) : idx === 1 ? daysAgoIso(6) : daysAgoIso(11),
    slaDeadline: idx === 0 ? daysFromNowIso(1) : idx === 1 ? daysFromNowIso(1) : daysAgoIso(1),
    slaHoursRemaining: idx === 0 ? 24 : idx === 1 ? 18 : 0,
  }));

  const lifecycleGrievances: GrievanceTicket[] = [
    {
      id: 'GRV-2026-0415',
      studentId: 'STU-2026-001',
      studentName: 'Ananya Verma',
      universityId: 'UNI-001',
      collegeId: 'COL-001',
      sessionId: 'SES-2026-27',
      category: 'Certificates / DigiLocker',
      subject: 'Semester I APAAR Credit Sync & Bonafide Verification',
      description: 'Requested sync of Semester I 22 ABC credits and verified Bonafide certificate inside DigiLocker Vault.',
      assignedQueue: 'university_cell',
      priority: 'Medium',
      status: 'Resolved',
      createdAt: daysAgoIso(4),
      resolvedAt: daysAgoIso(1),
      slaDeadline: daysFromNowIso(3),
      slaHoursRemaining: 48,
      escalationLevel: 1,
      assignedToName: 'Prof. Meera Nair (University Grievance Committee)',
      assignedToRole: 'University Nodal Officer',
      resolutionProofRef: 'ORDER/SCU/DL-SYNC/2026/884',
      resolutionSummary: 'APAAR ABC credits (22 Cr) and digitally signed Bonafide certificate pushed to DigiLocker Vault.',
      comments: [
        {
          id: 'CMT-415-1',
          authorName: 'Dr. P. K. Mohanty (College Nodal Officer)',
          authorRole: 'college_admin',
          message: 'Forwarded to University Academic Bank of Credits cell for final signature push.',
          createdAt: daysAgoIso(3),
        },
        {
          id: 'CMT-415-2',
          authorName: 'Prof. Meera Nair (University Grievance Committee)',
          authorRole: 'helpdesk_operator',
          message: 'Internal audit check: NAD/ABC ledger matched with exam controller marksheet.',
          createdAt: daysAgoIso(2),
          isInternal: true,
        },
        {
          id: 'CMT-415-3',
          authorName: 'Prof. Meera Nair (University Grievance Committee)',
          authorRole: 'helpdesk_operator',
          message: 'Resolved: Credits synced to APAAR and official certificate is now available in your DigiLocker Vault. Please rate your experience to close.',
          createdAt: daysAgoIso(1),
        },
      ],
    },
    {
      id: 'GRV-2026-0416',
      studentId: 'STU-2026-002',
      studentName: 'Rohan Deshmukh',
      universityId: 'UNI-002',
      collegeId: 'COL-004',
      sessionId: 'SES-2026-27',
      category: 'Fees / Scholarships',
      subject: 'Post-Matric Scholarship Disbursement Delay (>15 Days Overdue)',
      description: 'State scholarship instalment verified at college level 18 days ago but DBT credit has not yet reflected in fee ledger.',
      assignedQueue: 'department_escalation',
      priority: 'Critical',
      status: 'Escalated',
      createdAt: daysAgoIso(18),
      slaDeadline: daysAgoIso(3),
      slaHoursRemaining: 0,
      escalationLevel: 2,
      assignedToName: 'IAS Rajeshwar Prasad (State Chancellor Escalation Cell)',
      assignedToRole: 'State Chancellor Nodal Officer',
      escalationHistory: [
        {
          fromTier: 'College',
          toTier: 'University',
          escalatedAt: daysAgoIso(14),
          escalatedBy: 'SLA Escalation Engine',
          reason: 'Unresolved beyond 3-day College SLA threshold.',
          auto: true,
        },
        {
          fromTier: 'University',
          toTier: 'State Chancellor',
          escalatedAt: daysAgoIso(7),
          escalatedBy: 'University Nodal Officer',
          reason: 'Requires State Treasury DBT reconciliation batch release.',
        },
      ],
      comments: [
        {
          id: 'CMT-416-1',
          authorName: 'IAS Rajeshwar Prasad (State Chancellor Escalation Cell)',
          authorRole: 'super_admin',
          message: 'Escalated with Treasury DBT wing for urgent settlement within 48 hours.',
          createdAt: daysAgoIso(5),
        },
      ],
    },
    {
      id: 'GRV-2025-0311',
      studentId: 'STU-2025-011',
      studentName: 'Nandini Kulkarni',
      universityId: 'UNI-001',
      collegeId: 'COL-002',
      sessionId: 'SES-2025-26',
      category: 'Examination',
      subject: '2025–26 Internal Assessment Marks Correction',
      description: 'Lab viva internal score was updated late by department; reflected after University review.',
      assignedQueue: 'examination_branch',
      priority: 'High',
      status: 'Closed',
      createdAt: daysAgoIso(12),
      resolvedAt: daysAgoIso(8),
      closedAt: daysAgoIso(7),
      slaDeadline: daysAgoIso(5),
      slaHoursRemaining: 0,
      escalationLevel: 1,
      assignedToName: 'Shri R. K. Verma (Examination Branch Controller)',
      assignedToRole: 'University Exam Cell',
      resolutionProofRef: 'COE/REV/2025/442',
      studentFeedback: {
        rating: 5,
        comment: 'Prompt correction and updated marksheet published in DigiLocker.',
        submittedAt: daysAgoIso(7),
      },
      comments: [
        {
          id: 'CMT-311-1',
          authorName: 'Shri R. K. Verma (Examination Branch Controller)',
          authorRole: 'exam_controller',
          message: 'Internal lab marks updated and revised transcript generated.',
          createdAt: daysAgoIso(8),
        },
      ],
    },
    {
      id: 'GRV-2024-0204',
      studentId: 'STU-2024-021',
      studentName: 'Aditya Patra',
      universityId: 'UNI-003',
      collegeId: 'COL-006',
      sessionId: 'SES-2024-25',
      category: 'Campus / Academic',
      subject: 'Elective Subject Change Request Approval',
      description: 'Requested change of interdisciplinary elective in Semester II under CBCS rules.',
      assignedQueue: 'college_desk',
      priority: 'Low',
      status: 'Closed',
      createdAt: daysAgoIso(6),
      resolvedAt: daysAgoIso(4),
      closedAt: daysAgoIso(3),
      slaDeadline: daysAgoIso(3),
      slaHoursRemaining: 0,
      escalationLevel: 0,
      assignedToName: 'Dr. P. K. Mohanty (College Nodal Officer)',
      assignedToRole: 'College Nodal Officer',
      resolutionProofRef: 'EVPC/ACAD/2024/119',
      studentFeedback: {
        rating: 4,
        comment: 'Approved smoothly within college SLA timeline.',
        submittedAt: daysAgoIso(3),
      },
      comments: [],
    },
  ];

  return {
    ...base,
    sessions,
    students,
    applications: [...base.applications, ...histApps],
    meritLists: [...base.meritLists, ...histMerits],
    registrations: [...base.registrations, ...histRegs],
    payments: [...payments, ...histPays],
    examApplications: [...examApplications, ...histExams],
    notices: [...annualNotices, ...notices],
    grievances: [...lifecycleGrievances, ...normalizedBaseGrievances],
    grievanceSlaPolicies: DEFAULT_GRIEVANCE_SLA_POLICIES,
    progressions,
    seatRevisions,
    feeSchedules,
  };
}
