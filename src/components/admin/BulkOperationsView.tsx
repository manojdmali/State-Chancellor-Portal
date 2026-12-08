import React, { useMemo, useState } from 'react';
import {
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Trash2,
  Users,
  CheckSquare,
  BadgeCheck,
  CreditCard,
  Award,
  Layers,
  BookOpen,
  IndianRupee,
  Calendar,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';
import { ApplicationStatus, BulkStudentImportRow, StudentProfile } from '../../types/portal';
import { PaginationBar } from '../PaginationBar';

const VALID_CATEGORIES: StudentProfile['category'][] = ['General', 'OBC', 'SC', 'ST', 'EWS'];
const VALID_GENDERS: StudentProfile['gender'][] = ['Female', 'Male', 'Other'];

const CSV_HEADER =
  'fullName,fatherName,dob,gender,category,email,mobile,district,boardOrUniversity,stream,percentageMarks,subjects,courseCode,feeStatus';

interface ParsedRowResult {
  rowNumber: number;
  raw: Record<string, string>;
  parsed?: BulkStudentImportRow;
  courseName?: string;
  applicationFee?: number;
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function downloadTextFile(filename: string, content: string, mimeType: string) {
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

export const BulkOperationsView: React.FC = () => {
  const {
    state,
    currentUser,
    bulkImportStudents,
    bulkUpdateApplicationScrutiny,
    bulkApproveRegistrations,
    bulkReconcilePayments,
    publishMeritList,
    notify,
  } = usePortal();

  const [tab, setTab] = useState<'import' | 'actions'>('import');
  const [rawInput, setRawInput] = useState('');
  const [fileName, setFileName] = useState<string>('');
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'errors'>('all');
  const [previewPage, setPreviewPage] = useState(1);
  const [previewPageSize, setPreviewPageSize] = useState(10);
  const [lastImportResult, setLastImportResult] = useState<{
    importedCount: number;
    skippedCount: number;
    createdStudentIds: string[];
  } | null>(null);

  // Batch academic action controls
  const [scrutinyTargetStatus, setScrutinyTargetStatus] = useState<ApplicationStatus>('eligible');
  const [scrutinyRemark, setScrutinyRemark] = useState(
    'Verified in batch scrutiny desk against university eligibility rules.'
  );

  // Tenant-scoped entities
  const scopedCourses = useMemo(
    () =>
      state.courses.filter((c) => {
        if (currentUser?.collegeId) return c.collegeId === currentUser.collegeId;
        if (currentUser?.universityId) return c.universityId === currentUser.universityId;
        return true;
      }),
    [state.courses, currentUser]
  );

  const scopedApps = useMemo(
    () =>
      state.applications.filter((a) => {
        const collegeId = a.allottedCollegeId ?? a.preferences[0]?.collegeId;
        const uniId = a.allottedUniversityId ?? a.preferences[0]?.universityId;
        if (currentUser?.collegeId) return collegeId === currentUser.collegeId;
        if (currentUser?.universityId) return uniId === currentUser.universityId;
        return true;
      }),
    [state.applications, currentUser]
  );

  const scopedPayments = useMemo(
    () =>
      state.payments.filter((p) => {
        if (currentUser?.collegeId) return p.collegeId === currentUser.collegeId;
        if (currentUser?.universityId) return p.universityId === currentUser.universityId;
        return true;
      }),
    [state.payments, currentUser]
  );

  const scopedMeritLists = useMemo(
    () =>
      state.meritLists.filter((m) => {
        if (currentUser?.collegeId) return m.collegeId === currentUser.collegeId;
        if (currentUser?.universityId) return m.universityId === currentUser.universityId;
        return true;
      }),
    [state.meritLists, currentUser]
  );

  const courseByCode = useMemo(() => {
    const map = new Map<string, (typeof state.courses)[number]>();
    for (const c of scopedCourses) {
      map.set(c.code.toUpperCase(), c);
    }
    // Also fallback to all courses if super/department admin
    for (const c of state.courses) {
      if (!map.has(c.code.toUpperCase())) {
        map.set(c.code.toUpperCase(), c);
      }
    }
    return map;
  }, [scopedCourses, state.courses]);

  const existingEmails = useMemo(
    () => new Set(state.students.map((s) => s.email.toLowerCase())),
    [state.students]
  );

  const parsedRows = useMemo<ParsedRowResult[]>(() => {
    const trimmed = rawInput.trim();
    if (!trimmed) return [];

    let rawRecords: Array<Record<string, string>> = [];

    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsedJson = JSON.parse(trimmed);
        const arr = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
        rawRecords = arr.map((item) => {
          const obj: Record<string, string> = {};
          if (item && typeof item === 'object') {
            for (const [k, v] of Object.entries(item)) {
              obj[k] = Array.isArray(v) ? v.join('; ') : String(v ?? '');
            }
          }
          return obj;
        });
      } catch {
        return [
          {
            rowNumber: 1,
            raw: {},
            errors: ['Invalid JSON syntax. Please verify brackets, quotes, and commas.'],
          },
        ];
      }
    } else {
      const lines = trimmed
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        return [
          {
            rowNumber: 1,
            raw: {},
            errors: ['CSV must include a header row and at least one student data row.'],
          },
        ];
      }
      const headers = splitCsvLine(lines[0]);
      rawRecords = lines.slice(1).map((line) => {
        const vals = splitCsvLine(line);
        const rec: Record<string, string> = {};
        headers.forEach((h, idx) => {
          rec[h.trim()] = (vals[idx] ?? '').trim();
        });
        return rec;
      });
    }

    const seenInBatch = new Set<string>();

    return rawRecords.map((rec, idx) => {
      const errors: string[] = [];
      const fullName = (rec.fullName ?? rec.name ?? '').trim();
      const fatherName = (rec.fatherName ?? 'Guardian Name').trim();
      const dob = (rec.dob ?? '2007-06-15').trim();
      const rawGender = (rec.gender ?? 'Female').trim();
      const gender = (VALID_GENDERS.find((g) => g.toLowerCase() === rawGender.toLowerCase()) ??
        'Female') as StudentProfile['gender'];
      const rawCategory = (rec.category ?? 'General').trim();
      const category = VALID_CATEGORIES.find((c) => c.toLowerCase() === rawCategory.toLowerCase());
      const email = (rec.email ?? '').trim().toLowerCase();
      const mobile = (rec.mobile ?? '').replace(/\D/g, '');
      const district = (rec.district ?? 'Capital District').trim();
      const boardOrUniversity = (rec.boardOrUniversity ?? rec.board ?? 'State Higher Secondary Board').trim();
      const stream = (rec.stream ?? 'Science').trim();
      const percentageMarks = Number(rec.percentageMarks ?? rec.marks ?? '');
      const rawSubjects = (rec.subjects ?? rec.subjectsStudied ?? '').trim();
      const subjectsStudied = rawSubjects
        ? rawSubjects
            .split(/[;|]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : ['English', 'Core Paper I', 'Core Paper II'];
      const courseCode = (rec.courseCode ?? '').trim().toUpperCase();
      const feeStatus: 'Verified' | 'Pending' =
        (rec.feeStatus ?? 'Verified').toLowerCase() === 'pending' ? 'Pending' : 'Verified';

      if (fullName.length < 3) errors.push('Full Name required (min 3 chars)');
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push('Valid email required');
      } else if (existingEmails.has(email)) {
        errors.push('Email already registered in portal');
      } else if (seenInBatch.has(email)) {
        errors.push('Duplicate email inside uploaded batch');
      }
      if (mobile.length !== 10) errors.push('Mobile must be 10 digits');
      if (!category) errors.push(`Invalid category "${rawCategory}" (use General/OBC/SC/ST/EWS)`);
      if (Number.isNaN(percentageMarks) || percentageMarks < 33 || percentageMarks > 100) {
        errors.push('Marks % must be between 33 and 100');
      }

      const matchedCourse = courseByCode.get(courseCode);
      if (!matchedCourse) {
        errors.push(`Unknown courseCode "${courseCode || 'empty'}"`);
      }

      if (email) seenInBatch.add(email);

      return {
        rowNumber: idx + 1,
        raw: rec,
        courseName: matchedCourse?.name,
        applicationFee: matchedCourse?.applicationFee,
        errors,
        parsed:
          errors.length === 0 && category && matchedCourse
            ? {
                fullName,
                fatherName,
                dob,
                gender,
                category,
                email,
                mobile,
                district,
                boardOrUniversity,
                stream,
                percentageMarks,
                subjectsStudied,
                courseCode: matchedCourse.code,
                feeStatus,
              }
            : undefined,
      };
    });
  }, [rawInput, existingEmails, courseByCode]);

  const validParsedRows = useMemo(
    () => parsedRows.filter((r) => r.errors.length === 0 && r.parsed),
    [parsedRows]
  );
  const errorParsedRows = useMemo(() => parsedRows.filter((r) => r.errors.length > 0), [parsedRows]);

  const filteredPreview = useMemo(() => {
    if (previewFilter === 'valid') return validParsedRows;
    if (previewFilter === 'errors') return errorParsedRows;
    return parsedRows;
  }, [parsedRows, validParsedRows, errorParsedRows, previewFilter]);

  const safePreviewPage = Math.min(
    previewPage,
    Math.max(1, Math.ceil(filteredPreview.length / previewPageSize))
  );
  const paginatedPreview = filteredPreview.slice(
    (safePreviewPage - 1) * previewPageSize,
    safePreviewPage * previewPageSize
  );

  const buildSampleBatchCsv = (count: number) => {
    const codes = (scopedCourses.length > 0 ? scopedCourses : state.courses).map((c) => c.code);
    const ts = Date.now().toString().slice(-4);
    const sampleProfiles = [
      ['Ananya Deshmukh', 'Rajesh Deshmukh', '2007-04-12', 'Female', 'General', 'Ranchi', 'CBSE', 'Science (PCM)', 91.4, 'Physics; Chemistry; Mathematics; Computer Science'],
      ['Rohan Verma', 'Suresh Verma', '2006-11-23', 'Male', 'OBC', 'Dhanbad', 'JAC Board', 'Science (PCM)', 86.2, 'Physics; Chemistry; Mathematics; English'],
      ['Meera Oraon', 'Birsa Oraon', '2007-02-09', 'Female', 'ST', 'Gumla', 'JAC Board', 'Arts', 79.8, 'History; Political Science; Economics; English'],
      ['Karthik Tiwari', 'Manoj Tiwari', '2007-08-19', 'Male', 'EWS', 'Bokaro', 'CBSE', 'Commerce', 88.5, 'Accountancy; Business Studies; Economics; Mathematics'],
      ['Pooja Kumari', 'Dinesh Prasad', '2006-09-30', 'Female', 'OBC', 'Hazaribagh', 'JAC Board', 'Science (PCB)', 84.0, 'Biology; Chemistry; Physics; English'],
      ['Siddharth Nair', 'Prakash Nair', '2007-01-17', 'Male', 'General', 'Jamshedpur', 'ICSE', 'Science (PCM)', 93.6, 'Mathematics; Physics; Computer Science; English'],
      ['Nandini Mahto', 'Ramesh Mahto', '2007-05-21', 'Female', 'OBC', 'Giridih', 'JAC Board', 'Commerce', 81.2, 'Accountancy; Economics; Commercial Law; English'],
      ['Arjun Paswan', 'Bhola Paswan', '2006-12-03', 'Male', 'SC', 'Deoghar', 'JAC Board', 'Arts', 76.5, 'History; Sociology; Hindi; English'],
      ['Shruti Sinha', 'Alok Sinha', '2007-03-14', 'Female', 'General', 'Ranchi', 'CBSE', 'Science (PCM)', 89.7, 'Mathematics; Physics; Chemistry; Informatics'],
      ['Deepak Murmu', 'Soren Murmu', '2006-10-28', 'Male', 'ST', 'Dumka', 'JAC Board', 'Science (PCM)', 78.4, 'Physics; Mathematics; Chemistry; English'],
      ['Ritika Agarwal', 'Sanjay Agarwal', '2007-07-08', 'Female', 'EWS', 'Jamshedpur', 'CBSE', 'Commerce', 90.1, 'Accountancy; Finance; Economics; Mathematics'],
      ['Vivek Kumar', 'Ashok Kumar', '2006-06-25', 'Male', 'OBC', 'Palamu', 'JAC Board', 'Arts', 74.9, 'Economics; Geography; Political Science; English'],
      ['Tanvi Banerjee', 'Subir Banerjee', '2007-09-11', 'Female', 'General', 'Dhanbad', 'ICSE', 'Science (PCM)', 94.2, 'Mathematics; Computer Science; Physics; English'],
      ['Harshvardhan Roy', 'Nitin Roy', '2006-08-05', 'Male', 'SC', 'Bokaro', 'CBSE', 'Commerce', 82.6, 'Accountancy; Business Studies; Economics; English'],
      ['Komal Hansda', 'Lakshman Hansda', '2007-02-27', 'Female', 'ST', 'Chaibasa', 'JAC Board', 'Science (PCB)', 80.5, 'Chemistry; Biology; Physics; English'],
    ];

    const rows = sampleProfiles.slice(0, count).map((p, i) => {
      const code = codes[i % codes.length] ?? 'BSC-CS';
      const slug = String(p[0]).toLowerCase().replace(/[^a-z]+/g, '.');
      const email = `${slug}.${ts}@student.edu.in`;
      const mobile = `98${String(35000000 + Number(ts) * 100 + i).slice(0, 8)}`;
      const feeStatus = i % 5 === 0 ? 'Pending' : 'Verified';
      return `${p[0]},${p[1]},${p[2]},${p[3]},${p[4]},${email},${mobile},${p[5]},${p[6]},${p[7]},${p[8]},"${p[9]}",${code},${feeStatus}`;
    });

    return [CSV_HEADER, ...rows].join('\n');
  };

  const handleDownloadTemplate = () => {
    const csv = buildSampleBatchCsv(3);
    downloadTextFile('state_chancellor_student_bulk_template.csv', `\uFEFF${csv}`, 'text/csv;charset=utf-8');
    notify('Downloaded official Bulk Student Import CSV template (3 sample rows included).', 'info');
  };

  const handleLoadSampleBatch = () => {
    setRawInput(buildSampleBatchCsv(15));
    setFileName('sample_batch_15_students_2026.csv');
    setPreviewPage(1);
    setLastImportResult(null);
    notify('Loaded 15-student realistic batch ready for validation and import.', 'info');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setRawInput(String(reader.result ?? ''));
      setPreviewPage(1);
      setLastImportResult(null);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCommitImport = () => {
    const rowsToImport = validParsedRows
      .map((r) => r.parsed)
      .filter((r): r is BulkStudentImportRow => Boolean(r));
    if (rowsToImport.length === 0) {
      notify('No valid rows ready to import. Resolve flagged validation issues first.', 'warning');
      return;
    }
    const summary = bulkImportStudents(rowsToImport);
    setLastImportResult(summary);
    setRawInput('');
    setFileName('');
  };

  // Batch academic queue counts
  const scrutinyPendingApps = scopedApps.filter((a) => ['submitted', 'under_scrutiny'].includes(a.status));
  const confirmedAwaitingReg = scopedApps.filter((a) => a.status === 'admission_confirmed');
  const pendingFeeTxns = scopedPayments.filter((p) => p.status === 'Pending');
  const pendingFeeSum = pendingFeeTxns.reduce((s, p) => s + p.amount, 0);
  const draftMeritLists = scopedMeritLists.filter((m) => m.status === 'Draft');

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0F294A]" style={{ fontFamily: 'var(--font-display)' }}>
            Bulk Student Import & Batch Operations Workbench
          </h1>
          <p className="text-xs text-[#475569] mt-0.5">
            Onboard student cohorts via CSV/JSON with live validation, or execute bulk scrutiny, registration sign-off, and fee reconciliation.
          </p>
        </div>

        <div className="inline-flex rounded-md border border-[#CBD5E1] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setTab('import')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded cursor-pointer ${
              tab === 'import' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F294A]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Bulk Student Import</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('actions')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded cursor-pointer ${
              tab === 'actions' ? 'bg-[#0F294A] text-white' : 'text-[#475569] hover:text-[#0F294A]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Batch Academic Actions</span>
          </button>
        </div>
      </div>

      {/* TAB 1: BULK STUDENT IMPORT */}
      {tab === 'import' && (
        <div className="space-y-5">
          {lastImportResult && (
            <div className="rounded-lg border border-[#15803D]/30 bg-[#F0FDF4] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-[#14532D] text-sm">
                    Bulk Import Completed — {lastImportResult.importedCount} Students & Applications Created
                  </div>
                  <div className="text-[#166534] mt-0.5">
                    Assigned Student IDs:{' '}
                    <span className="font-mono font-semibold">
                      {lastImportResult.createdStudentIds.slice(0, 6).join(', ')}
                      {lastImportResult.createdStudentIds.length > 6
                        ? ` +${lastImportResult.createdStudentIds.length - 6} more`
                        : ''}
                    </span>
                    {lastImportResult.skippedCount > 0 && ` · Skipped ${lastImportResult.skippedCount} duplicate/invalid rows.`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastImportResult(null)}
                className="px-3 py-1.5 rounded border border-[#15803D]/30 bg-white text-xs font-semibold text-[#166534] hover:bg-[#DCFCE7] cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Upload & Template Card */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">Step 1: Upload CSV / JSON or Load Sample Batch</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Supported course codes in your scope:{' '}
                  <span className="font-mono font-semibold text-[#0F294A]">
                    {(scopedCourses.length > 0 ? scopedCourses : state.courses).map((c) => c.code).join(', ')}
                  </span>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#CBD5E1] bg-white text-xs font-semibold text-[#0F294A] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV Template</span>
                </button>
                <label className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#0F294A] text-white text-xs font-semibold hover:bg-[#163A66] cursor-pointer">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Upload CSV / JSON</span>
                  <input
                    type="file"
                    accept=".csv,.json,.txt"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={handleLoadSampleBatch}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#C2571A] text-white text-xs font-semibold hover:bg-[#A34713] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load 15-Student Sample Batch</span>
                </button>
                {rawInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setRawInput('');
                      setFileName('');
                    }}
                    className="min-h-[40px] inline-flex items-center gap-1 px-2.5 py-2 rounded-md border border-[#FECACA] text-xs font-semibold text-[#B91C1C] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {fileName && (
              <div className="text-xs font-mono text-[#0F294A] bg-[#EEF4FA] border border-[#0F294A]/15 rounded px-3 py-2 flex items-center justify-between">
                <span>Loaded File: <strong>{fileName}</strong></span>
                <span>{parsedRows.length} rows detected</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-[#475569] mb-1.5">
                Paste CSV or JSON Student Cohort Data (Subjects separated by semicolon `;`)
              </label>
              <textarea
                rows={6}
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  setPreviewPage(1);
                }}
                placeholder={`${CSV_HEADER}\nAnanya Deshmukh,Rajesh Deshmukh,2007-04-12,Female,General,ananya.d@student.edu.in,9835012345,Ranchi,CBSE,Science (PCM),91.4,"Physics; Chemistry; Mathematics",BSC-CS,Verified`}
                className="w-full rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none"
              />
            </div>
          </div>

          {/* Step 2: Live Validation Preview & Commit */}
          {parsedRows.length > 0 && (
            <div className="bg-white rounded-lg border border-[#E2E8F0] overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-4 bg-[#F8FAFC]">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="px-3 py-1.5 rounded bg-white border border-[#CBD5E1] font-mono">
                    Parsed: <strong className="text-[#0F294A]">{parsedRows.length}</strong>
                  </div>
                  <div className="px-3 py-1.5 rounded bg-[#F0FDF4] border border-[#15803D]/30 font-mono text-[#166534]">
                    Valid Ready: <strong>{validParsedRows.length}</strong>
                  </div>
                  <div className="px-3 py-1.5 rounded bg-[#FEF2F2] border border-[#B91C1C]/30 font-mono text-[#991B1B]">
                    Flagged Errors: <strong>{errorParsedRows.length}</strong>
                  </div>

                  <div className="inline-flex rounded border border-[#CBD5E1] bg-white p-0.5">
                    {(['all', 'valid', 'errors'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => {
                          setPreviewFilter(f);
                          setPreviewPage(1);
                        }}
                        className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer capitalize ${
                          previewFilter === f ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={validParsedRows.length === 0}
                  onClick={handleCommitImport}
                  className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] disabled:opacity-40 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Import {validParsedRows.length} Valid Students & Applications</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F1F5F9] text-[#475569] border-b border-[#E2E8F0]">
                      <th className="py-2.5 px-3 font-semibold">#</th>
                      <th className="py-2.5 px-3 font-semibold">Validation</th>
                      <th className="py-2.5 px-3 font-semibold">Student & DOB</th>
                      <th className="py-2.5 px-3 font-semibold">Contact & Category</th>
                      <th className="py-2.5 px-3 font-semibold">Subjects & Marks</th>
                      <th className="py-2.5 px-3 font-semibold">Target Programme & Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {paginatedPreview.map((row) => {
                      const valid = row.errors.length === 0 && row.parsed;
                      return (
                        <tr key={row.rowNumber} className={valid ? 'hover:bg-[#F8FAFC]' : 'bg-[#FEF2F2]/60'}>
                          <td className="py-2.5 px-3 font-mono text-[#64748B]">{row.rowNumber}</td>
                          <td className="py-2.5 px-3">
                            {valid ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-semibold text-[11px]">
                                <CheckCircle2 className="w-3 h-3" /> Valid
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B] font-semibold text-[11px]">
                                  <AlertTriangle className="w-3 h-3" /> Error
                                </span>
                                <div className="text-[11px] text-[#991B1B]">{row.errors.join('; ')}</div>
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#0F172A]">{row.parsed?.fullName ?? row.raw.fullName ?? '—'}</div>
                            <div className="text-[11px] text-[#64748B] flex items-center gap-1.5 mt-0.5 font-mono">
                              <Calendar className="w-3 h-3 text-[#C2571A]" />
                              <span>DOB: {row.parsed?.dob ?? row.raw.dob ?? '—'}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-mono text-[11px] text-[#0F172A]">{row.parsed?.email ?? row.raw.email ?? '—'}</div>
                            <div className="text-[11px] text-[#475569] mt-0.5">
                              {row.parsed?.mobile ?? row.raw.mobile ?? '—'} ·{' '}
                              <strong className="text-[#0F294A]">{row.parsed?.category ?? row.raw.category ?? '—'}</strong>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 max-w-[240px]">
                            <div className="font-mono font-bold text-[#0F294A]">
                              {row.parsed?.percentageMarks ?? row.raw.percentageMarks ?? '—'}% ({row.parsed?.stream ?? row.raw.stream ?? '—'})
                            </div>
                            <div className="text-[11px] text-[#334155] flex items-start gap-1 mt-0.5">
                              <BookOpen className="w-3 h-3 text-[#0F294A] shrink-0 mt-0.5" />
                              <span className="truncate">
                                {row.parsed?.subjectsStudied.join(', ') ?? row.raw.subjects ?? '—'}
                              </span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-semibold text-[#0F294A]">{row.courseName ?? row.raw.courseCode ?? '—'}</div>
                            {typeof row.applicationFee === 'number' && (
                              <div className="text-[11px] font-mono text-[#166534] flex items-center gap-1 mt-0.5">
                                <IndianRupee className="w-3 h-3" />
                                <span>
                                  INR {row.applicationFee.toLocaleString('en-IN')} ({row.parsed?.feeStatus ?? 'Verified'})
                                </span>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <PaginationBar
                currentPage={safePreviewPage}
                totalItems={filteredPreview.length}
                pageSize={previewPageSize}
                onPageChange={setPreviewPage}
                pageSizeOptions={[5, 10, 25]}
                onPageSizeChange={setPreviewPageSize}
                itemLabel="staged rows"
              />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BATCH ACADEMIC ACTIONS */}
      {tab === 'actions' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Batch 1: Scrutiny */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F294A]">Bulk Application Scrutiny Sign-Off</h3>
                    <p className="text-xs text-[#64748B]">Process all pending submitted / under-scrutiny applications in scope.</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#C2571A] bg-[#FFFBEB] border border-[#F59E0B]/40 px-2.5 py-1 rounded">
                  {scrutinyPendingApps.length} queued
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">Batch Target Disposition</label>
                  <select
                    value={scrutinyTargetStatus}
                    onChange={(e) => setScrutinyTargetStatus(e.target.value as ApplicationStatus)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 bg-white text-xs font-medium"
                  >
                    <option value="eligible">Mark Eligible (Verify All Docs)</option>
                    <option value="under_scrutiny">Move to Under Scrutiny</option>
                    <option value="correction_required">Flag Correction Required</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">Audit Remark</label>
                  <input
                    type="text"
                    value={scrutinyRemark}
                    onChange={(e) => setScrutinyRemark(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={scrutinyPendingApps.length === 0}
              onClick={() =>
                bulkUpdateApplicationScrutiny(
                  scrutinyPendingApps.map((a) => a.id),
                  scrutinyTargetStatus,
                  scrutinyRemark
                )
              }
              className="min-h-[42px] w-full rounded-md bg-[#0F294A] text-white text-xs font-bold hover:bg-[#163A66] disabled:opacity-40 cursor-pointer"
            >
              Execute Bulk Scrutiny on {scrutinyPendingApps.length} Queued Applications
            </button>
          </div>

          {/* Batch 2: Registrar Registration Generation */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                    <BadgeCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F294A]">Bulk University Enrolment Sign-Off</h3>
                    <p className="text-xs text-[#64748B]">
                      Issue collision-free University Registration Numbers for all confirmed admissions.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#15803D] bg-[#F0FDF4] border border-[#15803D]/30 px-2.5 py-1 rounded">
                  {confirmedAwaitingReg.length} awaiting
                </span>
              </div>
              <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3">
                Generates official <span className="font-mono font-semibold">REG-[UNI]-2026-XXXXXX</span> IDs, maps core programme subjects, and sends automatic student portal notifications.
              </p>
            </div>

            <button
              type="button"
              disabled={confirmedAwaitingReg.length === 0}
              onClick={() => bulkApproveRegistrations(confirmedAwaitingReg.map((a) => a.id))}
              className="min-h-[42px] w-full rounded-md bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] disabled:opacity-40 cursor-pointer"
            >
              Approve & Generate {confirmedAwaitingReg.length} Registration Numbers
            </button>
          </div>

          {/* Batch 3: Pending Fee Reconciliation */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-[#FFFBEB] text-[#B45309] flex items-center justify-center">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F294A]">Bulk Fee Gateway Reconciliation</h3>
                    <p className="text-xs text-[#64748B]">
                      Verify pending UPI / NetBanking / Challan fee receipts and unlock student applications.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#B45309] bg-[#FFFBEB] border border-[#F59E0B]/40 px-2.5 py-1 rounded">
                  {pendingFeeTxns.length} pending
                </span>
              </div>
              <div className="text-xs font-mono text-[#166534] bg-[#F0FDF4] border border-[#15803D]/25 rounded p-3">
                Total Pending Value: <strong>INR {pendingFeeSum.toLocaleString('en-IN')}</strong> across {pendingFeeTxns.length} transactions
              </div>
            </div>

            <button
              type="button"
              disabled={pendingFeeTxns.length === 0}
              onClick={() =>
                bulkReconcilePayments(
                  pendingFeeTxns.map((p) => p.id),
                  'Verified'
                )
              }
              className="min-h-[42px] w-full rounded-md bg-[#C2571A] text-white text-xs font-bold hover:bg-[#A34713] disabled:opacity-40 cursor-pointer"
            >
              Verify & Reconcile {pendingFeeTxns.length} Pending Fee Receipts
            </button>
          </div>

          {/* Batch 4: Draft Merit List Publication */}
          <div className="bg-white rounded-lg border border-[#E2E8F0] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-md bg-[#EEF4FA] text-[#0F294A] flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0F294A]">Bulk Publish Draft Merit Lists</h3>
                    <p className="text-xs text-[#64748B]">
                      Release all approved draft merit lists simultaneously and notify shortlisted candidates.
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#0F294A] bg-[#EEF4FA] border border-[#0F294A]/20 px-2.5 py-1 rounded">
                  {draftMeritLists.length} drafts
                </span>
              </div>
              <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3">
                {draftMeritLists.length > 0
                  ? `Draft lists ready: ${draftMeritLists.map((m) => m.id).join(', ')}`
                  : 'All merit lists in your current scope are already published. Generate new drafts from Merit Engine.'}
              </p>
            </div>

            <button
              type="button"
              disabled={draftMeritLists.length === 0}
              onClick={() => {
                draftMeritLists.forEach((m) => publishMeritList(m.id));
              }}
              className="min-h-[42px] w-full rounded-md bg-[#0F294A] text-white text-xs font-bold hover:bg-[#163A66] disabled:opacity-40 cursor-pointer"
            >
              Publish {draftMeritLists.length} Draft Merit Lists Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
