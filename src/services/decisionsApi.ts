import {
  AdmissionApplication,
  AdmissionDecisionReport,
  EligibilityRule,
  ExamApplication,
  ExamDecisionReport,
  GrievanceDecisionReport,
  GrievanceTicket,
  StudentProfile,
} from '../types/portal';

function apiUrl(path: string): string {
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  return `${base}${path}`;
}

async function postDecision<T>(endpoint: string, payload: unknown): Promise<T> {
  const response = await fetch(apiUrl(endpoint), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Decision API request failed (${response.status})`);
  }
  return data as T;
}

export async function runAdmissionScrutinyDecision(params: {
  application: AdmissionApplication;
  rule: EligibilityRule & { courseName: string };
  student?: StudentProfile;
  documentSample?: { base64: string; mimeType: string };
}): Promise<AdmissionDecisionReport> {
  return postDecision<AdmissionDecisionReport>('/api/decisions/admission-scrutiny', params);
}

export async function runGrievanceTriageDecision(params: {
  ticket: GrievanceTicket & { universityName: string; collegeName: string };
}): Promise<GrievanceDecisionReport> {
  return postDecision<GrievanceDecisionReport>('/api/decisions/grievance-triage', params);
}

export async function runExamEligibilityDecision(params: {
  examRecord: ExamApplication & { courseName: string };
  mode: 'exam_form' | 'revaluation';
}): Promise<ExamDecisionReport> {
  return postDecision<ExamDecisionReport>('/api/decisions/exam-eligibility', params);
}
