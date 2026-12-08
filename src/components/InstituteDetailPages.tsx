import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Sliders,
  Plus,
  Edit3,
  Save,
  X,
  ExternalLink,
  Search,
  List,
  LayoutGrid,
  ArrowUp,
  ArrowDown,
  Trash2,
  Globe,
  Mail,
  Phone,
  MapPin,
  RefreshCw,
} from 'lucide-react';
import { usePortal } from '../context/PortalContext';
import {
  AdmissionStepConfig,
  CategoryCutoffMarks,
  CategorySeatMatrix,
  College,
  Course,
  University,
} from '../types/portal';
import { CategorySeatCutoffStrip, InstitutionLogo } from './InstitutionCrestAndApaar';
import { StatusText } from './StatusText';
import type { DetailRoute } from './InnerDetailPages';

const CATEGORY_KEYS: Array<{ key: keyof CategorySeatMatrix; label: string; policyPct: number }> = [
  { key: 'open', label: 'Open / General', policyPct: 40 },
  { key: 'obc', label: 'OBC', policyPct: 27 },
  { key: 'sc', label: 'SC', policyPct: 15 },
  { key: 'st', label: 'ST', policyPct: 8 },
  { key: 'ews', label: 'EWS', policyPct: 10 },
];

function computePolicySeats(total: number): CategorySeatMatrix {
  const safe = Math.max(5, Math.round(total));
  const obc = Math.round(safe * 0.27);
  const sc = Math.round(safe * 0.15);
  const st = Math.round(safe * 0.08);
  const ews = Math.round(safe * 0.1);
  const open = Math.max(1, safe - (obc + sc + st + ews));
  return { open, obc, sc, st, ews };
}

function sumCategorySeats(m?: CategorySeatMatrix): number {
  if (!m) return 0;
  return m.open + m.obc + m.sc + m.st + m.ews;
}

function stepStatusTone(status: AdmissionStepConfig['status']): string {
  switch (status) {
    case 'Completed':
      return 'text-[#15803D] bg-[#F0FDF4] border-[#BBF7D0]';
    case 'Active':
      return 'text-[#C2571A] bg-[#FFF7ED] border-[#FED7AA]';
    case 'Paused':
      return 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]';
    default:
      return 'text-[#0F294A] bg-[#F8FAFC] border-[#CBD5E1]';
  }
}

/* ============================================================================
 * 1. INSTITUTE (COLLEGE / SCHOOL / SKILL CAMPUS) DETAIL & CONFIGURATION PAGE
 * ============================================================================ */
export const InstituteDetailPage: React.FC<{
  collegeId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ collegeId, onNavigateDetail }) => {
  const {
    state,
    currentUser,
    updateCollege,
    updateCourse,
    addInstitutionRecord,
    notify,
  } = usePortal();

  const college = state.colleges.find((c) => c.id === collegeId);
  const parentUni = college ? state.universities.find((u) => u.id === college.universityId) : undefined;

  const canConfigure =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'department_admin' ||
    currentUser?.role === 'university_admin' ||
    currentUser?.role === 'college_admin';

  const [activeTab, setActiveTab] = useState<'branches' | 'steps' | 'profile' | 'students'>('branches');

  // Branch inline configuration state
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editBranchForm, setEditBranchForm] = useState<{
    name: string;
    code: string;
    branchCode: string;
    department: string;
    level: Course['level'];
    durationYears: string;
    facultyLead: string;
    facultyCount: string;
    applicationFee: string;
    admissionFee: string;
    examFee: string;
    seats: CategorySeatMatrix;
    cutoffs: CategoryCutoffMarks;
    subjects: string;
  } | null>(null);

  // Add new branch form state
  const [showAddBranch, setShowAddBranch] = useState(false);
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchDept, setNewBranchDept] = useState('');
  const [newBranchLevel, setNewBranchLevel] = useState<Course['level']>('UG');
  const [newBranchDuration, setNewBranchDuration] = useState('4');
  const [newBranchFacultyLead, setNewBranchFacultyLead] = useState('');
  const [newBranchFacultyCount, setNewBranchFacultyCount] = useState('12');
  const [newBranchTotalSeats, setNewBranchTotalSeats] = useState('60');
  const [newBranchSeats, setNewBranchSeats] = useState<CategorySeatMatrix>(() => computePolicySeats(60));
  const [newBranchCutoffs, setNewBranchCutoffs] = useState<CategoryCutoffMarks>({
    open: 80.0,
    obc: 74.0,
    sc: 66.0,
    st: 62.0,
    ews: 76.0,
  });
  const [newBranchAppFee, setNewBranchAppFee] = useState('500');
  const [newBranchAdmFee, setNewBranchAdmFee] = useState('4200');
  const [newBranchExamFee, setNewBranchExamFee] = useState('1100');
  const [newBranchSubjects, setNewBranchSubjects] = useState('Core Paper I, Core Paper II, Practical Lab, AEC');

  // Admission Steps inline editor & add step state
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editStepDraft, setEditStepDraft] = useState<AdmissionStepConfig | null>(null);
  const [showAddStep, setShowAddStep] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDesc, setNewStepDesc] = useState('');
  const [newStepStart, setNewStepStart] = useState('2026-07-28');
  const [newStepEnd, setNewStepEnd] = useState('2026-08-04');
  const [newStepRole, setNewStepRole] = useState('Admission Officer');
  const [newStepRule, setNewStepRule] = useState('Inter-se merit verification mandatory');
  const [newStepMandatory, setNewStepMandatory] = useState(true);

  // Counselling & Quota settings state
  const [counsellingMode, setCounsellingMode] = useState<NonNullable<College['counsellingMode']>>(
    college?.counsellingMode ?? 'Centralized CAP Rounds'
  );
  const [minorityQuota, setMinorityQuota] = useState(String(college?.minorityQuotaPercent ?? 0));
  const [managementQuota, setManagementQuota] = useState(String(college?.managementQuotaPercent ?? 0));
  const [hostelCapacity, setHostelCapacity] = useState(String(college?.hostelCapacity ?? 180));
  const [scholarshipCodesText, setScholarshipCodesText] = useState(
    (college?.scholarshipCodes ?? ['STATE-POST-MATRIC', 'EWS-TUITION-WAIVER']).join(', ')
  );

  // Profile editor state
  const [profileForm, setProfileForm] = useState({
    name: college?.name ?? '',
    code: college?.code ?? '',
    aisheCode: college?.aisheCode ?? '',
    universityId: college?.universityId ?? '',
    institutionType: (college?.institutionType ?? 'Degree College') as NonNullable<College['institutionType']>,
    category: (college?.category ?? 'Constituent') as College['category'],
    naacGrade: college?.naacGrade ?? 'A',
    principalName: college?.principalName ?? '',
    facultyCount: String(college?.facultyCount ?? 50),
    district: college?.district ?? '',
    address: college?.address ?? '',
    email: college?.email ?? '',
    phone: college?.phone ?? '',
    website: college?.website ?? '',
    academicUnits: (college?.academicUnits ?? []).join(', '),
    facilities: (college?.facilities ?? []).join(', '),
  });

  // Student applicants tab filter
  const [studentSearch, setStudentSearch] = useState('');
  const [studentBranchFilter, setStudentBranchFilter] = useState('ALL');

  const instituteCourses = useMemo(
    () => state.courses.filter((c) => c.collegeId === collegeId),
    [state.courses, collegeId]
  );

  const instituteApps = useMemo(() => {
    const courseIds = new Set(instituteCourses.map((c) => c.id));
    return state.applications.filter(
      (a) =>
        a.allottedCollegeId === collegeId ||
        a.preferences.some((p) => p.collegeId === collegeId || courseIds.has(p.courseId))
    );
  }, [state.applications, instituteCourses, collegeId]);

  const filteredApps = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return instituteApps.filter((a) => {
      if (studentBranchFilter !== 'ALL') {
        const matchesBranch =
          a.allottedCourseId === studentBranchFilter ||
          a.preferences.some((p) => p.courseId === studentBranchFilter);
        if (!matchesBranch) return false;
      }
      if (!q) return true;
      const stu = state.students.find((s) => s.id === a.studentId);
      return (
        a.studentName.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.studentId.toLowerCase().includes(q) ||
        (stu?.apaarId ?? '').toLowerCase().includes(q)
      );
    });
  }, [instituteApps, studentSearch, studentBranchFilter, state.students]);

  const rollupCategorySeats: CategorySeatMatrix = useMemo(() => {
    if (instituteCourses.length === 0) {
      return college?.categorySeats ?? computePolicySeats(60);
    }
    const totals: CategorySeatMatrix = { open: 0, obc: 0, sc: 0, st: 0, ews: 0 };
    for (const crs of instituteCourses) {
      const m = crs.categorySeats ?? computePolicySeats(crs.totalSeats);
      totals.open += m.open;
      totals.obc += m.obc;
      totals.sc += m.sc;
      totals.st += m.st;
      totals.ews += m.ews;
    }
    return totals;
  }, [instituteCourses, college?.categorySeats]);

  const rollupCategoryCutoffs: CategoryCutoffMarks = useMemo(() => {
    const withCutoffs = instituteCourses.filter((c) => Boolean(c.categoryCutoffs));
    if (withCutoffs.length === 0) {
      return college?.categoryCutoffs ?? { open: 78, obc: 72, sc: 64, st: 60, ews: 74 };
    }
    const sum: CategoryCutoffMarks = { open: 0, obc: 0, sc: 0, st: 0, ews: 0 };
    for (const c of withCutoffs) {
      sum.open += c.categoryCutoffs!.open;
      sum.obc += c.categoryCutoffs!.obc;
      sum.sc += c.categoryCutoffs!.sc;
      sum.st += c.categoryCutoffs!.st;
      sum.ews += c.categoryCutoffs!.ews;
    }
    return {
      open: Number((sum.open / withCutoffs.length).toFixed(1)),
      obc: Number((sum.obc / withCutoffs.length).toFixed(1)),
      sc: Number((sum.sc / withCutoffs.length).toFixed(1)),
      st: Number((sum.st / withCutoffs.length).toFixed(1)),
      ews: Number((sum.ews / withCutoffs.length).toFixed(1)),
    };
  }, [instituteCourses, college?.categoryCutoffs]);

  if (!college) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        Institute <span className="font-mono font-semibold text-[#0F294A]">{collegeId}</span> was not found in the master registry.
      </div>
    );
  }

  const steps = college.admissionSteps ?? [];
  const activeStepCount = steps.filter((s) => s.status === 'Active').length;
  const completedStepCount = steps.filter((s) => s.status === 'Completed').length;

  // Compute live institute intake, filled, vacant, and category rollup directly from branches (falling back to college.categorySeats)
  const totalSanctionedSeats =
    instituteCourses.length > 0
      ? instituteCourses.reduce((sum, c) => sum + c.totalSeats, 0)
      : sumCategorySeats(college.categorySeats);
  const totalFilledSeats = instituteCourses.reduce((sum, c) => sum + c.filledSeats, 0);
  const totalVacantSeats = Math.max(0, totalSanctionedSeats - totalFilledSeats);
  const occupancyPct = totalSanctionedSeats > 0 ? Math.round((totalFilledSeats / totalSanctionedSeats) * 100) : 0;

  const logoKind =
    college.institutionType === 'Junior College / School'
      ? 'school'
      : college.institutionType === 'Skill & Vocational Institute'
        ? 'skill'
        : 'college';

  const openBranchEditor = (crs: Course) => {
    setEditingCourseId(crs.id);
    setEditBranchForm({
      name: crs.name,
      code: crs.code,
      branchCode: crs.branchCode ?? `BR-${crs.code}`,
      department: crs.department,
      level: crs.level,
      durationYears: String(crs.durationYears),
      facultyLead: crs.facultyLead ?? '',
      facultyCount: String(crs.facultyCount ?? 10),
      applicationFee: String(crs.applicationFee),
      admissionFee: String(crs.admissionFee),
      examFee: String(crs.examFee),
      seats: crs.categorySeats ? { ...crs.categorySeats } : computePolicySeats(crs.totalSeats),
      cutoffs: crs.categoryCutoffs
        ? { ...crs.categoryCutoffs }
        : { open: 78, obc: 72, sc: 64, st: 60, ews: 74 },
      subjects: crs.subjects.join(', '),
    });
  };

  const handleSaveBranchEdit = (crs: Course) => {
    if (!editBranchForm) return;
    const sumSeats = sumCategorySeats(editBranchForm.seats);
    if (sumSeats < crs.filledSeats) {
      notify(
        `Sanctioned intake (${sumSeats}) cannot be less than already filled seats (${crs.filledSeats}).`,
        'error'
      );
      return;
    }
    const parsedSubjects = editBranchForm.subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    updateCourse(crs.id, {
      name: editBranchForm.name.trim() || crs.name,
      code: editBranchForm.code.trim().toUpperCase() || crs.code,
      branchCode: editBranchForm.branchCode.trim().toUpperCase(),
      department: editBranchForm.department.trim() || crs.department,
      level: editBranchForm.level,
      durationYears: Math.max(1, Number(editBranchForm.durationYears) || crs.durationYears),
      facultyLead: editBranchForm.facultyLead.trim() || undefined,
      facultyCount: Math.max(1, Number(editBranchForm.facultyCount) || 8),
      applicationFee: Math.max(0, Number(editBranchForm.applicationFee) || 0),
      admissionFee: Math.max(0, Number(editBranchForm.admissionFee) || 0),
      examFee: Math.max(0, Number(editBranchForm.examFee) || 0),
      categorySeats: editBranchForm.seats,
      totalSeats: sumSeats,
      categoryCutoffs: editBranchForm.cutoffs,
      subjects: parsedSubjects.length > 0 ? parsedSubjects : crs.subjects,
    });
    setEditingCourseId(null);
    setEditBranchForm(null);
  };

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;
    const maxNum = state.courses.reduce((m, c) => {
      const match = c.id.match(/(\d+)$/);
      return match ? Math.max(m, Number(match[1])) : m;
    }, 0);
    const nextId = `CRS-${String(maxNum + 1).padStart(3, '0')}`;
    const totalSeats = sumCategorySeats(newBranchSeats);
    const codeClean =
      newBranchCode.trim().toUpperCase() ||
      `${newBranchLevel.slice(0, 3).toUpperCase()}-${String(maxNum + 1).padStart(2, '0')}`;
    const parsedSubs = newBranchSubjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const newCourse: Course = {
      id: nextId,
      code: codeClean,
      branchCode: `BR-${codeClean}`,
      universityId: college.universityId,
      collegeId: college.id,
      department: newBranchDept.trim() || 'General Academic Department',
      name: newBranchName.trim(),
      level: newBranchLevel,
      durationYears: Math.max(1, Number(newBranchDuration) || 3),
      subjects: parsedSubs.length > 0 ? parsedSubs : ['Core Paper I', 'Core Paper II', 'Elective'],
      subjectCombinations: [parsedSubs.slice(0, 3).join(' + ') || 'Core Track'],
      facultyLead: newBranchFacultyLead.trim() || 'Head of Department',
      facultyCount: Math.max(1, Number(newBranchFacultyCount) || 10),
      totalSeats,
      filledSeats: 0,
      categorySeats: { ...newBranchSeats },
      categoryCutoffs: { ...newBranchCutoffs },
      applicationFee: Math.max(0, Number(newBranchAppFee) || 500),
      admissionFee: Math.max(0, Number(newBranchAdmFee) || 3500),
      examFee: Math.max(0, Number(newBranchExamFee) || 1000),
    };

    addInstitutionRecord('course', newCourse);
    setShowAddBranch(false);
    setNewBranchName('');
    setNewBranchCode('');
    setNewBranchDept('');
    setNewBranchFacultyLead('');
  };

  const handleStepStatusChange = (stepId: string, nextStatus: AdmissionStepConfig['status']) => {
    const updated = steps.map((s) => (s.id === stepId ? { ...s, status: nextStatus } : s));
    updateCollege(college.id, { admissionSteps: updated });
  };

  const handleSaveStepEdit = () => {
    if (!editStepDraft) return;
    const updated = steps.map((s) => (s.id === editStepDraft.id ? editStepDraft : s));
    updateCollege(college.id, { admissionSteps: updated });
    setEditingStepId(null);
    setEditStepDraft(null);
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= steps.length) return;
    const copy = [...steps];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, item);
    const renumbered = copy.map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
    updateCollege(college.id, { admissionSteps: renumbered });
  };

  const handleDeleteStep = (stepId: string) => {
    if (steps.length <= 1) {
      notify('An institute must retain at least one admission step.', 'warning');
      return;
    }
    const filtered = steps
      .filter((s) => s.id !== stepId)
      .map((s, idx) => ({ ...s, stepNumber: idx + 1 }));
    updateCollege(college.id, { admissionSteps: filtered });
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    const nextStep: AdmissionStepConfig = {
      id: `${college.id}-STEP-${Date.now().toString().slice(-4)}`,
      stepNumber: steps.length + 1,
      title: newStepTitle.trim(),
      description: newStepDesc.trim() || 'Configured institutional counselling and seat confirmation round.',
      startDate: newStepStart,
      endDate: newStepEnd,
      status: 'Scheduled',
      mandatory: newStepMandatory,
      responsibleRole: newStepRole.trim() || 'Admission Officer',
      seatLockRule: newStepRule.trim() || undefined,
    };
    updateCollege(college.id, { admissionSteps: [...steps, nextStep] });
    setShowAddStep(false);
    setNewStepTitle('');
    setNewStepDesc('');
  };

  const handleSavePolicyConfig = (e: React.FormEvent) => {
    e.preventDefault();
    updateCollege(college.id, {
      counsellingMode,
      minorityQuotaPercent: Math.min(50, Math.max(0, Number(minorityQuota) || 0)),
      managementQuotaPercent: Math.min(30, Math.max(0, Number(managementQuota) || 0)),
      hostelCapacity: Math.max(0, Number(hostelCapacity) || 0),
      scholarshipCodes: scholarshipCodesText
        .split(',')
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean),
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.name.trim()) return;
    updateCollege(college.id, {
      name: profileForm.name.trim(),
      code: profileForm.code.trim().toUpperCase(),
      aisheCode: profileForm.aisheCode.trim().toUpperCase(),
      universityId: profileForm.universityId,
      institutionType: profileForm.institutionType,
      category: profileForm.category,
      naacGrade: profileForm.naacGrade.trim(),
      principalName: profileForm.principalName.trim(),
      facultyCount: Math.max(1, Number(profileForm.facultyCount) || 20),
      district: profileForm.district.trim(),
      address: profileForm.address.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
      website: profileForm.website.trim(),
      academicUnits: profileForm.academicUnits
        .split(',')
        .map((u) => u.trim())
        .filter(Boolean),
      facilities: profileForm.facilities
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
    });
  };

  return (
    <div className="space-y-5">
      {/* Institute Hero Header */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <InstitutionLogo code={college.code} color={college.brandColor} kind={logoKind} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#475569]">
                <span className="font-mono font-bold text-[#0F294A]">{college.code}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-[#C2571A]">{college.aisheCode ?? 'INST-CODE'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0F172A]">{college.institutionType ?? 'Degree College'}</span>
                <span aria-hidden="true">·</span>
                <span>{college.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#15803D]">NAAC {college.naacGrade ?? 'A'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] leading-tight">
                {college.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                {parentUni && (
                  <button
                    type="button"
                    onClick={() => onNavigateDetail({ type: 'university', universityId: parentUni.id })}
                    className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:text-[#C2571A] hover:underline cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>{parentUni.name} ({parentUni.code})</span>
                  </button>
                )}
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>{college.district}</span>
                </span>
                {college.principalName && (
                  <span>
                    Head: <strong className="text-[#0F172A]">{college.principalName}</strong>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] text-xs">
              <StatusText status={college.approvalStatus} />
              <span className="text-[#CBD5E1]">|</span>
              <StatusText status={college.active ? 'Active' : 'Rejected'} />
            </div>
            {canConfigure && college.approvalStatus === 'Pending' && (
              <button
                type="button"
                onClick={() => updateCollege(college.id, { approvalStatus: 'Approved', active: true })}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer whitespace-nowrap"
              >
                Approve Institute
              </button>
            )}
            {canConfigure && (
              <button
                type="button"
                onClick={() => updateCollege(college.id, { active: !college.active })}
                className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
              >
                {college.active ? 'Suspend Intake' : 'Activate Institute'}
              </button>
            )}
          </div>
        </div>

        {/* Executive KPI Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-4 border-t border-[#E2E8F0]">
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B] font-medium">Branches / Programmes</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
              {instituteCourses.length}
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">
              {(college.academicUnits ?? []).length} Academic Units
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B] font-medium">Admission Steps (CAP)</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#C2571A] mt-0.5">
              {steps.length} Steps
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">
              {activeStepCount} Active · {completedStepCount} Done
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B] font-medium">Sanctioned Intake</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
              {totalSanctionedSeats}
            </div>
            <div className="text-[11px] text-[#15803D] font-medium mt-0.5">
              {totalVacantSeats} Vacant Seats ({100 - occupancyPct}%)
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B] font-medium">Open / OBC Cutoff Avg</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F766E] mt-0.5">
              {rollupCategoryCutoffs.open}% / {rollupCategoryCutoffs.obc}%
            </div>
            <div className="text-[11px] text-[#475569] font-mono tabular-nums mt-0.5">
              SC {rollupCategoryCutoffs.sc}% · ST {rollupCategoryCutoffs.st}% · EWS {rollupCategoryCutoffs.ews}%
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-[#64748B] font-medium">Faculty &amp; Applicants</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
              {college.facultyCount ?? 48} <span className="text-xs font-sans font-normal text-[#64748B]">Faculty</span>
            </div>
            <div className="text-[11px] text-[#475569] mt-0.5">
              {instituteApps.length} Active Applications
            </div>
          </div>
        </div>
      </div>

      {/* Section Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E2E8F0] pb-2">
        {(
          [
            ['branches', `Branches, Category Intake & Cutoffs (${instituteCourses.length})`],
            ['steps', `Available Admission Steps & CAP Rounds (${steps.length})`],
            ['profile', 'Institute Profile, Accreditation & Facilities'],
            ['students', `Applicants & Students (${instituteApps.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              activeTab === key
                ? 'bg-[#0F294A] text-white'
                : 'bg-white border border-[#E2E8F0] text-[#334155] hover:bg-[#EEF4FA]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* =====================================================================
          TAB 1: BRANCHES, CATEGORY-WISE INTAKE & CUTOFF CONFIGURATION
      ===================================================================== */}
      {activeTab === 'branches' && (
        <div className="space-y-5">
          {/* Institute-Wide Category Seat & Cutoff Matrix Summary */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">
                  Institute-Wide Category Intake &amp; Cutoff Summary (Auto-Synced from Branches)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Counselling Mode: <strong className="text-[#0F172A]">{college.counsellingMode ?? 'Centralized CAP Rounds'}</strong>
                  {' · '}Minority Quota: <strong className="font-mono text-[#0F172A]">{college.minorityQuotaPercent ?? 0}%</strong>
                  {' · '}Management Quota: <strong className="font-mono text-[#0F172A]">{college.managementQuotaPercent ?? 0}%</strong>
                </p>
              </div>
              {canConfigure && (
                <button
                  type="button"
                  onClick={() => setShowAddBranch((v) => !v)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddBranch ? 'Close New Branch Form' : 'Add Branch / Programme'}</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#475569] font-semibold">
                    <th className="py-2.5 px-4">Reservation Category</th>
                    <th className="py-2.5 px-4 text-right">Sanctioned Intake</th>
                    <th className="py-2.5 px-4 text-right">Share of Total</th>
                    <th className="py-2.5 px-4 text-right">Est. Filled</th>
                    <th className="py-2.5 px-4 text-right">Available / Vacant</th>
                    <th className="py-2.5 px-4 text-right">Avg Cutoff (%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums">
                  {CATEGORY_KEYS.map(({ key, label }) => {
                    const sanctioned = rollupCategorySeats[key];
                    const sharePct = totalSanctionedSeats > 0 ? Math.round((sanctioned / totalSanctionedSeats) * 100) : 0;
                    const estFilled = Math.min(sanctioned, Math.round((sanctioned * occupancyPct) / 100));
                    const vacant = Math.max(0, sanctioned - estFilled);
                    return (
                      <tr key={key} className="hover:bg-[#F8FAFC]">
                        <td className="py-2.5 px-4 font-sans font-semibold text-[#0F172A]">{label}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-[#0F294A]">{sanctioned}</td>
                        <td className="py-2.5 px-4 text-right text-[#475569]">{sharePct}%</td>
                        <td className="py-2.5 px-4 text-right text-[#334155]">{estFilled}</td>
                        <td className="py-2.5 px-4 text-right font-semibold text-[#15803D]">{vacant}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-[#C2571A]">
                          {rollupCategoryCutoffs[key].toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                  <tr className="bg-[#EEF4FA] font-bold text-[#0F294A]">
                    <td className="py-2.5 px-4 font-sans">Total Institute Capacity</td>
                    <td className="py-2.5 px-4 text-right">{totalSanctionedSeats}</td>
                    <td className="py-2.5 px-4 text-right">100%</td>
                    <td className="py-2.5 px-4 text-right">{totalFilledSeats}</td>
                    <td className="py-2.5 px-4 text-right text-[#15803D]">{totalVacantSeats}</td>
                    <td className="py-2.5 px-4 text-right">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Add New Branch / Programme Inline Form */}
          {showAddBranch && canConfigure && (
            <form
              onSubmit={handleCreateBranch}
              className="bg-white border border-[#0F294A]/30 rounded-lg p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Add New Branch / Programme to {college.name}
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Configure branch intake by reservation category and cutoff marks. Totals roll up to institute capacity automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  aria-label="Close form"
                  className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1 text-[#0F172A]">Branch / Programme Name *</label>
                  <input
                    type="text"
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    placeholder="e.g. B.Tech Artificial Intelligence & Data Science"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Branch Code</label>
                  <input
                    type="text"
                    value={newBranchCode}
                    onChange={(e) => setNewBranchCode(e.target.value)}
                    placeholder="e.g. AI-DS"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Level *</label>
                  <select
                    value={newBranchLevel}
                    onChange={(e) => setNewBranchLevel(e.target.value as Course['level'])}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                  >
                    <option value="UG">UG (Undergraduate)</option>
                    <option value="PG">PG (Postgraduate)</option>
                    <option value="Diploma">Diploma / Vocational</option>
                    <option value="Integrated">Integrated (5-Year)</option>
                    <option value="PhD">PhD / Doctoral</option>
                    <option value="Jr. College / HSC">Jr. College / HSC</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Department</label>
                  <input
                    type="text"
                    value={newBranchDept}
                    onChange={(e) => setNewBranchDept(e.target.value)}
                    placeholder="e.g. Computer Engineering"
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Faculty Lead (HOD)</label>
                  <input
                    type="text"
                    value={newBranchFacultyLead}
                    onChange={(e) => setNewBranchFacultyLead(e.target.value)}
                    placeholder="Prof. Dr. ..."
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Faculty Count</label>
                  <input
                    type="number"
                    min="1"
                    value={newBranchFacultyCount}
                    onChange={(e) => setNewBranchFacultyCount(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Duration (Years)</label>
                  <input
                    type="number"
                    min="1"
                    max="6"
                    value={newBranchDuration}
                    onChange={(e) => setNewBranchDuration(e.target.value)}
                    className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
              </div>

              {/* Category Seats & Cutoff Configurator */}
              <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-[#0F294A]">
                    Category-Wise Sanctioned Intake (Total: <span className="font-mono text-[#C2571A]">{sumCategorySeats(newBranchSeats)}</span> seats) &amp; Cutoffs (%)
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <input
                      type="number"
                      min="10"
                      max="600"
                      value={newBranchTotalSeats}
                      onChange={(e) => setNewBranchTotalSeats(e.target.value)}
                      aria-label="Target total seats"
                      className="w-20 min-h-[32px] rounded border border-[#CBD5E1] bg-white px-2 py-1 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setNewBranchSeats(computePolicySeats(Number(newBranchTotalSeats) || 60))}
                      className="min-h-[32px] px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
                    >
                      Auto-Split by State Policy (40/27/15/8/10)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  {CATEGORY_KEYS.map(({ key, label }) => (
                    <div key={key} className="rounded border border-[#E2E8F0] bg-white p-2.5 space-y-1.5">
                      <div className="font-semibold text-[#0F294A] text-[11px]">{label}</div>
                      <div>
                        <label className="block text-[10px] text-[#64748B]">Intake Seats</label>
                        <input
                          type="number"
                          min="0"
                          value={newBranchSeats[key]}
                          onChange={(e) =>
                            setNewBranchSeats((prev) => ({ ...prev, [key]: Math.max(0, Number(e.target.value) || 0) }))
                          }
                          className="w-full min-h-[32px] rounded border border-[#CBD5E1] px-2 py-1 font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[#64748B]">Cutoff (%)</label>
                        <input
                          type="number"
                          min="35"
                          max="100"
                          step="0.5"
                          value={newBranchCutoffs[key]}
                          onChange={(e) =>
                            setNewBranchCutoffs((prev) => ({
                              ...prev,
                              [key]: Math.min(100, Math.max(35, Number(e.target.value) || 35)),
                            }))
                          }
                          className="w-full min-h-[32px] rounded border border-[#CBD5E1] px-2 py-1 font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">App Fee (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={newBranchAppFee}
                    onChange={(e) => setNewBranchAppFee(e.target.value)}
                    className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Admission Fee (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={newBranchAdmFee}
                    onChange={(e) => setNewBranchAdmFee(e.target.value)}
                    className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Exam Fee (INR)</label>
                  <input
                    type="number"
                    min="0"
                    value={newBranchExamFee}
                    onChange={(e) => setNewBranchExamFee(e.target.value)}
                    className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-[#0F172A]">Core Subjects (comma-sep)</label>
                  <input
                    type="text"
                    value={newBranchSubjects}
                    onChange={(e) => setNewBranchSubjects(e.target.value)}
                    className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  Save Branch &amp; Sync Institute Intake
                </button>
              </div>
            </form>
          )}

          {/* Branch-by-Branch Configuration Cards */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0F294A]">
                Configured Branches &amp; Programmes ({instituteCourses.length})
              </h2>
              <span className="text-xs text-[#64748B]">
                Click &quot;Configure Intake &amp; Cutoffs&quot; on any branch to adjust category seats, cutoffs, faculty, or fees
              </span>
            </div>

            {instituteCourses.length === 0 ? (
              <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center space-y-3">
                <p className="text-sm text-[#475569]">No branches or programmes are configured for this institute yet.</p>
                {canConfigure && (
                  <button
                    type="button"
                    onClick={() => setShowAddBranch(true)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add First Branch / Programme</span>
                  </button>
                )}
              </div>
            ) : (
              instituteCourses.map((crs) => {
                const isEditing = editingCourseId === crs.id && editBranchForm !== null;
                const branchVacant = Math.max(0, crs.totalSeats - crs.filledSeats);
                const branchOcc = crs.totalSeats > 0 ? Math.round((crs.filledSeats / crs.totalSeats) * 100) : 0;
                const rule = state.eligibilityRules.find((r) => r.courseId === crs.id);

                return (
                  <div key={crs.id} className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
                    <div className="p-4 sm:p-5 space-y-4">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#475569]">
                            <span className="font-mono font-bold text-[#C2571A]">
                              {crs.branchCode ?? crs.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-[#0F294A]">{crs.code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0F172A]">{crs.level} ({crs.durationYears} yrs)</span>
                            <span aria-hidden="true">·</span>
                            <span>Dept. of {crs.department}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigateDetail({ type: 'course', courseId: crs.id })}
                            className="text-base font-bold text-[#0F294A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                          >
                            {crs.name}
                          </button>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
                            <span>HOD: <strong className="text-[#334155]">{crs.facultyLead ?? 'Department Chair'}</strong> ({crs.facultyCount ?? 10} Faculty)</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              App INR {crs.applicationFee.toLocaleString('en-IN')} / Adm INR {crs.admissionFee.toLocaleString('en-IN')} / Exam INR {crs.examFee.toLocaleString('en-IN')}
                            </span>
                            {rule && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Eligibility: Min {rule.minMarksGeneral}% Gen / {rule.minMarksReserved}% Res ({rule.version})</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="text-right font-mono tabular-nums pr-2 border-r border-[#E2E8F0]">
                            <div className="text-sm font-bold text-[#0F294A]">
                              {crs.filledSeats} / {crs.totalSeats} <span className="text-xs font-normal text-[#64748B]">({branchOcc}%)</span>
                            </div>
                            <div className="text-[11px] font-semibold text-[#15803D]">{branchVacant} Available</div>
                          </div>
                          {canConfigure && (
                            <button
                              type="button"
                              onClick={() => (isEditing ? (setEditingCourseId(null), setEditBranchForm(null)) : openBranchEditor(crs))}
                              className={`min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer whitespace-nowrap ${
                                isEditing
                                  ? 'bg-[#F8FAFC] text-[#475569] border border-[#CBD5E1]'
                                  : 'bg-[#0F294A] text-white hover:bg-[#163A66]'
                              }`}
                            >
                              <Sliders className="w-3.5 h-3.5" />
                              <span>{isEditing ? 'Cancel Edit' : 'Configure Intake & Cutoffs'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onNavigateDetail({ type: 'course', courseId: crs.id })}
                            className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Merit &amp; Applicants</span>
                          </button>
                        </div>
                      </div>

                      {!isEditing ? (
                        <div className="space-y-2.5">
                          <CategorySeatCutoffStrip seats={crs.categorySeats} cutoffs={crs.categoryCutoffs} />
                          <div className="text-xs text-[#475569]">
                            <span className="font-semibold text-[#0F172A]">Subjects:</span> {crs.subjects.join(' · ')}
                          </div>
                        </div>
                      ) : (
                        /* Live Inline Branch & Category Seat/Cutoff Editor */
                        <div className="pt-3 border-t border-[#E2E8F0] space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                            <div className="sm:col-span-2">
                              <label className="block font-semibold mb-1">Programme Name</label>
                              <input
                                type="text"
                                value={editBranchForm.name}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, name: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Branch Code</label>
                              <input
                                type="text"
                                value={editBranchForm.branchCode}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, branchCode: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Level</label>
                              <select
                                value={editBranchForm.level}
                                onChange={(e) =>
                                  setEditBranchForm({ ...editBranchForm, level: e.target.value as Course['level'] })
                                }
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                              >
                                <option value="UG">UG</option>
                                <option value="PG">PG</option>
                                <option value="Diploma">Diploma</option>
                                <option value="Integrated">Integrated</option>
                                <option value="PhD">PhD</option>
                                <option value="Jr. College / HSC">Jr. College / HSC</option>
                              </select>
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Department</label>
                              <input
                                type="text"
                                value={editBranchForm.department}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, department: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Faculty Lead (HOD)</label>
                              <input
                                type="text"
                                value={editBranchForm.facultyLead}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, facultyLead: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Faculty Count</label>
                              <input
                                type="number"
                                min="1"
                                value={editBranchForm.facultyCount}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, facultyCount: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold mb-1">Admission Fee (INR)</label>
                              <input
                                type="number"
                                min="0"
                                value={editBranchForm.admissionFee}
                                onChange={(e) => setEditBranchForm({ ...editBranchForm, admissionFee: e.target.value })}
                                className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                              />
                            </div>
                          </div>

                          <div className="rounded-md border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#0F294A]">
                                Edit Category-Wise Sanctioned Intake &amp; Cutoff Marks (%) — New Total:{' '}
                                <span className="font-mono text-[#C2571A]">{sumCategorySeats(editBranchForm.seats)}</span> seats (Filled: {crs.filledSeats})
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditBranchForm({
                                    ...editBranchForm,
                                    seats: computePolicySeats(Math.max(crs.filledSeats, sumCategorySeats(editBranchForm.seats))),
                                  })
                                }
                                className="px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                              >
                                Re-Balance by Policy Split
                              </button>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                              {CATEGORY_KEYS.map(({ key, label }) => (
                                <div key={key} className="rounded border border-[#E2E8F0] bg-white p-2.5 space-y-1.5">
                                  <div className="font-semibold text-[#0F294A] text-[11px]">{label}</div>
                                  <div>
                                    <label className="block text-[10px] text-[#64748B]">Sanctioned Seats</label>
                                    <input
                                      type="number"
                                      min="0"
                                      value={editBranchForm.seats[key]}
                                      onChange={(e) =>
                                        setEditBranchForm({
                                          ...editBranchForm,
                                          seats: {
                                            ...editBranchForm.seats,
                                            [key]: Math.max(0, Number(e.target.value) || 0),
                                          },
                                        })
                                      }
                                      className="w-full min-h-[32px] rounded border border-[#CBD5E1] px-2 py-1 font-mono tabular-nums"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] text-[#64748B]">Cutoff Marks (%)</label>
                                    <input
                                      type="number"
                                      min="35"
                                      max="100"
                                      step="0.5"
                                      value={editBranchForm.cutoffs[key]}
                                      onChange={(e) =>
                                        setEditBranchForm({
                                          ...editBranchForm,
                                          cutoffs: {
                                            ...editBranchForm.cutoffs,
                                            [key]: Math.min(100, Math.max(35, Number(e.target.value) || 35)),
                                          },
                                        })
                                      }
                                      className="w-full min-h-[32px] rounded border border-[#CBD5E1] px-2 py-1 font-mono tabular-nums"
                                    />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="text-xs">
                            <label className="block font-semibold mb-1">Core &amp; Elective Subjects (comma-separated)</label>
                            <input
                              type="text"
                              value={editBranchForm.subjects}
                              onChange={(e) => setEditBranchForm({ ...editBranchForm, subjects: e.target.value })}
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                            />
                          </div>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCourseId(null);
                                setEditBranchForm(null);
                              }}
                              className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-[#475569] border border-[#CBD5E1] bg-white rounded-md cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveBranchEdit(crs)}
                              className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded-md hover:bg-[#166534] cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save Branch Configuration</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: AVAILABLE ADMISSION STEPS, CAP ROUNDS & QUOTA POLICY
      ===================================================================== */}
      {activeTab === 'steps' && (
        <div className="space-y-5">
          {/* Admission Policy & Quota Configurator */}
          <form
            onSubmit={handleSavePolicyConfig}
            className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">
                  Counselling Mode, Quotas &amp; Scholarship Governance
                </h2>
                <p className="text-xs text-[#64748B]">
                  Configure institutional seat counselling track, quota allocations, campus hostel capacity, and eligible scholarship schemes.
                </p>
              </div>
              {canConfigure && (
                <button
                  type="submit"
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Admission Policy</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="lg:col-span-2">
                <label className="block font-semibold mb-1 text-[#0F172A]">Counselling &amp; Allotment Mode</label>
                <select
                  value={counsellingMode}
                  disabled={!canConfigure}
                  onChange={(e) => setCounsellingMode(e.target.value as NonNullable<College['counsellingMode']>)}
                  className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 disabled:bg-[#F8FAFC]"
                >
                  <option value="Centralized CAP Rounds">Centralized CAP Rounds</option>
                  <option value="Direct Merit Counselling">Direct Merit Counselling</option>
                  <option value="Entrance + Interview">Entrance + Interview</option>
                  <option value="Skill Apprenticeship Intake">Skill Apprenticeship Intake</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[#0F172A]">Minority Quota (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  disabled={!canConfigure}
                  value={minorityQuota}
                  onChange={(e) => setMinorityQuota(e.target.value)}
                  className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono disabled:bg-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[#0F172A]">Management Quota (%)</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  disabled={!canConfigure}
                  value={managementQuota}
                  onChange={(e) => setManagementQuota(e.target.value)}
                  className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono disabled:bg-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[#0F172A]">Hostel Bed Capacity</label>
                <input
                  type="number"
                  min="0"
                  disabled={!canConfigure}
                  value={hostelCapacity}
                  onChange={(e) => setHostelCapacity(e.target.value)}
                  className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono disabled:bg-[#F8FAFC]"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-5">
                <label className="block font-semibold mb-1 text-[#0F172A]">
                  Mapped Government Scholarship Scheme Codes (comma-separated, e.g. MahaDBT / NSP)
                </label>
                <input
                  type="text"
                  disabled={!canConfigure}
                  value={scholarshipCodesText}
                  onChange={(e) => setScholarshipCodesText(e.target.value)}
                  className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase disabled:bg-[#F8FAFC]"
                />
              </div>
            </div>
          </form>

          {/* Admission Steps / CAP Rounds Pipeline */}
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#0F294A]">
                  Available Admission Steps &amp; CAP Counselling Rounds ({steps.length} Configured)
                </h2>
                <p className="text-xs text-[#64748B]">
                  Activate, pause, reschedule, reorder, or add admission stages for this institute.
                </p>
              </div>
              {canConfigure && (
                <button
                  type="button"
                  onClick={() => setShowAddStep((v) => !v)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showAddStep ? 'Close Step Form' : 'Add Admission Step / Round'}</span>
                </button>
              )}
            </div>

            {showAddStep && canConfigure && (
              <form onSubmit={handleAddStep} className="p-5 bg-[#F8FAFC] border-b border-[#E2E8F0] space-y-3 text-xs">
                <div className="font-bold text-[#0F294A]">Add New Admission Step / Counselling Round</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">Step Title *</label>
                    <input
                      type="text"
                      value={newStepTitle}
                      onChange={(e) => setNewStepTitle(e.target.value)}
                      placeholder="e.g. CAP Round III / Institutional Spot Round"
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Start Date</label>
                    <input
                      type="date"
                      value={newStepStart}
                      onChange={(e) => setNewStepStart(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">End Date</label>
                    <input
                      type="date"
                      value={newStepEnd}
                      onChange={(e) => setNewStepEnd(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-semibold mb-1">Description</label>
                    <input
                      type="text"
                      value={newStepDesc}
                      onChange={(e) => setNewStepDesc(e.target.value)}
                      placeholder="Allotment against remaining vacant category seats..."
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Responsible Desk</label>
                    <input
                      type="text"
                      value={newStepRole}
                      onChange={(e) => setNewStepRole(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Seat Lock / Compliance Rule</label>
                    <input
                      type="text"
                      value={newStepRule}
                      onChange={(e) => setNewStepRule(e.target.value)}
                      className="w-full min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 font-medium text-[#0F172A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newStepMandatory}
                      onChange={(e) => setNewStepMandatory(e.target.checked)}
                      className="rounded border-[#CBD5E1]"
                    />
                    <span>Mandatory step for admission completion</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddStep(false)}
                      className="min-h-[34px] px-3 py-1 border border-[#CBD5E1] bg-white rounded font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="min-h-[34px] px-3.5 py-1 bg-[#0F294A] text-white rounded font-semibold cursor-pointer"
                    >
                      Add Step to Pipeline
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="divide-y divide-[#E2E8F0]">
              {steps.map((step, idx) => {
                const isEditingStep = editingStepId === step.id && editStepDraft !== null;
                return (
                  <div key={step.id} className="p-4 sm:p-5 hover:bg-[#FAFBFD]">
                    {!isEditingStep ? (
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <div className="w-9 h-9 rounded-md bg-[#0F294A] text-white font-mono font-bold text-sm flex items-center justify-center shrink-0">
                            {String(step.stepNumber).padStart(2, '0')}
                          </div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-[#0F172A]">{step.title}</h3>
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-semibold ${stepStatusTone(step.status)}`}
                              >
                                {step.status}
                              </span>
                              <span className="text-[11px] text-[#64748B]">
                                {step.mandatory ? 'Mandatory Stage' : 'Optional / Upgrade Stage'}
                              </span>
                            </div>
                            <p className="text-xs text-[#475569] leading-relaxed">{step.description}</p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B] pt-0.5">
                              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#0F294A] font-semibold">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>{step.startDate} to {step.endDate}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Desk: <strong className="text-[#334155]">{step.responsibleRole}</strong></span>
                              {step.seatLockRule && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Rule: <strong className="text-[#0F294A]">{step.seatLockRule}</strong></span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        {canConfigure && (
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <select
                              aria-label={`Change status for step ${step.stepNumber}`}
                              value={step.status}
                              onChange={(e) =>
                                handleStepStatusChange(step.id, e.target.value as AdmissionStepConfig['status'])
                              }
                              className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-semibold text-[#0F294A]"
                            >
                              <option value="Completed">Completed</option>
                              <option value="Active">Active</option>
                              <option value="Scheduled">Scheduled</option>
                              <option value="Paused">Paused</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStepId(step.id);
                                setEditStepDraft({ ...step });
                              }}
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveStep(idx, -1)}
                              aria-label="Move step up"
                              className="min-h-[34px] px-2 py-1 text-[#475569] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === steps.length - 1}
                              onClick={() => handleMoveStep(idx, 1)}
                              aria-label="Move step down"
                              className="min-h-[34px] px-2 py-1 text-[#475569] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] disabled:opacity-35 cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteStep(step.id)}
                              aria-label="Delete step"
                              className="min-h-[34px] px-2 py-1 text-[#B91C1C] border border-[#FECACA] bg-white rounded hover:bg-[#FEF2F2] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block font-semibold mb-1">Step Title</label>
                            <input
                              type="text"
                              value={editStepDraft.title}
                              onChange={(e) => setEditStepDraft({ ...editStepDraft, title: e.target.value })}
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Start Date</label>
                            <input
                              type="date"
                              value={editStepDraft.startDate}
                              onChange={(e) => setEditStepDraft({ ...editStepDraft, startDate: e.target.value })}
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">End Date</label>
                            <input
                              type="date"
                              value={editStepDraft.endDate}
                              onChange={(e) => setEditStepDraft({ ...editStepDraft, endDate: e.target.value })}
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-semibold mb-1">Description</label>
                            <input
                              type="text"
                              value={editStepDraft.description}
                              onChange={(e) => setEditStepDraft({ ...editStepDraft, description: e.target.value })}
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Responsible Desk</label>
                            <input
                              type="text"
                              value={editStepDraft.responsibleRole}
                              onChange={(e) =>
                                setEditStepDraft({ ...editStepDraft, responsibleRole: e.target.value })
                              }
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold mb-1">Seat Lock Rule</label>
                            <input
                              type="text"
                              value={editStepDraft.seatLockRule ?? ''}
                              onChange={(e) =>
                                setEditStepDraft({ ...editStepDraft, seatLockRule: e.target.value })
                              }
                              className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editStepDraft.mandatory}
                              onChange={(e) =>
                                setEditStepDraft({ ...editStepDraft, mandatory: e.target.checked })
                              }
                            />
                            <span>Mandatory Stage</span>
                          </label>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStepId(null);
                                setEditStepDraft(null);
                              }}
                              className="min-h-[34px] px-3 py-1 border border-[#CBD5E1] bg-white rounded font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveStepEdit}
                              className="min-h-[34px] inline-flex items-center gap-1 px-3.5 py-1 bg-[#15803D] text-white rounded font-semibold cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>Save Step</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: INSTITUTE PROFILE, ACCREDITATION & FACILITIES CONFIGURATION
      ===================================================================== */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Institute Master Identity, Accreditation &amp; Campus Metadata
              </h2>
              <p className="text-xs text-[#64748B]">
                All updates take effect immediately across the Public Portal, Student Application Form, and Audit Trail.
              </p>
            </div>
            {canConfigure && (
              <button
                type="submit"
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Institute Master Record</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1 text-[#0F172A]">Official Institute Name *</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
                required
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Institute Short Code</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.code}
                onChange={(e) => setProfileForm({ ...profileForm, code: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono uppercase disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">AISHE / UDISE / NSDC Code</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.aisheCode}
                onChange={(e) => setProfileForm({ ...profileForm, aisheCode: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono uppercase disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Parent University</label>
              <select
                disabled={!canConfigure}
                value={profileForm.universityId}
                onChange={(e) => setProfileForm({ ...profileForm, universityId: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 disabled:bg-[#F8FAFC]"
              >
                {state.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Institution Type</label>
              <select
                disabled={!canConfigure}
                value={profileForm.institutionType}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    institutionType: e.target.value as NonNullable<College['institutionType']>,
                  })
                }
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 disabled:bg-[#F8FAFC]"
              >
                <option value="Degree College">Degree College</option>
                <option value="Engineering & Polytechnic">Engineering &amp; Polytechnic</option>
                <option value="Junior College / School">Junior College / School</option>
                <option value="Skill & Vocational Institute">Skill &amp; Vocational Institute</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Affiliation Category</label>
              <select
                disabled={!canConfigure}
                value={profileForm.category}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, category: e.target.value as College['category'] })
                }
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 disabled:bg-[#F8FAFC]"
              >
                <option value="Constituent">Constituent</option>
                <option value="Affiliated">Affiliated</option>
                <option value="Autonomous">Autonomous</option>
                <option value="Government Aided">Government Aided</option>
                <option value="Private / Minority">Private / Minority</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">NAAC / Accreditation Grade</label>
              <select
                disabled={!canConfigure}
                value={profileForm.naacGrade}
                onChange={(e) => setProfileForm({ ...profileForm, naacGrade: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono disabled:bg-[#F8FAFC]"
              >
                <option value="A++">A++</option>
                <option value="A+">A+</option>
                <option value="A">A</option>
                <option value="B++">B++</option>
                <option value="B+">B+</option>
                <option value="Accredited">State Accredited</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Principal / Director Name</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.principalName}
                onChange={(e) => setProfileForm({ ...profileForm, principalName: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Total Faculty Strength</label>
              <input
                type="number"
                min="1"
                disabled={!canConfigure}
                value={profileForm.facultyCount}
                onChange={(e) => setProfileForm({ ...profileForm, facultyCount: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">District</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.district}
                onChange={(e) => setProfileForm({ ...profileForm, district: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1 text-[#0F172A]">Campus Address</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.address}
                onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Official Email</label>
              <input
                type="email"
                disabled={!canConfigure}
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Contact Phone</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono disabled:bg-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#0F172A]">Official Website</label>
              <input
                type="url"
                disabled={!canConfigure}
                value={profileForm.website}
                onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 font-mono disabled:bg-[#F8FAFC]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold mb-1 text-[#0F172A]">Academic Units / Faculties (comma-separated)</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.academicUnits}
                onChange={(e) => setProfileForm({ ...profileForm, academicUnits: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block font-semibold mb-1 text-[#0F172A]">Campus Facilities &amp; Labs (comma-separated)</label>
              <input
                type="text"
                disabled={!canConfigure}
                value={profileForm.facilities}
                onChange={(e) => setProfileForm({ ...profileForm, facilities: e.target.value })}
                className="w-full min-h-[38px] rounded border border-[#CBD5E1] px-3 py-1.5 disabled:bg-[#F8FAFC]"
              />
            </div>
          </div>
        </form>
      )}

      {/* =====================================================================
          TAB 4: APPLICANTS & ENROLLED STUDENTS FOR THIS INSTITUTE
      ===================================================================== */}
      {activeTab === 'students' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">
                Institute Applicants &amp; Allotted Students ({filteredApps.length})
              </h2>
              <p className="text-xs text-[#64748B]">
                Inspect student dossiers, 12-digit APAAR IDs, verified documents, and branch allotment status.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search student, APAAR, App ID..."
                  className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs rounded border border-[#CBD5E1] bg-white"
                />
              </div>
              <select
                value={studentBranchFilter}
                onChange={(e) => setStudentBranchFilter(e.target.value)}
                aria-label="Filter by branch"
                className="min-h-[36px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs"
              >
                <option value="ALL">All Branches</option>
                {instituteCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th className="py-2.5 px-4">Student &amp; APAAR ID</th>
                  <th className="py-2.5 px-4">Branch / Programme</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Marks %</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredApps.slice(0, 25).map((app) => {
                  const stu = state.students.find((s) => s.id === app.studentId);
                  const crs = state.courses.find(
                    (c) => c.id === (app.allottedCourseId ?? app.preferences.find((p) => p.collegeId === collegeId)?.courseId)
                  );
                  return (
                    <tr key={app.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })
                          }
                          className="font-semibold text-[#0F294A] hover:underline cursor-pointer text-left"
                        >
                          {app.studentName}
                        </button>
                        <div className="font-mono text-[11px] text-[#64748B]">
                          {app.id} · APAAR: {stu?.apaarId ?? 'Pending'}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#0F172A]">{crs?.name ?? 'Preference Choice'}</div>
                        <div className="font-mono text-[11px] text-[#64748B]">{crs?.branchCode ?? crs?.code}</div>
                      </td>
                      <td className="py-2.5 px-4">{app.category}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-[#0F294A]">
                        {app.percentageMarks.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusText status={app.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateDetail({ type: 'student', studentId: app.studentId, focusAppId: app.id })
                          }
                          className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                        >
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'application', applicationId: app.id })}
                          className="px-2.5 py-1 text-[11px] font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded hover:bg-[#EEF4FA] cursor-pointer"
                        >
                          App
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {filteredApps.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-[#64748B]">
                      No student applications match the current filter for this institute.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * 2. UNIVERSITY DETAIL & GOVERNANCE CONFIGURATION PAGE
 * ============================================================================ */
export const UniversityDetailPage: React.FC<{
  universityId: string;
  onNavigateDetail: (next: DetailRoute) => void;
}> = ({ universityId, onNavigateDetail }) => {
  const { state, currentUser, updateUniversity, updateCollege, notify } = usePortal();
  const uni = state.universities.find((u) => u.id === universityId);

  const canConfigure =
    currentUser?.role === 'super_admin' ||
    currentUser?.role === 'department_admin' ||
    currentUser?.role === 'university_admin';

  const [activeTab, setActiveTab] = useState<'institutes' | 'schedule' | 'rules'>('institutes');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('grid');
  const [editingProfile, setEditingProfile] = useState(false);

  const [uniForm, setUniForm] = useState({
    name: uni?.name ?? '',
    code: uni?.code ?? '',
    aisheCode: uni?.aisheCode ?? '',
    naacGrade: uni?.naacGrade ?? 'A+',
    universityType: (uni?.universityType ?? 'State Public University') as NonNullable<University['universityType']>,
    viceChancellor: uni?.viceChancellor ?? '',
    city: uni?.city ?? '',
    address: uni?.address ?? '',
    email: uni?.email ?? '',
    phone: uni?.phone ?? '',
    website: uni?.website ?? '',
    facultyCount: String(uni?.facultyCount ?? 250),
    departmentsCount: String(uni?.departmentsCount ?? 18),
  });

  const uniColleges = useMemo(
    () => state.colleges.filter((c) => c.universityId === universityId),
    [state.colleges, universityId]
  );
  const uniCourses = useMemo(
    () => state.courses.filter((c) => c.universityId === universityId),
    [state.courses, universityId]
  );
  const uniRules = useMemo(
    () =>
      state.eligibilityRules.filter((r) => {
        const crs = state.courses.find((c) => c.id === r.courseId);
        return (r.universityId ?? crs?.universityId) === universityId;
      }),
    [state.eligibilityRules, state.courses, universityId]
  );

  if (!uni) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-8 text-center text-sm text-[#64748B]">
        University <span className="font-mono font-semibold text-[#0F294A]">{universityId}</span> was not found.
      </div>
    );
  }

  const totalSeats = uniCourses.reduce((s, c) => s + c.totalSeats, 0);
  const filledSeats = uniCourses.reduce((s, c) => s + c.filledSeats, 0);
  const vacantSeats = Math.max(0, totalSeats - filledSeats);
  const uniSteps = uni.admissionSteps ?? [];

  const handleSaveUniversityProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUniversity(uni.id, {
      name: uniForm.name.trim() || uni.name,
      code: uniForm.code.trim().toUpperCase() || uni.code,
      aisheCode: uniForm.aisheCode.trim().toUpperCase(),
      naacGrade: uniForm.naacGrade,
      universityType: uniForm.universityType,
      viceChancellor: uniForm.viceChancellor.trim(),
      city: uniForm.city.trim(),
      address: uniForm.address.trim(),
      email: uniForm.email.trim(),
      phone: uniForm.phone.trim(),
      website: uniForm.website.trim(),
      facultyCount: Math.max(10, Number(uniForm.facultyCount) || 200),
      departmentsCount: Math.max(1, Number(uniForm.departmentsCount) || 12),
    });
    setEditingProfile(false);
  };

  const handleSyncScheduleToColleges = () => {
    if (uniSteps.length === 0) return;
    uniColleges.forEach((col) => {
      const clonedSteps = uniSteps.map((s) => ({
        ...s,
        id: `${col.id}-STEP-${s.stepNumber}`,
      }));
      updateCollege(col.id, { admissionSteps: clonedSteps });
    });
    notify(`Synchronized ${uniSteps.length} admission steps across ${uniColleges.length} affiliated institutes.`, 'success');
  };

  const handleUniStepStatus = (stepId: string, status: AdmissionStepConfig['status']) => {
    const next = uniSteps.map((s) => (s.id === stepId ? { ...s, status } : s));
    updateUniversity(uni.id, { admissionSteps: next });
  };

  return (
    <div className="space-y-5">
      {/* University Hero Banner */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <InstitutionLogo code={uni.code} color={uni.brandColor} kind="university" size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#475569]">
                <span className="font-mono font-bold text-[#0F294A]">{uni.id} · {uni.code}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-[#C2571A]">{uni.aisheCode ?? 'AISHE'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#15803D]">NAAC {uni.naacGrade ?? 'A'}</span>
                <span aria-hidden="true">·</span>
                <span>{uni.universityType ?? 'State Public University'}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F294A] leading-tight">{uni.name}</h1>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569]">
                <span>Vice-Chancellor: <strong className="text-[#0F172A]">{uni.viceChancellor}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Est. {uni.established}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{uni.city}</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[#64748B]">
                {uni.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" />
                    <span>{uni.email}</span>
                  </span>
                )}
                {uni.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    <span>{uni.phone}</span>
                  </span>
                )}
                {uni.website && (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" />
                    <span>{uni.website}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <StatusText status={uni.active ? 'Active' : 'Rejected'} />
            {canConfigure && (
              <>
                <button
                  type="button"
                  onClick={() => setEditingProfile((v) => !v)}
                  className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F294A] border border-[#CBD5E1] bg-white rounded-md hover:bg-[#EEF4FA] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>{editingProfile ? 'Close Editor' : 'Edit University Profile'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateUniversity(uni.id, { active: !uni.active })}
                  className="min-h-[38px] px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F294A] rounded-md hover:bg-[#163A66] cursor-pointer"
                >
                  {uni.active ? 'Set Inactive' : 'Activate'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline Edit University Form */}
        {editingProfile && canConfigure && (
          <form onSubmit={handleSaveUniversityProfile} className="pt-4 border-t border-[#E2E8F0] space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">University Official Name</label>
                <input
                  type="text"
                  value={uniForm.name}
                  onChange={(e) => setUniForm({ ...uniForm, name: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">AISHE Code</label>
                <input
                  type="text"
                  value={uniForm.aisheCode}
                  onChange={(e) => setUniForm({ ...uniForm, aisheCode: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono uppercase"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">NAAC Grade</label>
                <input
                  type="text"
                  value={uniForm.naacGrade}
                  onChange={(e) => setUniForm({ ...uniForm, naacGrade: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Vice-Chancellor</label>
                <input
                  type="text"
                  value={uniForm.viceChancellor}
                  onChange={(e) => setUniForm({ ...uniForm, viceChancellor: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Faculty Count</label>
                <input
                  type="number"
                  value={uniForm.facultyCount}
                  onChange={(e) => setUniForm({ ...uniForm, facultyCount: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Departments</label>
                <input
                  type="number"
                  value={uniForm.departmentsCount}
                  onChange={(e) => setUniForm({ ...uniForm, departmentsCount: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Official Email</label>
                <input
                  type="email"
                  value={uniForm.email}
                  onChange={(e) => setUniForm({ ...uniForm, email: e.target.value })}
                  className="w-full min-h-[36px] rounded border border-[#CBD5E1] px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="min-h-[36px] px-3.5 py-1.5 border border-[#CBD5E1] bg-white rounded font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[36px] inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#15803D] text-white rounded font-semibold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save University Record</span>
              </button>
            </div>
          </form>
        )}

        {/* University KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[#E2E8F0]">
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B]">Affiliated / Constituent Institutes</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">{uniColleges.length}</div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B]">Total Branches / Programmes</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">{uniCourses.length}</div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B]">Sanctioned / Vacant Intake</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F294A] mt-0.5">
              {totalSeats} <span className="text-xs text-[#15803D]">({vacantSeats} Open)</span>
            </div>
          </div>
          <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="text-[11px] text-[#64748B]">University Faculty &amp; Depts</div>
            <div className="text-xl font-bold font-mono tabular-nums text-[#0F766E] mt-0.5">
              {uni.facultyCount ?? 250} · {uni.departmentsCount ?? 18} Depts
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['institutes', `Mapped Institutes (${uniColleges.length})`],
              ['schedule', `University CAP Schedule (${uniSteps.length} Steps)`],
              ['rules', `Eligibility Ordinances (${uniRules.length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                activeTab === key
                  ? 'bg-[#0F294A] text-white'
                  : 'bg-white border border-[#E2E8F0] text-[#334155] hover:bg-[#EEF4FA]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'institutes' && (
          <div className="inline-flex rounded-md border border-[#CBD5E1] bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-2.5 py-1 text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'list' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-2.5 py-1 text-xs font-semibold rounded inline-flex items-center gap-1 cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#0F294A] text-white' : 'text-[#475569]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
          </div>
        )}
      </div>

      {activeTab === 'institutes' && (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {uniColleges.map((c) => {
              const colCourses = state.courses.filter((crs) => crs.collegeId === c.id);
              const colSeats = colCourses.reduce((s, crs) => s + crs.totalSeats, 0) || sumCategorySeats(c.categorySeats);
              const colSteps = c.admissionSteps ?? [];
              const logoKind =
                c.institutionType === 'Junior College / School'
                  ? 'school'
                  : c.institutionType === 'Skill & Vocational Institute'
                    ? 'skill'
                    : 'college';
              return (
                <div key={c.id} className="bg-white border border-[#E2E8F0] rounded-lg p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <InstitutionLogo code={c.code} color={c.brandColor} kind={logoKind} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-mono text-[#64748B]">
                          <strong className="text-[#0F294A]">{c.code}</strong> · {c.aisheCode} · {c.institutionType}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'college', collegeId: c.id })}
                          className="text-sm font-bold text-[#0F294A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                        >
                          {c.name}
                        </button>
                        <div className="text-[11px] text-[#475569]">
                          {colCourses.length} Branches · {colSteps.length} CAP Steps · {colSeats} Seats · NAAC {c.naacGrade ?? 'A'}
                        </div>
                      </div>
                    </div>
                    <CategorySeatCutoffStrip seats={c.categorySeats} cutoffs={c.categoryCutoffs} compact />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0]">
                    <StatusText status={c.active ? 'Active' : 'Rejected'} />
                    <button
                      type="button"
                      onClick={() => onNavigateDetail({ type: 'college', collegeId: c.id })}
                      className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>Configure Institute</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                  <th className="py-3 px-4">Institute &amp; Code</th>
                  <th className="py-3 px-4">Branches &amp; CAP Steps</th>
                  <th className="py-3 px-4">Category Seats &amp; Cutoffs</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {uniColleges.map((c) => {
                  const colCourses = state.courses.filter((crs) => crs.collegeId === c.id);
                  const colSteps = c.admissionSteps ?? [];
                  return (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-3 px-4">
                        <div className="font-mono font-semibold text-[#0F294A]">{c.code} · {c.aisheCode}</div>
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'college', collegeId: c.id })}
                          className="font-semibold text-[#0F172A] hover:text-[#C2571A] hover:underline cursor-pointer text-left"
                        >
                          {c.name}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div>{colCourses.length} Branches · {colSteps.length} Steps</div>
                        <div className="text-[11px] font-sans text-[#64748B]">{c.counsellingMode ?? 'Centralized CAP Rounds'}</div>
                      </td>
                      <td className="py-3 px-4 min-w-[240px]">
                        <CategorySeatCutoffStrip seats={c.categorySeats} cutoffs={c.categoryCutoffs} compact />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'college', collegeId: c.id })}
                          className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#0F294A] rounded hover:bg-[#163A66] cursor-pointer"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>Configure</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === 'schedule' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F8FAFC] border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F294A]">University-Wide CAP &amp; Admission Calendar</h2>
              <p className="text-xs text-[#64748B]">Manage standard timeline across all affiliated campuses.</p>
            </div>
            {canConfigure && (
              <button
                type="button"
                onClick={handleSyncScheduleToColleges}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#C2571A] rounded-md hover:bg-[#9E4312] cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sync Schedule to All {uniColleges.length} Institutes</span>
              </button>
            )}
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {uniSteps.map((step) => (
              <div key={step.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 rounded bg-[#0F294A] text-white font-mono font-bold flex items-center justify-center shrink-0">
                    {String(step.stepNumber).padStart(2, '0')}
                  </span>
                  <div>
                    <div className="font-bold text-[#0F172A]">{step.title}</div>
                    <div className="text-[#475569] mt-0.5">{step.description}</div>
                    <div className="font-mono text-[11px] text-[#0F294A] mt-0.5">
                      {step.startDate} to {step.endDate} · {step.responsibleRole}
                    </div>
                  </div>
                </div>
                {canConfigure ? (
                  <select
                    value={step.status}
                    onChange={(e) => handleUniStepStatus(step.id, e.target.value as AdmissionStepConfig['status'])}
                    className="min-h-[34px] rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0F294A]"
                  >
                    <option value="Completed">Completed</option>
                    <option value="Active">Active</option>
                    <option value="Scheduled">Scheduled</option>
                    <option value="Paused">Paused</option>
                  </select>
                ) : (
                  <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${stepStatusTone(step.status)}`}>
                    {step.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] font-semibold text-[#475569]">
                <th className="py-3 px-4">Version &amp; Effective</th>
                <th className="py-3 px-4">Programme</th>
                <th className="py-3 px-4 text-right">Min % (Gen / Res)</th>
                <th className="py-3 px-4">Streams &amp; Merit Formula</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {uniRules.map((r) => {
                const crs = state.courses.find((c) => c.id === r.courseId);
                return (
                  <tr key={r.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-mono font-semibold text-[#0F294A]">
                      {r.version}
                      <div className="text-[11px] text-[#64748B] font-normal">Eff. {r.effectiveDate}</div>
                    </td>
                    <td className="py-3 px-4">
                      {crs ? (
                        <button
                          type="button"
                          onClick={() => onNavigateDetail({ type: 'course', courseId: crs.id })}
                          className="font-semibold text-[#0F294A] hover:underline cursor-pointer text-left"
                        >
                          {crs.name}
                        </button>
                      ) : (
                        r.courseId
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-bold">
                      {r.minMarksGeneral}% / {r.minMarksReserved}%
                    </td>
                    <td className="py-3 px-4 text-[#475569]">
                      <div className="text-[#0F172A] font-medium">{r.requiredStreams.join(', ')}</div>
                      <div className="text-[11px]">{r.meritFormula}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
