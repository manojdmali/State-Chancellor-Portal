import React from 'react';
import { Printer } from 'lucide-react';
import {
  College,
  Course,
  ExamApplication,
  PaymentTransaction,
  StudentProfile,
  StudentRegistration,
  University,
} from '../../types/portal';
import { ModalDialog } from '../ModalDialog';

interface RegistrationSlipModalProps {
  registration: StudentRegistration;
  student?: StudentProfile;
  university?: University;
  college?: College;
  course?: Course;
  onClose: () => void;
}

export const RegistrationSlipModal: React.FC<RegistrationSlipModalProps> = ({
  registration,
  student,
  university,
  college,
  course,
  onClose,
}) => (
  <ModalDialog
    title="Official University Registration Slip"
    subtitle={registration.registrationNumber}
    onClose={onClose}
    maxWidthClass="max-w-2xl"
    closeLabel="Close Slip"
    footerActions={
      <button
        type="button"
        onClick={() => window.print()}
        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print / Save PDF</span>
      </button>
    }
  >
    <div className="p-6 sm:p-8 space-y-6">
      <div className="text-center border-b-2 border-[#0F294A] pb-4">
        <div className="text-xs font-semibold text-[#C2571A]">STATE CHANCELLOR PORTAL · HIGHER EDUCATION DEPARTMENT</div>
        <h2 className="text-xl font-bold text-[#0F294A] mt-1">{university?.name ?? 'State University'}</h2>
        <p className="text-xs text-[#475569] mt-0.5">Provisional University Registration / Enrolment Acknowledgement Slip</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6 text-sm border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC]">
        <div>
          <div className="text-[11px] text-[#64748B]">Registration / Enrolment Number</div>
          <div className="font-mono font-bold text-[#0F294A]">{registration.registrationNumber}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Application Reference</div>
          <div className="font-mono text-[#0F172A]">{registration.applicationId}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Student Full Name</div>
          <div className="font-semibold text-[#0F172A]">{registration.studentName}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Academic Bank of Credits (ABC) ID</div>
          <div className="font-mono text-[#0F172A]">{student?.abcId ?? 'Pending Sync'}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Allotted College</div>
          <div className="font-medium text-[#0F172A]">{college?.name}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Programme / Course</div>
          <div className="font-medium text-[#0F172A]">{course?.name} ({course?.level})</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Session</div>
          <div className="font-mono text-[#0F172A]">{registration.sessionId}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Date of Registration</div>
          <div className="font-mono text-[#0F172A]">{registration.issuedAt.slice(0, 10)}</div>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-[#0F294A] mb-2">Mapped Core & Elective Subjects</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#334155]">
          {registration.subjects.map((subj, i) => (
            <div key={subj} className="py-1.5 px-3 border border-[#E2E8F0] rounded">
              <span className="font-mono text-[#64748B] mr-2">0{i + 1}.</span>
              {subj}
            </div>
          ))}
        </div>
      </div>

      <div className="pt-6 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-xs text-[#475569]">
        <div>
          <div>Digitally Authorized By</div>
          <div className="font-semibold text-[#0F172A] mt-0.5">{registration.approvedBy}</div>
        </div>
        <div className="sm:text-right font-mono text-[11px] text-[#64748B]">
          Verification Hash: {registration.id}-{registration.registrationNumber.slice(-6)}
        </div>
      </div>
    </div>
  </ModalDialog>
);

interface AdmitCardModalProps {
  examApp: ExamApplication;
  university?: University;
  college?: College;
  course?: Course;
  onClose: () => void;
}

export const AdmitCardModal: React.FC<AdmitCardModalProps> = ({
  examApp,
  university,
  college,
  course,
  onClose,
}) => (
  <ModalDialog
    title="Official Examination Admit Card"
    subtitle={examApp.admitCardNumber ?? examApp.id}
    onClose={onClose}
    maxWidthClass="max-w-2xl"
    closeLabel="Close Admit Card"
    footerActions={
      <button
        type="button"
        onClick={() => window.print()}
        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print Admit Card</span>
      </button>
    }
  >
    <div className="p-6 sm:p-8 space-y-5">
      <div className="text-center border-b-2 border-[#0F294A] pb-4">
        <div className="text-xs font-semibold text-[#C2571A]">OFFICE OF THE CONTROLLER OF EXAMINATIONS</div>
        <h2 className="text-xl font-bold text-[#0F294A] mt-1">{university?.name}</h2>
        <p className="text-xs text-[#475569] mt-0.5">{examApp.examSession} · {examApp.semester}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border border-[#E2E8F0] rounded-md p-4 bg-[#F8FAFC]">
        <div>
          <div className="text-[11px] text-[#64748B]">Admit Card / Roll Number</div>
          <div className="font-mono font-bold text-[#C2571A]">{examApp.admitCardNumber ?? 'PENDING'}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">University Registration No.</div>
          <div className="font-mono font-semibold text-[#0F294A]">{examApp.registrationNumber}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Candidate Name</div>
          <div className="font-semibold text-[#0F172A]">{examApp.studentName}</div>
        </div>
        <div>
          <div className="text-[11px] text-[#64748B]">Course & College</div>
          <div className="text-xs font-medium text-[#0F172A]">{course?.name} · {college?.code}</div>
        </div>
        <div className="sm:col-span-2">
          <div className="text-[11px] text-[#64748B]">Allocated Examination Centre</div>
          <div className="font-semibold text-[#0F172A]">{examApp.examCentre ?? 'Main University Examination Hall'}</div>
        </div>
        <div className="sm:col-span-2">
          <div className="text-[11px] text-[#64748B]">Examination Window</div>
          <div className="font-mono text-xs text-[#0F172A]">{examApp.examDateRange ?? 'As per University Schedule'}</div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <h3 className="text-xs font-semibold text-[#0F294A] mb-2">Approved Papers</h3>
        <table className="w-full text-left border-collapse border border-[#E2E8F0] text-xs">
          <thead>
            <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0]">
              <th className="py-2 px-3">Paper Code</th>
              <th className="py-2 px-3">Subject Title</th>
              <th className="py-2 px-3 text-right">Attendance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {examApp.subjects.map((sub, i) => (
              <tr key={sub}>
                <td className="py-2 px-3 font-mono">{course?.code}-10{i + 1}</td>
                <td className="py-2 px-3 font-medium text-[#0F172A]">{sub}</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums">{examApp.attendancePercent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-[#64748B] border-t border-[#E2E8F0] pt-3">
        Carry this printed Admit Card along with valid government photo ID to the Examination Centre 30 minutes before reporting time.
      </p>
    </div>
  </ModalDialog>
);

interface ReceiptModalProps {
  payment: PaymentTransaction;
  university?: University;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({ payment, university, onClose }) => (
  <ModalDialog
    title="Official Fee Payment Receipt"
    subtitle={payment.id}
    onClose={onClose}
    maxWidthClass="max-w-lg"
    closeLabel="Close Receipt"
    footerActions={
      <button
        type="button"
        onClick={() => window.print()}
        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#C2571A] hover:bg-[#9E4312] rounded-md cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print Receipt</span>
      </button>
    }
  >
    <div className="p-6 space-y-4 text-sm">
      <div className="border-b border-[#E2E8F0] pb-3">
        <div className="text-xs font-semibold text-[#0F294A]">STATE CHANCELLOR PORTAL · PAYMENT RECEIPT</div>
        <div className="text-xs text-[#64748B]">{university?.name ?? 'State Higher Education Department'}</div>
      </div>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-[#64748B]">Transaction ID</dt>
          <dd className="font-mono font-semibold text-[#0F172A]">{payment.id}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Gateway Reference</dt>
          <dd className="font-mono text-[#0F172A]">{payment.gatewayRef}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Student</dt>
          <dd className="font-semibold text-[#0F172A]">{payment.studentName}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Purpose</dt>
          <dd className="text-[#0F172A]">{payment.purpose}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Amount Paid</dt>
          <dd className="font-mono text-base font-bold text-[#15803D] tabular-nums">INR {payment.amount.toLocaleString('en-IN')}</dd>
        </div>
        <div>
          <dt className="text-[#64748B]">Payment Method & Status</dt>
          <dd className="font-medium text-[#0F172A]">{payment.method} · {payment.status}</dd>
        </div>
      </dl>
    </div>
  </ModalDialog>
);
