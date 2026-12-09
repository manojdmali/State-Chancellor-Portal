import { College, GrievanceSlaPolicy, GrievanceTicket, University } from '../types/portal';

export type GrievanceAuthorityTier = 'College' | 'University' | 'State Chancellor';

export const DEFAULT_GRIEVANCE_SLA_POLICIES: GrievanceSlaPolicy[] = [
  { category: 'Admission', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'college_desk' },
  { category: 'Examination', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'examination_branch' },
  { category: 'Payment & Refund', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'finance_reconciliation' },
  { category: 'Fees / Scholarships', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'finance_reconciliation' },
  { category: 'Document Verification', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'college_desk' },
  { category: 'Certificates / DigiLocker', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'university_cell' },
  { category: 'Registration', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'university_cell' },
  { category: 'Campus / Academic', collegeDays: 3, universityDays: 7, stateDays: 15, defaultQueue: 'college_desk' },
  { category: 'Technical', collegeDays: 2, universityDays: 5, stateDays: 10, defaultQueue: 'technical_support' },
];

export const NODAL_STAFF_OPTIONS = [
  'Dr. P. K. Mohanty (College Nodal Officer)',
  'Smt. Sunita Deshmukh (Admission & Scrutiny Desk)',
  'Shri R. K. Verma (Examination Branch Controller)',
  'CA Vikramaditya Rao (Finance & Scholarship Cell)',
  'Prof. Meera Nair (University Grievance Committee)',
  'IAS Rajeshwar Prasad (State Chancellor Escalation Cell)',
];

export function getTierFromEscalationLevel(level?: number): GrievanceAuthorityTier {
  if (!level || level <= 0) return 'College';
  if (level === 1) return 'University';
  return 'State Chancellor';
}

export function getNextEscalationTier(level?: number): { nextLevel: number; tier: GrievanceAuthorityTier; queue: string } | null {
  const current = level ?? 0;
  if (current <= 0) {
    return { nextLevel: 1, tier: 'University', queue: 'university_cell' };
  }
  if (current === 1) {
    return { nextLevel: 2, tier: 'State Chancellor', queue: 'department_escalation' };
  }
  return null;
}

export function getSlaDaysForTier(
  policies: GrievanceSlaPolicy[] | undefined,
  category: GrievanceTicket['category'],
  escalationLevel: number
): number {
  const list = policies && policies.length > 0 ? policies : DEFAULT_GRIEVANCE_SLA_POLICIES;
  const policy = list.find((p) => p.category === category) ?? list[0];
  if (escalationLevel <= 0) return policy.collegeDays;
  if (escalationLevel === 1) return policy.universityDays;
  return policy.stateDays;
}

export function getTicketAgeDays(ticket: GrievanceTicket, nowMs = Date.now()): number {
  const createdMs = new Date(ticket.createdAt).getTime();
  if (Number.isNaN(createdMs)) return 1;
  const endMs =
    (ticket.status === 'Resolved' || ticket.status === 'Closed') && ticket.resolvedAt
      ? new Date(ticket.resolvedAt).getTime()
      : nowMs;
  return Math.max(0, Math.round(((endMs - createdMs) / (1000 * 60 * 60 * 24)) * 10) / 10);
}

export type AgeingBucketId = '0–3 Days' | '4–7 Days' | '8–15 Days' | '15+ Days Overdue';

export function getAgeingBucket(ageDays: number): AgeingBucketId {
  if (ageDays <= 3) return '0–3 Days';
  if (ageDays <= 7) return '4–7 Days';
  if (ageDays <= 15) return '8–15 Days';
  return '15+ Days Overdue';
}

export function isSlaCompliant(ticket: GrievanceTicket, policies?: GrievanceSlaPolicy[]): boolean {
  const allowedDays = getSlaDaysForTier(policies, ticket.category, ticket.escalationLevel ?? 0);
  const ageDays = getTicketAgeDays(ticket);
  if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
    return ageDays <= allowedDays;
  }
  return ticket.slaHoursRemaining > 0 && ageDays <= allowedDays;
}

export interface GrievanceBreakdownRow {
  key: string;
  label: string;
  subtitle: string;
  total: number;
  open: number;
  resolved: number;
  escalated: number;
  overdue: number;
  slaCompliancePct: number;
  avgResolutionDays: number;
  bucket0to3: number;
  bucket4to7: number;
  bucket8to15: number;
  bucket15Plus: number;
}

export interface GrievanceSlaAnalyticsSummary {
  total: number;
  active: number;
  resolvedOrClosed: number;
  escalated: number;
  overdueCount: number;
  slaCompliancePct: number;
  avgResolutionDays: number;
  avgSatisfactionRating: number;
  ageingBuckets: Record<AgeingBucketId, number>;
  byUniversity: GrievanceBreakdownRow[];
  byCollege: GrievanceBreakdownRow[];
  byCategory: GrievanceBreakdownRow[];
}

function buildBreakdown(
  tickets: GrievanceTicket[],
  policies: GrievanceSlaPolicy[] | undefined,
  keyFn: (t: GrievanceTicket) => { key: string; label: string; subtitle: string }
): GrievanceBreakdownRow[] {
  const groups = new Map<string, { label: string; subtitle: string; items: GrievanceTicket[] }>();
  for (const t of tickets) {
    const meta = keyFn(t);
    const existing = groups.get(meta.key);
    if (existing) {
      existing.items.push(t);
    } else {
      groups.set(meta.key, { label: meta.label, subtitle: meta.subtitle, items: [t] });
    }
  }

  return Array.from(groups.entries()).map(([key, grp]) => {
    const items = grp.items;
    const resolvedItems = items.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
    const openItems = items.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
    const escalated = items.filter((t) => t.status === 'Escalated' || (t.escalationLevel ?? 0) > 0).length;
    const compliant = items.filter((t) => isSlaCompliant(t, policies)).length;
    const overdue = openItems.filter((t) => !isSlaCompliant(t, policies)).length;

    let bucket0to3 = 0;
    let bucket4to7 = 0;
    let bucket8to15 = 0;
    let bucket15Plus = 0;
    for (const t of items) {
      const b = getAgeingBucket(getTicketAgeDays(t));
      if (b === '0–3 Days') bucket0to3 += 1;
      else if (b === '4–7 Days') bucket4to7 += 1;
      else if (b === '8–15 Days') bucket8to15 += 1;
      else bucket15Plus += 1;
    }

    const avgResolutionDays =
      resolvedItems.length > 0
        ? Math.round((resolvedItems.reduce((sum, t) => sum + getTicketAgeDays(t), 0) / resolvedItems.length) * 10) / 10
        : items.length > 0
          ? Math.round((items.reduce((sum, t) => sum + getTicketAgeDays(t), 0) / items.length) * 10) / 10
          : 0;

    return {
      key,
      label: grp.label,
      subtitle: grp.subtitle,
      total: items.length,
      open: openItems.length,
      resolved: resolvedItems.length,
      escalated,
      overdue,
      slaCompliancePct: items.length > 0 ? Math.round((compliant / items.length) * 100) : 100,
      avgResolutionDays,
      bucket0to3,
      bucket4to7,
      bucket8to15,
      bucket15Plus,
    };
  });
}

export function computeGrievanceSlaAnalytics(
  tickets: GrievanceTicket[],
  universities: University[],
  colleges: College[],
  policies?: GrievanceSlaPolicy[]
): GrievanceSlaAnalyticsSummary {
  const uniMap = new Map(universities.map((u) => [u.id, u]));
  const colMap = new Map(colleges.map((c) => [c.id, c]));

  const ageingBuckets: Record<AgeingBucketId, number> = {
    '0–3 Days': 0,
    '4–7 Days': 0,
    '8–15 Days': 0,
    '15+ Days Overdue': 0,
  };

  for (const t of tickets) {
    ageingBuckets[getAgeingBucket(getTicketAgeDays(t))] += 1;
  }

  const resolvedOrClosedItems = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed');
  const activeItems = tickets.filter((t) => t.status !== 'Resolved' && t.status !== 'Closed');
  const escalated = tickets.filter((t) => t.status === 'Escalated' || (t.escalationLevel ?? 0) > 0).length;
  const compliantCount = tickets.filter((t) => isSlaCompliant(t, policies)).length;
  const overdueCount = activeItems.filter((t) => !isSlaCompliant(t, policies)).length;

  const avgResolutionDays =
    resolvedOrClosedItems.length > 0
      ? Math.round(
          (resolvedOrClosedItems.reduce((sum, t) => sum + getTicketAgeDays(t), 0) / resolvedOrClosedItems.length) * 10
        ) / 10
      : 0;

  const rated = tickets.filter((t) => t.studentFeedback && t.studentFeedback.rating > 0);
  const avgSatisfactionRating =
    rated.length > 0
      ? Math.round((rated.reduce((s, t) => s + (t.studentFeedback?.rating ?? 0), 0) / rated.length) * 10) / 10
      : 0;

  return {
    total: tickets.length,
    active: activeItems.length,
    resolvedOrClosed: resolvedOrClosedItems.length,
    escalated,
    overdueCount,
    slaCompliancePct: tickets.length > 0 ? Math.round((compliantCount / tickets.length) * 100) : 100,
    avgResolutionDays,
    avgSatisfactionRating,
    ageingBuckets,
    byUniversity: buildBreakdown(tickets, policies, (t) => {
      const uni = uniMap.get(t.universityId);
      return {
        key: t.universityId,
        label: uni?.name ?? t.universityId,
        subtitle: uni ? `${uni.code} · ${uni.city}` : 'State University',
      };
    }),
    byCollege: buildBreakdown(tickets, policies, (t) => {
      const col = colMap.get(t.collegeId);
      const uni = uniMap.get(t.universityId);
      return {
        key: t.collegeId,
        label: col?.name ?? t.collegeId,
        subtitle: `${col?.code ?? t.collegeId} · ${uni?.code ?? t.universityId}`,
      };
    }),
    byCategory: buildBreakdown(tickets, policies, (t) => {
      const policy = (policies ?? DEFAULT_GRIEVANCE_SLA_POLICIES).find((p) => p.category === t.category);
      return {
        key: t.category,
        label: t.category,
        subtitle: policy
          ? `SLA: ${policy.collegeDays}d Col / ${policy.universityDays}d Uni / ${policy.stateDays}d State`
          : 'Standard 3d / 7d / 15d SLA',
      };
    }),
  };
}
