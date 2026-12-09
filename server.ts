import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getDecisionsClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw Object.assign(
      new Error('GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to run live Gemini Decision 1 evaluations.'),
      { statusCode: 503 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleDecisionError(res: express.Response, err: unknown) {
  const e = err as { statusCode?: number; status?: number; message?: string };
  const status = e?.statusCode || e?.status || 500;
  const message = e?.message || 'Unexpected error calling Gemini Decisions API.';
  console.error('[Decisions API Error]', status, message);
  res.status(status >= 400 && status < 600 ? status : 500).json({
    error: message,
    status,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'state-chancellor-portal' });
  });

  // 1. Admission Eligibility & Document Scrutiny (gemini-decision-1)
  app.post('/api/decisions/admission-scrutiny', async (req, res) => {
    try {
      const { application, rule, student, documentSample } = req.body ?? {};
      if (!application || !rule) {
        res.status(400).json({ error: 'Application and eligibility rule payloads are required.' });
        return;
      }

      const decisionsAi = getDecisionsClient();

      const inputBlocks: Array<Record<string, unknown>> = [
        {
          type: 'text',
          text:
            'Admission Application & Rule Packet for State Chancellor Portal Scrutiny:\n' +
            JSON.stringify({
              applicationId: application.id,
              studentName: student?.fullName ?? application.studentName,
              category: application.category,
              qualifyingExam: application.qualifyingExam,
              boardOrUniversity: application.boardOrUniversity,
              percentageMarks: application.percentageMarks,
              stream: application.stream,
              subjectsStudied: application.subjectsStudied,
              paymentStatus: application.paymentStatus,
              documentsUploaded: (application.documents ?? []).map((d: Record<string, unknown>) => ({
                docType: d.docType,
                fileName: d.fileName,
                mimeType: d.mimeType,
                sizeKb: d.sizeKb,
                verified: d.verified,
              })),
              configuredEligibilityRule: {
                courseName: rule.courseName,
                ruleVersion: rule.version,
                minMarksGeneral: rule.minMarksGeneral,
                minMarksReserved: rule.minMarksReserved,
                requiredStreams: rule.requiredStreams,
                mandatoryDocuments: rule.mandatoryDocuments,
              },
            }),
        },
      ];

      if (
        documentSample &&
        typeof documentSample.base64 === 'string' &&
        typeof documentSample.mimeType === 'string' &&
        documentSample.base64.length > 0
      ) {
        if (documentSample.mimeType.startsWith('image/')) {
          inputBlocks.push({ type: 'text', text: '\nAttached supporting document image for visual legibility & completeness check:\n' });
          inputBlocks.push({
            type: 'image',
            data: documentSample.base64,
            mime_type: documentSample.mimeType,
            resolution: 'low',
          });
        } else if (documentSample.mimeType === 'application/pdf') {
          inputBlocks.push({ type: 'text', text: '\nAttached supporting PDF certificate for verification:\n' });
          inputBlocks.push({
            type: 'document',
            data: documentSample.base64,
            mime_type: 'application/pdf',
          });
        }
      }

      const readinessCriteria = [
        'Ineligible or critically incomplete: fails minimum marks/stream criteria or missing mandatory certificates.',
        'Needs correction: meets baseline academic eligibility but has missing, unverified, or mismatched document/fee items.',
        'Provisionally ready: satisfies academic criteria and key documents, minor verification check recommended.',
        'Fully compliant: clearly exceeds academic cutoffs, verified fee payment, and complete supporting documents.',
      ];

      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: inputBlocks as Parameters<typeof decisionsAi.decisions.create>[0]['input'],
        questions: {
          academic_eligibility_met: {
            type: 'noul',
            instructions:
              'Does the applicant satisfy the configured minimum marks (considering reservation category threshold) and required academic stream for this course?',
            criteria: {
              true_description: 'Applicant meets or exceeds applicable minimum percentage and stream requirements.',
              false_description: 'Applicant marks are below the applicable threshold or stream does not satisfy course criteria.',
            },
          },
          documents_complete_and_valid: {
            type: 'noul',
            instructions:
              'Are all mandatory documents present, valid in file format/size, and free of obvious omissions or discrepancies?',
            criteria: {
              true_description: 'All mandatory documents listed in the rule are uploaded and valid.',
              false_description: 'One or more mandatory documents are missing, unreadable, or mismatched.',
            },
          },
          recommended_disposition: {
            type: 'choice',
            instructions: 'What is the most appropriate officer scrutiny action for this admission application?',
            criteria: {
              approve_eligible: 'Academic criteria, fee payment, and mandatory documents are all satisfied.',
              flag_correction: 'Academic criteria met, but student should fix missing or unclear documents during correction window.',
              manual_audit: 'Borderline marks, category certificate verification, or exception requires senior officer review.',
              reject_ineligible: 'Applicant clearly does not satisfy mandatory academic or stream eligibility rules.',
            },
          },
          readiness_rubric: {
            type: 'score',
            instructions: 'Rate the overall application readiness and compliance quality from lowest to highest.',
            criteria: readinessCriteria,
          },
        },
      });

      if (!result.answers) {
        res.status(422).json({
          error: 'Decision evaluation returned no answers (content may have been blocked by safety filters).',
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      res.json({
        model: 'gemini-decision-1',
        evaluatedAt: new Date().toISOString(),
        answers: result.answers,
        rubricScaleMax: readinessCriteria.length - 1,
      });
    } catch (err) {
      handleDecisionError(res, err);
    }
  });

  // 2. Grievance Auto-Routing & SLA Urgency Scoring (gemini-decision-1)
  app.post('/api/decisions/grievance-triage', async (req, res) => {
    try {
      const { ticket } = req.body ?? {};
      if (!ticket || !ticket.subject || !ticket.description) {
        res.status(400).json({ error: 'Ticket subject and description are required.' });
        return;
      }

      const decisionsAi = getDecisionsClient();

      const urgencyCriteria = [
        'Low urgency: general inquiry or informational request with no deadline impact.',
        'Moderate urgency: non-blocking profile or document query resolvable within standard 72h SLA.',
        'High urgency: active admission, fee reconciliation, or admit-card issue near cutoff deadline.',
        'Critical SLA risk: imminent exam/admission lock-out, duplicate deduction, or statutory escalation required immediately.',
      ];

      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: [
          {
            type: 'text',
            text: JSON.stringify({
              ticketId: ticket.id,
              reportedCategory: ticket.category,
              subject: ticket.subject,
              description: ticket.description,
              universityName: ticket.universityName,
              collegeName: ticket.collegeName,
              slaHoursRemaining: ticket.slaHoursRemaining,
            }),
          },
        ],
        questions: {
          target_queue: {
            type: 'choice',
            instructions: 'Which institutional support queue should own and resolve this student grievance?',
            criteria: {
              college_desk: 'College-level document checks, seat confirmation, or campus admission formalities.',
              department_escalation: 'State policy violations, unresolved overdue escalations, or multi-university disputes.',
              examination_branch: 'Exam forms, centre allocation, admit cards, marks, results, or revaluation queries.',
              finance_reconciliation: 'Duplicate fee deductions, failed payment callbacks, receipts, or refund requests.',
              technical_support: 'Portal login, OTP delivery, file upload errors, or account recovery issues.',
              university_cell: 'University-level merit lists, registration numbers, course eligibility, or syllabus mapping.',
            },
          },
          sla_urgency_rubric: {
            type: 'score',
            instructions: 'Rate the SLA urgency and student impact severity of this grievance.',
            criteria: urgencyCriteria,
          },
          requires_immediate_escalation: {
            type: 'noul',
            instructions: 'Does this grievance require immediate supervisor escalation due to deadline risk, financial loss, or SLA breach?',
            criteria: {
              true_description: 'Imminent cutoff/exam block, duplicate payment deduction, or breached/critical SLA.',
              false_description: 'Can be handled through standard tier-1 queue workflow without immediate escalation.',
            },
          },
        },
      });

      if (!result.answers) {
        res.status(422).json({
          error: 'Grievance triage returned no answers.',
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      res.json({
        model: 'gemini-decision-1',
        evaluatedAt: new Date().toISOString(),
        answers: result.answers,
        rubricScaleMax: urgencyCriteria.length - 1,
      });
    } catch (err) {
      handleDecisionError(res, err);
    }
  });

  // 3. Examination Form & Revaluation Eligibility Checks (gemini-decision-1)
  app.post('/api/decisions/exam-eligibility', async (req, res) => {
    try {
      const { examRecord, mode } = req.body ?? {};
      if (!examRecord) {
        res.status(400).json({ error: 'Examination or revaluation record payload is required.' });
        return;
      }

      const decisionsAi = getDecisionsClient();

      const riskCriteria = [
        'Clear standing: verified registration, >= 75% attendance, verified exam fee, and clean subject mapping.',
        'Minor administrative check: small discrepancy or pending fee confirmation requiring routine check.',
        'Policy exception: attendance between 65%-74% with medical/condonation note or revaluation variance.',
        'Blocked / high risk: unregistered student, unpaid/failed fee, severe attendance shortage (<65%), or invalid request.',
      ];

      const result = await decisionsAi.decisions.create({
        model: 'gemini-decision-1',
        input: [
          {
            type: 'text',
            text: JSON.stringify({
              evaluationMode: mode ?? 'exam_form',
              examApplicationId: examRecord.id,
              studentName: examRecord.studentName,
              registrationNumber: examRecord.registrationNumber,
              courseName: examRecord.courseName,
              semester: examRecord.semester,
              attendancePercent: examRecord.attendancePercent,
              feeStatus: examRecord.feeStatus,
              subjectsCount: examRecord.subjects?.length ?? 0,
              revaluationRequest: examRecord.revaluationRequest ?? null,
              publishedScore: examRecord.publishedScore ?? null,
              remarks: examRecord.remarks ?? '',
            }),
          },
        ],
        questions: {
          eligibility_standing_met: {
            type: 'noul',
            instructions:
              'Does the student meet standard university examination eligibility (valid registration number, attendance >= 75%, and verified fee status)?',
            criteria: {
              true_description: 'Registration number active, attendance >= 75%, and exam fee verified.',
              false_description: 'Missing registration, attendance below 75%, or fee unpaid/pending.',
            },
          },
          revaluation_warranted: {
            type: 'noul',
            instructions:
              'If a revaluation or result correction request is present, does it state a valid academic/totalling ground worth controller review?',
            criteria: {
              true_description: 'Specific totalling discrepancy, missing internal marks, or valid answer-script review request.',
              false_description: 'No revaluation requested or request lacks valid academic grounds.',
            },
          },
          exam_disposition: {
            type: 'choice',
            instructions: 'Select the recommended Examination Controller action for this record.',
            criteria: {
              approve_revaluation: 'Forward answer script for formal revaluation / marks correction.',
              escalate_controller: 'Attendance condonation, policy exception, or disputed marks require Controller sign-off.',
              hold_fee_verification: 'Academic standing is valid, but hold admit card until payment gateway confirms fee.',
              issue_admit_card: 'All registration, attendance, and fee conditions are met; approve and generate admit card.',
            },
          },
          exception_risk_rubric: {
            type: 'score',
            instructions: 'Rate the compliance risk and exception severity for this examination record.',
            criteria: riskCriteria,
          },
        },
      });

      if (!result.answers) {
        res.status(422).json({
          error: 'Exam eligibility evaluation returned no answers.',
          promptFeedback: result.prompt_feedback ?? null,
        });
        return;
      }

      res.json({
        model: 'gemini-decision-1',
        evaluatedAt: new Date().toISOString(),
        answers: result.answers,
        rubricScaleMax: riskCriteria.length - 1,
      });
    } catch (err) {
      handleDecisionError(res, err);
    }
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: hmrDisabled ? null : undefined,
      },
      appType: 'spa',
    });

    // Vite 8 injects /@vite/client even when server.hmr & server.ws are false,
    // which attempts to open a WebSocket to port 24678 and logs an uncaught error.
    // Serve a clean no-WebSocket shim that preserves CSS updateStyle/removeStyle and hot context exports.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
let lastInsertedStyle;

export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}

export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}

export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}

export function injectQuery(url) {
  return url;
}

export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`State Chancellor Portal running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
