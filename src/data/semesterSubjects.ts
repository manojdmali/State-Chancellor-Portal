import { Course } from '../types/portal';

export interface SemesterSubjectPaper {
  code: string;
  name: string;
  credits: number;
  examType: 'Theory' | 'Practical';
  examDate: string; // dd-mm-yyyy
  slot: string;
  maxMarks: number;
}

const COURSE_SEMESTER_MAP: Record<string, Record<string, SemesterSubjectPaper[]>> = {
  'CRS-001': {
    'Semester I': [
      { code: 'CS-101', name: 'Programming Fundamentals in C', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-102', name: 'Discrete Mathematics & Logic', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-103', name: 'Digital Electronics & Architecture', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-104P', name: 'C Programming & Linux Lab', credits: 2, examType: 'Practical', examDate: '21-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
    'Semester II': [
      { code: 'CS-201', name: 'Data Structures & Algorithms', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-202', name: 'Database Management Systems', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-203', name: 'Computer Organization & Networks', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CS-204P', name: 'Data Structures & SQL Practical Lab', credits: 2, examType: 'Practical', examDate: '22-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
    'Semester III': [
      { code: 'CS-301', name: 'Operating Systems', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-302', name: 'Object-Oriented Design (Java)', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-303', name: 'Software Engineering Principles', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-304P', name: 'OS Kernel & Java Lab', credits: 2, examType: 'Practical', examDate: '21-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 50 },
    ],
    'Semester IV': [
      { code: 'CS-401', name: 'Design & Analysis of Algorithms', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-402', name: 'Web Technologies & Cloud APIs', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-403', name: 'Theory of Computation', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 100 },
      { code: 'CS-404P', name: 'Full-Stack Web Engineering Lab', credits: 2, examType: 'Practical', examDate: '22-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 50 },
    ],
  },
  'CRS-002': {
    'Semester I': [
      { code: 'EC-101', name: 'Microeconomic Theory I', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-102', name: 'Mathematical Methods for Economics', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-103', name: 'Indian Economic History', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-104P', name: 'Statistical Data Analysis Lab', credits: 2, examType: 'Practical', examDate: '21-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
    'Semester II': [
      { code: 'EC-201', name: 'Macroeconomic Theory I', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-202', name: 'Public Finance & Fiscal Policy', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-203', name: 'Introductory Econometrics', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'EC-204P', name: 'Econometric Modelling Practical', credits: 2, examType: 'Practical', examDate: '22-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
  },
  'CRS-003': {
    'Semester I': [
      { code: 'CM-101', name: 'Financial Accounting I', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-102', name: 'Business Law & Governance', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-103', name: 'Corporate Economics', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-104P', name: 'Tally & Accounting Software Practical', credits: 2, examType: 'Practical', examDate: '21-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
    'Semester II': [
      { code: 'CM-201', name: 'Corporate Accounting', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-202', name: 'Direct & Indirect Taxation (GST)', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-203', name: 'Auditing & Assurance Standards', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CM-204P', name: 'GST E-Filing & Spreadsheet Lab', credits: 2, examType: 'Practical', examDate: '22-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
  },
  'CRS-004': {
    'Semester I': [
      { code: 'CE-101', name: 'Engineering Mechanics', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-102', name: 'Engineering Mathematics I', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-103', name: 'Surveying & Geomatics', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-104P', name: 'CAD Drawing & Surveying Field Lab', credits: 2, examType: 'Practical', examDate: '21-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
    'Semester II': [
      { code: 'CE-201', name: 'Strength of Materials', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-202', name: 'Fluid Mechanics & Hydraulics', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-203', name: 'Structural Analysis I', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'CE-204P', name: 'Materials Testing & Hydraulics Lab', credits: 2, examType: 'Practical', examDate: '22-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 50 },
    ],
  },
  'CRS-005': {
    'Semester I': [
      { code: 'PH-501', name: 'Classical Mechanics & Relativity', credits: 4, examType: 'Theory', examDate: '14-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-502', name: 'Quantum Mechanics I', credits: 4, examType: 'Theory', examDate: '16-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-503', name: 'Electrodynamics & Plasma Physics', credits: 4, examType: 'Theory', examDate: '18-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-504P', name: 'Advanced Optics & Spectroscopy Lab', credits: 3, examType: 'Practical', examDate: '21-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 75 },
    ],
    'Semester II': [
      { code: 'PH-601', name: 'Statistical & Thermal Physics', credits: 4, examType: 'Theory', examDate: '15-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-602', name: 'Solid State Physics', credits: 4, examType: 'Theory', examDate: '17-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-603', name: 'Nuclear & Particle Physics', credits: 4, examType: 'Theory', examDate: '19-12-2026', slot: '09:30 AM – 12:30 PM', maxMarks: 100 },
      { code: 'PH-604P', name: 'Condensed Matter & Computational Lab', credits: 3, examType: 'Practical', examDate: '22-12-2026', slot: '02:00 PM – 05:00 PM', maxMarks: 75 },
    ],
  },
};

const ALL_SEMESTERS = [
  'Semester I',
  'Semester II',
  'Semester III',
  'Semester IV',
  'Semester V',
  'Semester VI',
  'Semester VII',
  'Semester VIII',
];

export function getSemestersForCourse(course?: Course): string[] {
  const count = Math.min(8, Math.max(2, (course?.durationYears ?? 3) * 2));
  return ALL_SEMESTERS.slice(0, count);
}

/**
 * Returns ONLY the mapped Theory & Practical subjects for a specific Course + Semester.
 * Falls back cleanly to deterministic semester-sliced papers derived from `course.subjects`
 * when a course/semester pair is not explicitly listed in `COURSE_SEMESTER_MAP`.
 */
export function getSubjectsForCourseSemester(
  course: Course | undefined,
  semester: string
): SemesterSubjectPaper[] {
  if (!course || !semester) return [];

  const exact = COURSE_SEMESTER_MAP[course.id]?.[semester];
  if (exact && exact.length > 0) {
    return exact;
  }

  const semIndex = Math.max(0, ALL_SEMESTERS.indexOf(semester));
  const semNum = semIndex + 1;
  const prefix = (course.code || 'SUB').replace(/[^A-Z0-9]/gi, '').slice(0, 3).toUpperCase();
  const baseSubjects = course.subjects.length > 0 ? course.subjects : ['Core Paper I', 'Core Paper II', 'Allied Paper'];

  const startOffset = (semIndex * 2) % baseSubjects.length;
  const theory1 = baseSubjects[startOffset];
  const theory2 = baseSubjects[(startOffset + 1) % baseSubjects.length];
  const theory3 = baseSubjects[(startOffset + 2) % baseSubjects.length];
  const shiftAfternoon = semNum % 2 === 0;
  const baseDay = 14 + (semIndex % 3);

  const papers: SemesterSubjectPaper[] = [
    {
      code: `${prefix}-${semNum}01`,
      name: `${theory1} (${semester})`,
      credits: 4,
      examType: 'Theory',
      examDate: `${String(baseDay).padStart(2, '0')}-12-2026`,
      slot: shiftAfternoon ? '02:00 PM – 05:00 PM' : '09:30 AM – 12:30 PM',
      maxMarks: 100,
    },
    {
      code: `${prefix}-${semNum}02`,
      name: `${theory2} (${semester})`,
      credits: 4,
      examType: 'Theory',
      examDate: `${String(baseDay + 2).padStart(2, '0')}-12-2026`,
      slot: shiftAfternoon ? '02:00 PM – 05:00 PM' : '09:30 AM – 12:30 PM',
      maxMarks: 100,
    },
  ];

  if (theory3 !== theory1 && theory3 !== theory2) {
    papers.push({
      code: `${prefix}-${semNum}03`,
      name: `${theory3} (${semester})`,
      credits: 4,
      examType: 'Theory',
      examDate: `${String(baseDay + 4).padStart(2, '0')}-12-2026`,
      slot: shiftAfternoon ? '02:00 PM – 05:00 PM' : '09:30 AM – 12:30 PM',
      maxMarks: 100,
    });
  }

  papers.push({
    code: `${prefix}-${semNum}04P`,
    name: `${theory1} Practical / Viva-Voce Lab`,
    credits: 2,
    examType: 'Practical',
    examDate: `${String(baseDay + 6).padStart(2, '0')}-12-2026`,
    slot: shiftAfternoon ? '09:30 AM – 12:30 PM' : '02:00 PM – 05:00 PM',
    maxMarks: 50,
  });

  return papers;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function parseRangeStartDate(range?: string): Date | null {
  if (!range) return null;
  const dmy = range.match(/(\d{2})-(\d{2})-(\d{4})/);
  if (dmy) {
    return new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
  }
  const textDate = range.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/i);
  if (textDate) {
    const month = MONTH_INDEX[textDate[2].slice(0, 3).toLowerCase()];
    if (month !== undefined) {
      return new Date(Number(textDate[3]), month, Number(textDate[1]));
    }
  }
  return null;
}

function formatDateDmy(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function addExamDays(base: Date, index: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + index * 2);
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return formatDateDmy(d);
}

export interface AdmitCardPaperRow {
  code: string;
  title: string;
  examType: 'Theory' | 'Practical';
  examDate: string; // dd-mm-yyyy
  slot: string;
}

/**
 * Resolves each subject on an ExamApplication into a structured Hall Ticket / Admit Card row
 * with Paper Code, clean Subject Title, Exam Type, Examination Date (dd-mm-yyyy), and Time Slot.
 */
export function resolveAdmitCardPapers(
  examApp: {
    subjects: string[];
    semester: string;
    examDateRange?: string;
    sessionId?: string;
  },
  course?: Course
): AdmitCardPaperRow[] {
  const mapped = getSubjectsForCourseSemester(course, examApp.semester);
  const startDate = parseRangeStartDate(examApp.examDateRange);
  const fallbackYear = (() => {
    const yr = examApp.sessionId?.match(/20(\d{2})/);
    return yr ? Number(`20${yr[1]}`) : 2026;
  })();
  const fallbackBase = startDate ?? new Date(fallbackYear, 11, 14);

  return examApp.subjects.map((rawSubject, idx) => {
    const trimmed = rawSubject.trim();
    const codeMatch = trimmed.match(/^([A-Z]{2,5}-\d{3}[A-Z]?)\s+(.+)$/);
    const extractedCode = codeMatch?.[1];
    let cleanTitle = codeMatch ? codeMatch[2] : trimmed;

    let examType: 'Theory' | 'Practical' = /practical|lab|viva/i.test(cleanTitle) ? 'Practical' : 'Theory';
    cleanTitle = cleanTitle.replace(/\s*\((Theory|Practical)\)\s*$/i, '').trim();

    const matchedPaper =
      mapped.find((p) => extractedCode && p.code === extractedCode) ??
      mapped.find((p) => cleanTitle.toLowerCase() === p.name.toLowerCase()) ??
      mapped.find(
        (p) =>
          p.name.toLowerCase().includes(cleanTitle.toLowerCase()) ||
          cleanTitle.toLowerCase().includes(p.name.toLowerCase())
      ) ??
      mapped[idx];

    if (matchedPaper?.examType) {
      examType = matchedPaper.examType;
    }

    const code = extractedCode ?? matchedPaper?.code ?? `${course?.code ?? 'SUB'}-10${idx + 1}`;
    const slot =
      matchedPaper?.slot ??
      (examType === 'Practical' ? '02:00 PM – 05:00 PM' : '09:30 AM – 12:30 PM');

    let examDate = matchedPaper?.examDate ?? addExamDays(fallbackBase, idx);
    if (startDate && matchedPaper?.examDate) {
      const mParts = matchedPaper.examDate.split('-');
      const mMonth = Number(mParts[1]) - 1;
      const mYear = Number(mParts[2]);
      if (mMonth !== startDate.getMonth() || mYear !== startDate.getFullYear()) {
        examDate = addExamDays(startDate, idx);
      }
    }

    return {
      code,
      title: cleanTitle,
      examType,
      examDate,
      slot,
    };
  });
}

