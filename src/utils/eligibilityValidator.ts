import { Course, EligibilityRule, StudentProfile } from '../types/portal';

export interface EligibilityCheckItem {
  label: string;
  passed: boolean;
  detail: string;
}

export interface EligibilityEvaluationResult {
  eligible: boolean;
  hasRule: boolean;
  rule?: EligibilityRule;
  minRequiredMarks: number;
  checks: EligibilityCheckItem[];
  summary: string;
}

export interface StudentAcademicInput {
  percentageMarks: number;
  category: StudentProfile['category'] | string;
  stream: string;
  qualifyingExam?: string;
  subjectsStudied?: string[];
  dob?: string;
  passingYear?: number;
}

/**
 * Resolves the most specific active eligibility rule for a given course,
 * preferring rules scoped to both the course's university and active session.
 */
export function resolveEligibilityRule(
  rules: EligibilityRule[],
  courseId: string,
  universityId?: string,
  sessionId?: string
): EligibilityRule | undefined {
  const courseRules = rules.filter((r) => r.courseId === courseId);
  if (courseRules.length === 0) return undefined;

  if (universityId && sessionId) {
    const exact = courseRules.find(
      (r) => r.universityId === universityId && r.sessionId === sessionId
    );
    if (exact) return exact;
  }
  if (sessionId) {
    const bySession = courseRules.find((r) => r.sessionId === sessionId);
    if (bySession) return bySession;
  }
  if (universityId) {
    const byUni = courseRules.find((r) => r.universityId === universityId);
    if (byUni) return byUni;
  }
  return courseRules[0];
}

/**
 * Validates student-entered academic information against configured course
 * and session/university-specific eligibility criteria (SRS Section 4.3).
 */
export function evaluateStudentEligibility(
  input: StudentAcademicInput,
  rule?: EligibilityRule,
  course?: Course
): EligibilityEvaluationResult {
  if (!rule) {
    return {
      eligible: true,
      hasRule: false,
      minRequiredMarks: 45,
      checks: [
        {
          label: 'Standard Institutional Rule',
          passed: input.percentageMarks >= 45,
          detail: `No custom rule configured; default 45% threshold applied (${input.percentageMarks.toFixed(1)}%).`,
        },
      ],
      summary: 'No custom rule version configured; subject to university scrutiny.',
    };
  }

  const isGeneral = input.category === 'General' || input.category === 'EWS';
  const minRequiredMarks = isGeneral ? rule.minMarksGeneral : rule.minMarksReserved;
  const checks: EligibilityCheckItem[] = [];

  // 1. Minimum Marks Check
  const marksPassed = input.percentageMarks >= minRequiredMarks;
  checks.push({
    label: `Minimum Marks (${input.category})`,
    passed: marksPassed,
    detail: marksPassed
      ? `${input.percentageMarks.toFixed(1)}% meets required ${minRequiredMarks}% minimum.`
      : `${input.percentageMarks.toFixed(1)}% is below required ${minRequiredMarks}% (${isGeneral ? 'General/EWS' : 'Reserved'} cutoff).`,
  });

  // 2. Stream Eligibility Check
  const normalizedStream = input.stream.trim().toLowerCase();
  const allowsAny = rule.requiredStreams.some((s) =>
    ['any', 'any stream', 'any graduate', 'all'].includes(s.trim().toLowerCase())
  );
  const streamPassed =
    allowsAny ||
    rule.requiredStreams.some((allowed) => {
      const normAllowed = allowed.trim().toLowerCase();
      return (
        normAllowed === normalizedStream ||
        normalizedStream.includes(normAllowed) ||
        normAllowed.includes(normalizedStream)
      );
    });
  checks.push({
    label: 'Approved Qualifying Stream',
    passed: streamPassed,
    detail: streamPassed
      ? `"${input.stream}" is permitted under ${rule.requiredStreams.join(', ')}.`
      : `"${input.stream}" does not match allowed streams: ${rule.requiredStreams.join(', ')}.`,
  });

  // 3. Qualifying Examination Check (UG vs PG / Diploma)
  if (rule.qualifyingExam && input.qualifyingExam) {
    const reqExam = rule.qualifyingExam.toLowerCase();
    const stuExam = input.qualifyingExam.toLowerCase();
    const isPgRule =
      course?.level === 'PG' ||
      course?.level === 'PhD' ||
      reqExam.includes('graduation') ||
      reqExam.includes('bachelor') ||
      reqExam.includes('b.sc') ||
      reqExam.includes('b.a') ||
      reqExam.includes('b.com') ||
      reqExam.includes('master');
    const isStuGrad =
      stuExam.includes('graduation') ||
      stuExam.includes('bachelor') ||
      stuExam.includes('b.sc') ||
      stuExam.includes('b.a') ||
      stuExam.includes('b.com') ||
      stuExam.includes('b.tech') ||
      stuExam.includes('degree') ||
      stuExam.includes('master');

    const examPassed = isPgRule ? isStuGrad : true;
    checks.push({
      label: 'Qualifying Examination',
      passed: examPassed,
      detail: examPassed
        ? `Qualifying exam "${input.qualifyingExam}" satisfies "${rule.qualifyingExam}".`
        : `Requires "${rule.qualifyingExam}", but student profile lists "${input.qualifyingExam}".`,
    });
  }

  // 4. Required Subjects Check
  if (rule.requiredSubjects && rule.requiredSubjects.length > 0) {
    const studied = (input.subjectsStudied ?? []).map((s) => s.trim().toLowerCase());
    if (studied.length > 0) {
      const missing = rule.requiredSubjects.filter(
        (reqSub) =>
          !studied.some(
            (st) => st.includes(reqSub.trim().toLowerCase()) || reqSub.trim().toLowerCase().includes(st)
          )
      );
      const subPassed = missing.length === 0;
      checks.push({
        label: 'Required Prerequisite Subjects',
        passed: subPassed,
        detail: subPassed
          ? `All prerequisite subjects present (${rule.requiredSubjects.join(', ')}).`
          : `Missing prerequisite subject(s): ${missing.join(', ')}.`,
      });
    } else {
      checks.push({
        label: 'Required Prerequisite Subjects',
        passed: false,
        detail: `No subjects recorded; rule requires: ${rule.requiredSubjects.join(', ')}.`,
      });
    }
  }

  // 5. Age & Qualifying Year Window Check
  if (input.dob || input.passingYear) {
    const currentYear = 2026;
    const isPgCourse = course?.level === 'PG' || course?.level === 'PhD';
    let agePassed = true;
    let ageDetail = '';

    if (input.dob) {
      const birthYear = Number(input.dob.slice(0, 4));
      if (!Number.isNaN(birthYear) && birthYear > 1950) {
        const age = currentYear - birthYear;
        const minAge = isPgCourse ? 19 : 16;
        const maxAge = isPgCourse ? 40 : 32;
        agePassed = age >= minAge && age <= maxAge;
        ageDetail = `Applicant age ${age} yrs (allowed ${minAge}–${maxAge} yrs)`;
      }
    }

    let yearPassed = true;
    let yearDetail = '';
    if (input.passingYear) {
      const gap = currentYear - input.passingYear;
      yearPassed = input.passingYear <= currentYear && gap <= 8;
      yearDetail = `Passing year ${input.passingYear} (${gap <= 8 && gap >= 0 ? 'within 8-yr gap norm' : 'exceeds admissible gap limit'})`;
    }

    const passed = agePassed && yearPassed;
    checks.push({
      label: 'Age & Passing Year Limits',
      passed,
      detail: [ageDetail, yearDetail].filter(Boolean).join(' · '),
    });
  }

  const eligible = checks.every((c) => c.passed);
  const failedCount = checks.filter((c) => !c.passed).length;

  return {
    eligible,
    hasRule: true,
    rule,
    minRequiredMarks,
    checks,
    summary: eligible
      ? `Eligible under ${rule.version} (Effective ${rule.effectiveDate})`
      : `${failedCount} eligibility rule check${failedCount > 1 ? 's' : ''} not satisfied under ${rule.version}`,
  };
}
