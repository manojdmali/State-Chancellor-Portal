import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Bell,
  BookOpen,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  GraduationCap,
  LifeBuoy,
  MessageCircle,
  Phone,
  Paperclip,
  Search,
  Send,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import {
  CERTIFICATES,
  COLLEGES,
  DOCUMENTS,
  NOTICES,
  PERSONAS,
  SERVICES,
  SUBJECTS,
  ScreenId,
  UNIVERSITIES,
  feePlan,
  type PersonaId,
} from './data';

export type AppApi = {
  personaId: PersonaId;
  photo: string;
  open: (screen: ScreenId) => void;
  back: () => void;
  notify: (text: string) => void;
  collegeId: string;
  setCollegeId: (id: string) => void;
  universityId: string;
  setUniversityId: (id: string) => void;
  step: number;
  setStep: (n: number) => void;
  submitted: boolean;
  submitApplication: () => void;
  feeSettled: boolean;
  settleFee: () => void;
  readIds: string[];
  markRead: (id: string) => void;
  markAllRead: () => void;
  tickets: { id: string; category: string; priority: string }[];
  addTicket: (category: string, priority: string) => void;
  requestedCerts: string[];
  requestCert: (name: string) => void;
  convocationOn: boolean;
  setConvocationOn: (on: boolean) => void;
  verified: boolean;
  setVerified: (on: boolean) => void;
};

function personaOf(api: AppApi) {
  return PERSONAS.find((item) => item.id === api.personaId) ?? PERSONAS[1];
}

export function BackBar({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="sticky top-0 z-10 bg-white border-b border-[#E2E8F0] px-2 h-12 flex items-center gap-1">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="h-9 w-9 inline-flex items-center justify-center rounded-md text-[#0F294A] cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <h1 className="text-sm font-semibold text-[#0F294A] truncate">{title}</h1>
    </div>
  );
}

function QrMark() {
  const cells = Array.from({ length: 121 }, (_, index) => {
    const row = Math.floor(index / 11);
    const col = index % 11;
    const finder =
      (row < 3 && col < 3) || (row < 3 && col > 7) || (row > 7 && col < 3);
    const on = finder || ((row * 5 + col * 3) % 4 !== 0);
    return on;
  });
  return (
    <div className="grid grid-cols-11 gap-px bg-white p-1.5 rounded-md" aria-hidden="true">
      {cells.map((on, index) => (
        <span key={index} className={`h-2 w-2 ${on ? 'bg-[#0F294A]' : 'bg-white'}`} />
      ))}
    </div>
  );
}

function Ring({ value }: { value: number }) {
  return (
    <div
      className="h-16 w-16 rounded-full grid place-items-center shrink-0"
      style={{ background: `conic-gradient(#0F294A ${value * 3.6}deg, #E2E8F0 0deg)` }}
    >
      <div className="h-12 w-12 rounded-full bg-white grid place-items-center text-[11px] font-semibold text-[#0F294A]">
        {value}%
      </div>
    </div>
  );
}

export function HomeScreen({ api }: { api: AppApi }) {
  const person = personaOf(api);
  const fees = feePlan(api.personaId);
  const pending = api.feeSettled ? 0 : fees.pending;
  const quick: { id: ScreenId; label: string }[] =
    api.personaId === 'new'
      ? [
          { id: 'apply', label: 'Apply' },
          { id: 'universities', label: 'Universities' },
          { id: 'cutoffs', label: 'Cutoffs' },
          { id: 'colleges', label: 'Colleges' },
        ]
      : api.personaId === 'graduating'
        ? [
            { id: 'convocation', label: 'Convocation' },
            { id: 'certificates', label: 'Certificates' },
            { id: 'results', label: 'Results' },
            { id: 'vault', label: 'Documents' },
          ]
        : api.personaId === 'alumni'
          ? [
              { id: 'id', label: 'Verify ID' },
              { id: 'certificates', label: 'Credentials' },
              { id: 'vault', label: 'Documents' },
              { id: 'convocation', label: 'Convocation' },
            ]
          : [
              { id: 'apply', label: 'Admission' },
              { id: 'results', label: 'Result' },
              { id: 'fees', label: 'Fees' },
              { id: 'exams', label: 'Exams' },
            ];

  return (
    <div className="pb-4">
      <div className="bg-[#0F294A] text-white px-4 pt-4 pb-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] text-white/70">{person.status}</p>
            <h1 className="text-lg font-semibold tracking-tight">Hi {person.name.split(' ')[0]}</h1>
            <p className="text-xs text-white/75 mt-0.5">{person.programme}</p>
          </div>
          <button
            type="button"
            onClick={() => api.open('inbox')}
            className="h-9 w-9 rounded-md bg-white/10 inline-flex items-center justify-center cursor-pointer"
            aria-label="Open inbox"
          >
            <Bell className="w-4 h-4" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => api.open('id')}
          className="mt-4 w-full text-left bg-white text-[#0F172A] rounded-xl p-3 flex gap-3 items-center cursor-pointer"
        >
          <img src={api.photo} alt="" className="h-14 w-14 rounded-lg object-cover" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold text-[#C2571A]">Digital Student ID</div>
            <div className="text-sm font-semibold text-[#0F294A] truncate">{person.name}</div>
            <div className="text-[11px] font-mono text-[#64748B] truncate">{person.prn}</div>
            <div className="text-[11px] text-[#15803D]">APAAR verified</div>
          </div>
          <QrMark />
        </button>
      </div>

      <div className="px-4 -mt-3 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Fees due', value: `INR ${pending.toLocaleString('en-IN')}`, screen: 'fees' as ScreenId },
            { label: 'Notices', value: String(NOTICES.filter((item) => !api.readIds.includes(item.id)).length), screen: 'inbox' as ScreenId },
            { label: 'Stage', value: person.status, screen: 'tracker' as ScreenId },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => api.open(item.screen)}
              className="bg-white border border-[#E2E8F0] rounded-lg px-2 py-2 text-left cursor-pointer"
            >
              <div className="text-[10px] text-[#64748B]">{item.label}</div>
              <div className="text-xs font-semibold text-[#0F294A] mt-0.5 truncate">{item.value}</div>
            </button>
          ))}
        </div>

        <section className="bg-white border border-[#E2E8F0] rounded-xl p-3 flex items-center gap-3">
          <Ring value={person.progress} />
          <div>
            <div className="text-sm font-semibold text-[#0F294A]">
              {api.personaId === 'new' ? 'Application progress' : api.personaId === 'alumni' ? 'Credential record' : 'Academic progress'}
            </div>
            <p className="text-xs text-[#64748B] mt-0.5">{person.progressLabel}</p>
            <p className="text-xs text-[#475569] mt-1">{person.focus}</p>
          </div>
        </section>

        <section>
          <h2 className="text-xs font-semibold text-[#475569] mb-2">Quick services</h2>
          <div className="grid grid-cols-4 gap-2">
            {quick.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => api.open(item.id)}
                className="bg-white border border-[#E2E8F0] rounded-lg py-2.5 text-[11px] font-semibold text-[#0F294A] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function IdScreen({ api }: { api: AppApi }) {
  const person = personaOf(api);
  return (
    <div>
      <BackBar title="Digital Student ID" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="rounded-2xl bg-[#0F294A] text-white p-4">
          <div className="text-[11px] tracking-wide text-white/70">State Chancellor Student Identity Card</div>
          <div className="mt-3 flex items-center gap-3">
            <img src={api.photo} alt="" className="h-16 w-16 rounded-full object-cover border-2 border-white/30" />
            <div>
              <div className="text-base font-semibold">{person.name}</div>
              <div className="text-xs font-mono text-white/80">{person.prn}</div>
              <div className="text-xs text-white/80 mt-1">{person.programme}</div>
            </div>
          </div>
          <div className="mt-4 flex justify-center bg-white rounded-lg p-3">
            <QrMark />
          </div>
          <div className="mt-3 flex gap-2 text-[11px]">
            <span className="px-2 py-1 rounded bg-white/10">APAAR verified</span>
            <span className="px-2 py-1 rounded bg-white/10">ABC linked</span>
          </div>
          <p className="mt-3 text-[11px] text-white/70">Simulated identity card. Valid for this demonstration only.</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: 'Share', icon: Share2, done: 'Identity summary copied for sharing.' },
            { label: 'Download', icon: Download, done: 'Card marked ready to download. File generation is simulated.' },
            { label: 'Verify', icon: ShieldCheck, done: '' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                if (item.label === 'Verify') {
                  api.setVerified(true);
                  api.notify(`Credential matched to APAAR 4821-9034-6172 for ${person.name}.`);
                  return;
                }
                api.notify(item.done);
              }}
              className="h-16 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#0F294A] inline-flex flex-col items-center justify-center gap-1 cursor-pointer"
            >
              <item.icon className="w-4 h-4 text-[#C2571A]" />
              {item.label}
            </button>
          ))}
        </div>
        {api.verified && (
          <p className="text-xs text-[#15803D] bg-[#F0FDF4] border border-[#86EFAC] rounded-lg px-3 py-2">
            Verification recorded for this session. No live APAAR call was made.
          </p>
        )}
      </div>
    </div>
  );
}

const STEPS = ['Personal', 'Academic', 'Course', 'Upload'];

export function ApplyScreen({ api }: { api: AppApi }) {
  const person = personaOf(api);
  return (
    <div>
      <BackBar title="New Admission" onBack={api.back} />
      <div className="p-4 space-y-4">
        <ol className="flex items-center gap-1">
          {STEPS.map((label, index) => (
            <li key={label} className="flex-1">
              <button
                type="button"
                onClick={() => api.setStep(index)}
                className={`w-full h-8 rounded-md text-[11px] font-semibold cursor-pointer ${
                  index === api.step ? 'bg-[#0F294A] text-white' : index < api.step ? 'bg-[#EEF4FA] text-[#0F294A]' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {index + 1}. {label}
              </button>
            </li>
          ))}
        </ol>
        {api.submitted ? (
          <div className="rounded-xl border border-[#86EFAC] bg-[#F0FDF4] p-4 space-y-2">
            <div className="text-sm font-semibold text-[#14532D]">Application submitted</div>
            <p className="text-xs text-[#166534]">APP-2026-00101 is in institute verification. Payment of the application fee is simulated.</p>
            <button type="button" onClick={() => api.open('tracker')} className="h-10 px-4 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer">
              Open tracker
            </button>
          </div>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (api.step < 3) api.setStep(api.step + 1);
              else api.submitApplication();
            }}
          >
            {api.step === 0 && (
              <>
                <Field label="Full name" defaultValue={person.name} />
                <Field label="Mobile" defaultValue="9835100214" />
                <Field label="Email" defaultValue="ananya.verma@student.edu.in" />
                <Field label="Aadhaar last four" defaultValue="4821" />
              </>
            )}
            {api.step === 1 && (
              <>
                <Field label="10th percentage" defaultValue="91" />
                <Field label="12th percentage" defaultValue="89.4" />
                <Field label="Stream" defaultValue="Science (PCM)" />
                <Field label="Board" defaultValue="CBSE" />
              </>
            )}
            {api.step === 2 && (
              <>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  Programme preference
                  <select className="field mt-1" defaultValue="B.Sc. Computer Science (Hons)">
                    <option>B.Sc. Computer Science (Hons)</option>
                    <option>B.Tech. Civil Engineering</option>
                    <option>B.A. Economics (Hons)</option>
                    <option>B.Com. Accounting & Finance</option>
                  </select>
                </label>
                <label className="block text-xs font-semibold text-[#0F172A]">
                  College preference
                  <select
                    className="field mt-1"
                    value={api.collegeId}
                    onChange={(event) => api.setCollegeId(event.target.value)}
                  >
                    {COLLEGES.map((college) => (
                      <option key={college.id} value={college.id}>
                        {college.short} · {college.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {api.step === 3 && (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] p-4 text-xs text-[#475569] space-y-2">
                <p>12th marksheet, photograph, and signature are marked as ready from the linked DigiLocker record.</p>
                <p>Upload in this prototype does not send a file.</p>
              </div>
            )}
            <div className="flex gap-2">
              {api.step > 0 && (
                <button type="button" onClick={() => api.setStep(api.step - 1)} className="h-10 px-4 rounded-lg border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer">
                  Back
                </button>
              )}
              <button type="submit" className="h-10 flex-1 rounded-lg bg-[#C2571A] text-white text-xs font-semibold cursor-pointer">
                {api.step === 3 ? 'Submit application' : 'Next'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return (
    <label className="block text-xs font-semibold text-[#0F172A]">
      {label}
      <input className="field mt-1" defaultValue={defaultValue} />
    </label>
  );
}

export function UniversitiesScreen({ api }: { api: AppApi }) {
  const [query, setQuery] = useState('');
  const rows = UNIVERSITIES.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div>
      <BackBar title="Universities" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
          <input className="field pl-9" placeholder="Search university" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        {rows.map((item) => (
          <article key={item.id} className="border border-[#E2E8F0] rounded-xl p-3 bg-white flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-[#EEF4FA] text-[#0F294A] grid place-items-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[#0F294A]">{item.name}</div>
              <div className="text-xs text-[#64748B]">{item.detail} · {item.city}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                api.setUniversityId(item.id);
                api.open('colleges');
              }}
              className="text-xs font-semibold text-[#C2571A] cursor-pointer"
            >
              View
            </button>
          </article>
        ))}
        {rows.length === 0 && <p className="text-xs text-[#64748B]">No university matches that name.</p>}
        <button type="button" onClick={() => api.open('course')} className="w-full h-11 rounded-xl bg-[#EEF4FA] text-[#0F294A] text-sm font-semibold cursor-pointer">
          Explore courses
        </button>
      </div>
    </div>
  );
}

export function CollegesScreen({ api }: { api: AppApi }) {
  const [kind, setKind] = useState<'All' | 'Government' | 'Private' | 'Autonomous'>('All');
  const [query, setQuery] = useState('');
  const rows = COLLEGES.filter((college) => {
    const kindOk = kind === 'All' || college.type === kind;
    const uniOk = api.universityId === 'ALL' || college.universityId === api.universityId;
    const text = `${college.name} ${college.programme}`.toLowerCase().includes(query.toLowerCase());
    return kindOk && uniOk && text;
  });
  return (
    <div>
      <BackBar title="Colleges" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-3" />
          <input className="field pl-9" placeholder="Search college" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="flex gap-1">
          {(['All', 'Government', 'Private', 'Autonomous'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setKind(item)}
              className={`h-8 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${kind === item ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'}`}
            >
              {item}
            </button>
          ))}
        </div>
        {api.universityId !== 'ALL' && (
          <button type="button" onClick={() => api.setUniversityId('ALL')} className="text-xs font-semibold text-[#0F294A] underline cursor-pointer">
            Clear university filter
          </button>
        )}
        {rows.map((college) => (
          <article key={college.id} className="border border-[#E2E8F0] rounded-xl p-3 bg-white space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#0F294A]">{college.short}</div>
                <p className="text-xs text-[#475569]">{college.name}</p>
              </div>
              <span className="text-[10px] font-semibold px-2 py-1 rounded bg-[#EEF4FA] text-[#0F294A]">{college.type}</span>
            </div>
            <p className="text-xs text-[#64748B]">NAAC {college.naac} · {college.seats} seats · Cutoff {college.cutoff}%</p>
            <button
              type="button"
              onClick={() => {
                api.setCollegeId(college.id);
                api.open('course');
              }}
              className="h-9 px-4 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
            >
              Apply
            </button>
          </article>
        ))}
        {rows.length === 0 && <p className="text-xs text-[#64748B]">No college matches these filters.</p>}
      </div>
    </div>
  );
}

export function CutoffScreen({ api }: { api: AppApi }) {
  const [year, setYear] = useState('2026');
  const [status, setStatus] = useState('Open');
  const [programme, setProgramme] = useState('All');
  const programmes = ['All', ...new Set(COLLEGES.map((college) => college.programme))];
  const rows = COLLEGES.filter((college) => programme === 'All' || college.programme === programme);
  return (
    <div>
      <BackBar title="Cutoff Explorer" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="flex gap-2">
          <select className="field" value={year} onChange={(event) => setYear(event.target.value)} aria-label="Year">
            <option>2026</option>
            <option>2025</option>
          </select>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Admission status">
            <option>Open</option>
            <option>Closed</option>
          </select>
        </div>
        <select className="field" value={programme} onChange={(event) => setProgramme(event.target.value)} aria-label="Programme">
          {programmes.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <p className="text-xs text-[#64748B]">{year} session is {status.toLowerCase()}. Bars use the published open-category cutoff.</p>
        <div className="space-y-2">
          {rows.map((college) => (
            <div key={college.id}>
              <div className="flex justify-between text-xs text-[#0F294A] mb-1">
                <span>{college.short}</span>
                <span className="font-mono">{college.cutoff}%</span>
              </div>
              <div className="h-2 rounded-full bg-[#E2E8F0]">
                <div className="h-2 rounded-full bg-[#0F294A]" style={{ width: `${college.cutoff}%` }} />
              </div>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => api.open('colleges')} className="w-full h-10 rounded-lg border border-[#0F294A] text-xs font-semibold text-[#0F294A] cursor-pointer">
          View college list
        </button>
      </div>
    </div>
  );
}

export function TrackerScreen({ api }: { api: AppApi }) {
  const steps = [
    { title: 'Submitted', when: '12 Jun 2026', done: true },
    { title: 'Institute verification', when: '13 Jun 2026', done: api.submitted || api.personaId !== 'new' },
    { title: 'University verification', when: '14 Jun 2026', done: api.personaId === 'enrolled' || api.personaId === 'graduating' || api.personaId === 'alumni' },
    { title: 'Fee payment', when: api.feeSettled ? 'Settled' : 'Pending', done: api.feeSettled || api.personaId === 'graduating' || api.personaId === 'alumni' },
    { title: 'Admission confirmed', when: api.personaId === 'new' && !api.submitted ? 'Upcoming' : 'Confirmed', done: api.personaId !== 'new' || api.submitted },
  ];
  return (
    <div>
      <BackBar title="Admission Status" onBack={api.back} />
      <div className="p-4 space-y-3">
        <p className="text-xs text-[#64748B]">Application ID <span className="font-mono text-[#0F294A]">APP-2026-00101</span></p>
        <ol className="space-y-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <div className={`mt-0.5 h-5 w-5 rounded-full grid place-items-center text-white ${step.done ? 'bg-[#15803D]' : 'bg-[#CBD5E1]'}`}>
                {step.done ? <Check className="w-3 h-3" /> : <span className="text-[10px]">{index + 1}</span>}
              </div>
              <div>
                <div className="text-sm font-semibold text-[#0F294A]">{step.title}</div>
                <div className="text-xs text-[#64748B]">{step.when}</div>
              </div>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => api.open('fees')} className="h-10 px-4 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer">
          Track fee
        </button>
      </div>
    </div>
  );
}

export function ExamsScreen({ api }: { api: AppApi }) {
  const [tab, setTab] = useState<'Upcoming' | 'Hall tickets' | 'Results'>('Upcoming');
  const locked = api.personaId === 'new';
  return (
    <div>
      <BackBar title="Examinations" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="flex gap-1">
          {(['Upcoming', 'Hall tickets', 'Results'] as const).map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`h-8 px-3 rounded-md text-xs font-semibold cursor-pointer ${tab === item ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'}`}>
              {item}
            </button>
          ))}
        </div>
        {locked ? (
          <p className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3">Examination services open after university registration.</p>
        ) : tab === 'Results' ? (
          <button type="button" onClick={() => api.open('results')} className="w-full text-left border border-[#E2E8F0] rounded-xl p-3 cursor-pointer">
            <div className="text-sm font-semibold text-[#0F294A]">Semester I result</div>
            <p className="text-xs text-[#64748B] mt-1">SGPA 8.56 · Open the analytics view</p>
          </button>
        ) : (
          <article className="border border-[#E2E8F0] rounded-xl p-3 space-y-2">
            <div className="text-sm font-semibold text-[#0F294A]">{tab === 'Hall tickets' ? 'Winter hall ticket' : 'Semester II examination'}</div>
            <p className="text-xs text-[#64748B]">15 Dec 2026 · 09:00 AM · Government Science & Arts Constituent College</p>
            <button
              type="button"
              onClick={() => api.notify(tab === 'Hall tickets' ? 'Hall ticket marked for download. Printing is simulated.' : 'Examination form saved. Fee check is simulated.')}
              className="h-10 px-4 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer"
            >
              {tab === 'Hall tickets' ? 'Download hall ticket' : 'Open exam form'}
            </button>
          </article>
        )}
        {!locked && (
          <div className="grid grid-cols-3 gap-2 text-xs">
            {['Exam forms', 'Backlogs', 'Revaluation'].map((item) => (
              <button key={item} type="button" onClick={() => api.notify(`${item} desk opened in this prototype. No form was filed.`)} className="h-14 rounded-lg border border-[#E2E8F0] font-semibold text-[#0F294A] cursor-pointer">
                {item}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ResultsScreen({ api }: { api: AppApi }) {
  const locked = api.personaId === 'new';
  return (
    <div>
      <BackBar title="Results" onBack={api.back} />
      <div className="p-4 space-y-4">
        {locked ? (
          <p className="text-xs text-[#475569]">Results appear after the first registered semester.</p>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <Ring value={86} />
              <div>
                <div className="text-2xl font-semibold text-[#0F294A] font-mono">8.56</div>
                <div className="text-xs text-[#64748B]">SGPA · Rank 15 in the college list</div>
              </div>
            </div>
            <div className="space-y-2">
              {SUBJECTS.map((subject) => (
                <div key={subject.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#0F294A]">{subject.name}</span>
                    <span className="font-mono">{subject.score}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E2E8F0]">
                    <div className="h-1.5 rounded-full bg-[#C2571A]" style={{ width: `${subject.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function FeesScreen({ api }: { api: AppApi }) {
  const plan = feePlan(api.personaId);
  const pending = api.feeSettled ? 0 : plan.pending;
  const paid = plan.paid + (api.feeSettled ? plan.pending : 0);
  return (
    <div>
      <BackBar title="My Fees" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            ['Total', plan.total],
            ['Paid', paid],
            ['Pending', pending],
          ].map(([label, amount]) => (
            <div key={String(label)} className="rounded-lg border border-[#E2E8F0] p-2">
              <div className="text-[10px] text-[#64748B]">{label}</div>
              <div className="text-xs font-semibold text-[#0F294A] font-mono">INR {Number(amount).toLocaleString('en-IN')}</div>
            </div>
          ))}
        </div>
        <div className="text-xs text-[#475569]">Purpose: {plan.purpose}. Gateway confirmation is simulated.</div>
        {plan.history.map((row) => (
          <div key={row.id} className="flex justify-between text-xs border border-[#E2E8F0] rounded-lg px-3 py-2">
            <span>{row.label}<br /><span className="text-[#64748B]">{row.when}</span></span>
            <span className="font-mono text-[#15803D]">INR {row.amount.toLocaleString('en-IN')}</span>
          </div>
        ))}
        <button
          type="button"
          disabled={pending === 0}
          onClick={() => {
            api.settleFee();
            api.notify(`${plan.purpose} of INR ${pending.toLocaleString('en-IN')} marked settled. No payment gateway was called.`);
          }}
          className="w-full h-11 rounded-lg bg-[#0F294A] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
        >
          {pending === 0 ? 'Nothing pending' : 'Pay now'}
        </button>
      </div>
    </div>
  );
}

export function VaultScreen({ api }: { api: AppApi }) {
  const [tab, setTab] = useState<keyof typeof DOCUMENTS>('Academic');
  return (
    <div>
      <BackBar title="My Documents" onBack={api.back} />
      <div className="p-4 space-y-3">
        <p className="text-xs text-[#64748B]">DigiLocker fetch is simulated from the linked student record.</p>
        <div className="flex gap-1">
          {(Object.keys(DOCUMENTS) as (keyof typeof DOCUMENTS)[]).map((item) => (
            <button key={item} type="button" onClick={() => setTab(item)} className={`h-8 px-3 rounded-md text-xs font-semibold cursor-pointer ${tab === item ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'}`}>
              {item}
            </button>
          ))}
        </div>
        {DOCUMENTS[tab].map((doc) => (
          <button
            key={doc}
            type="button"
            onClick={() => api.notify(`${doc} marked downloaded. The file is not generated in this prototype.`)}
            className="w-full flex items-center justify-between border border-[#E2E8F0] rounded-lg px-3 py-3 text-left cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-sm text-[#0F294A]"><FileText className="w-4 h-4 text-[#C2571A]" />{doc}</span>
            <Download className="w-4 h-4 text-[#64748B]" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ScholarshipScreen({ api }: { api: AppApi }) {
  const [open, setOpen] = useState(false);
  const approved = api.personaId === 'alumni' ? 0 : 50000;
  return (
    <div>
      <BackBar title="Scholarships" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="rounded-xl bg-[#F0FDF4] border border-[#86EFAC] p-4">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#14532D]">
            <BadgeCheck className="w-4 h-4" />
            {approved ? `Approved INR ${approved.toLocaleString('en-IN')}` : 'No active scholarship'}
          </div>
          <p className="text-xs text-[#166534] mt-1">State post-matric merit award. Release status is a demonstration ledger.</p>
        </div>
        {approved > 0 && (
          <ul className="text-xs space-y-2">
            <li className="flex justify-between"><span>Instalment 1</span><span className="text-[#15803D]">Released</span></li>
            <li className="flex justify-between"><span>Instalment 2</span><span className="text-[#15803D]">Released</span></li>
            <li className="flex justify-between"><span>Instalment 3</span><span className="text-[#C2571A]">Pending</span></li>
          </ul>
        )}
        <button type="button" onClick={() => setOpen((value) => !value)} className="h-10 px-4 rounded-lg border border-[#0F294A] text-xs font-semibold text-[#0F294A] cursor-pointer">
          {open ? 'Hide details' : 'View details'}
        </button>
        {open && <p className="text-xs text-[#475569]">Award code STATE-POST-MATRIC. Instalment 3 waits for attendance confirmation above 75%.</p>}
      </div>
    </div>
  );
}

export function GrievanceScreen({ api }: { api: AppApi }) {
  const [category, setCategory] = useState('Examination');
  const [priority, setPriority] = useState('High');
  const [text, setText] = useState('');
  return (
    <div>
      <BackBar title="Raise Grievance" onBack={api.back} />
      <form
        className="p-4 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim().length < 8) {
            api.notify('Describe the issue in a sentence before submitting.');
            return;
          }
          api.addTicket(category, priority);
          setText('');
          api.notify('Ticket filed on this device. No helpdesk message was sent.');
        }}
      >
        <label className="block text-xs font-semibold">
          Category
          <select className="field mt-1" value={category} onChange={(event) => setCategory(event.target.value)}>
            <option>Examination</option>
            <option>Admission</option>
            <option>Fees</option>
            <option>Certificate</option>
          </select>
        </label>
        <label className="block text-xs font-semibold">
          Priority
          <select className="field mt-1" value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </label>
        <label className="block text-xs font-semibold">
          Description
          <textarea className="field mt-1" value={text} onChange={(event) => setText(event.target.value)} placeholder="Describe the issue" />
        </label>
        <button type="button" onClick={() => api.notify('Attachment picker is simulated. No file was stored.')} className="h-10 px-3 rounded-lg border border-[#CBD5E1] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer">
          <Paperclip className="w-3.5 h-3.5" /> Choose file
        </button>
        <button type="submit" className="w-full h-11 rounded-lg bg-[#0F294A] text-white text-sm font-semibold cursor-pointer">Submit ticket</button>
        {api.tickets.length > 0 && (
          <ul className="text-xs space-y-1">
            {api.tickets.map((ticket) => (
              <li key={ticket.id} className="font-mono text-[#0F294A]">{ticket.id} · {ticket.category} · {ticket.priority}</li>
            ))}
          </ul>
        )}
      </form>
    </div>
  );
}

export function InboxScreen({ api }: { api: AppApi }) {
  const [filter, setFilter] = useState('All');
  const rows = NOTICES.filter((item) => filter === 'All' || item.tag === filter);
  const unread = NOTICES.filter((item) => !api.readIds.includes(item.id)).length;
  return (
    <div>
      <BackBar title="Notifications" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex gap-1">
            {['All', 'Academic', 'Fees', 'Scholarship'].map((item) => (
              <button key={item} type="button" onClick={() => setFilter(item)} className={`h-8 px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${filter === item ? 'bg-[#0F294A] text-white' : 'bg-[#F1F5F9] text-[#475569]'}`}>
                {item}{item === 'All' ? ` (${unread})` : ''}
              </button>
            ))}
          </div>
        </div>
        <button type="button" onClick={api.markAllRead} className="text-xs font-semibold text-[#0F294A] underline cursor-pointer">Mark all as read</button>
        {rows.map((item) => {
          const read = api.readIds.includes(item.id);
          return (
            <button key={item.id} type="button" onClick={() => api.markRead(item.id)} className={`w-full text-left rounded-xl border px-3 py-3 cursor-pointer ${read ? 'border-[#E2E8F0] bg-white' : 'border-[#F3D2BC] bg-[#FDF3EC]'}`}>
              <div className="text-[10px] font-semibold text-[#C2571A]">{item.tag} · {item.when}</div>
              <div className="text-sm font-semibold text-[#0F294A]">{item.title}</div>
              <p className="text-xs text-[#475569] mt-1">{item.body}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CertificatesScreen({ api }: { api: AppApi }) {
  return (
    <div>
      <BackBar title="Apply Certificate" onBack={api.back} />
      <div className="p-4 space-y-2">
        {CERTIFICATES.map((name) => {
          const asked = api.requestedCerts.includes(name);
          const blocked = api.personaId === 'new' && name === 'Degree Certificate';
          return (
            <div key={name} className="flex items-center justify-between border border-[#E2E8F0] rounded-lg px-3 py-3">
              <div>
                <div className="text-sm font-semibold text-[#0F294A]">{name}</div>
                <div className="text-[11px] text-[#64748B]">{asked ? 'Requested in this session' : blocked ? 'Available after graduation' : 'Ready to request'}</div>
              </div>
              <button
                type="button"
                disabled={asked || blocked}
                onClick={() => {
                  api.requestCert(name);
                  api.notify(`${name} request saved. Issuance is simulated.`);
                }}
                className="h-8 px-3 rounded-md bg-[#0F294A] text-white text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
              >
                {asked ? 'Requested' : 'Apply'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ConvocationScreen({ api }: { api: AppApi }) {
  const checks = [
    { id: 'eligibility', label: 'Eligibility confirmed' },
    { id: 'fee', label: 'Convocation fee settled' },
    { id: 'invite', label: 'Invitation available' },
  ];
  const [on, setOn] = useState<Record<string, boolean>>({
    eligibility: api.personaId !== 'new',
    fee: api.personaId === 'graduating' || api.personaId === 'alumni' || api.feeSettled,
    invite: api.personaId === 'alumni',
  });
  const ready = api.personaId === 'graduating' || api.personaId === 'alumni';
  return (
    <div>
      <BackBar title="Convocation" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="rounded-xl bg-[#0F294A] text-white p-4">
          <GraduationCap className="w-5 h-5 text-[#E8A06A]" />
          <div className="mt-2 text-lg font-semibold">Convocation 2027</div>
          <p className="text-xs text-white/75 mt-1">Utkal University degree ceremony. Registration here is simulated.</p>
        </div>
        {checks.map((item) => (
          <label key={item.id} className="flex items-center gap-2 text-sm text-[#0F294A]">
            <input type="checkbox" checked={on[item.id]} onChange={() => setOn((prev) => ({ ...prev, [item.id]: !prev[item.id] }))} />
            {item.label}
          </label>
        ))}
        <button
          type="button"
          disabled={!ready || api.convocationOn}
          onClick={() => {
            api.setConvocationOn(true);
            api.notify(api.personaId === 'alumni' ? 'Alumni convocation record confirmed.' : 'Convocation registration saved for this session.');
          }}
          className="w-full h-11 rounded-lg bg-[#C2571A] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
        >
          {api.convocationOn ? 'Registration saved' : ready ? 'Apply for convocation' : 'Opens in the final year'}
        </button>
        <button type="button" onClick={() => api.open('tracker')} className="text-xs font-semibold text-[#0F294A] underline cursor-pointer">Track status</button>
      </div>
    </div>
  );
}

export function ProfileScreen({ api }: { api: AppApi }) {
  const person = personaOf(api);
  const rows: { label: string; screen: ScreenId }[] = [
    { label: 'Personal information', screen: 'id' },
    { label: 'Academic details', screen: 'results' },
    { label: 'IDs and rankings', screen: 'id' },
    { label: 'Security settings', screen: 'help' },
    { label: 'App settings', screen: 'services' },
  ];
  return (
    <div>
      <BackBar title="My Profile" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <img src={api.photo} alt="" className="h-14 w-14 rounded-full object-cover" />
          <div>
            <div className="text-sm font-semibold text-[#0F294A]">{person.name}</div>
            <div className="text-xs font-mono text-[#64748B]">{person.prn}</div>
            <div className="text-xs text-[#475569]">{person.audience}</div>
          </div>
        </div>
        {rows.map((row) => (
          <button key={row.label} type="button" onClick={() => api.open(row.screen)} className="w-full flex items-center justify-between border border-[#E2E8F0] rounded-lg px-3 py-3 text-sm text-[#0F294A] cursor-pointer">
            {row.label}
            <ChevronRight className="w-4 h-4 text-[#94A3B8]" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ServicesScreen({ api }: { api: AppApi }) {
  const mine = SERVICES.filter((item) => item.personas.includes(api.personaId));
  const rest = SERVICES.filter((item) => !item.personas.includes(api.personaId));
  return (
    <div className="p-4 space-y-4">
      <div>
        <h1 className="text-base font-semibold text-[#0F294A]">Student services</h1>
        <p className="text-xs text-[#64748B] mt-1">{personaOf(api).focus}</p>
      </div>
      <ServiceGrid title="For this journey" items={mine} api={api} />
      <ServiceGrid title="All services" items={rest} api={api} />
    </div>
  );
}

function ServiceGrid({ title, items, api }: { title: string; items: typeof SERVICES; api: AppApi }) {
  if (items.length === 0) return null;
  return (
    <section>
      <h2 className="text-xs font-semibold text-[#475569] mb-2">{title}</h2>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <button key={item.id} type="button" onClick={() => api.open(item.id)} className="text-left rounded-xl border border-[#E2E8F0] bg-white p-3 cursor-pointer">
            <div className="text-sm font-semibold text-[#0F294A]">{item.title}</div>
            <div className="text-[11px] text-[#64748B] mt-0.5">{item.detail}</div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function CourseScreen({ api }: { api: AppApi }) {
  const college = COLLEGES.find((item) => item.id === api.collegeId) ?? COLLEGES[0];
  const [open, setOpen] = useState(false);
  const syllabus = useMemo(() => ['Programming fundamentals', 'Data structures', 'Database systems', 'Computer networks'], []);
  return (
    <div>
      <BackBar title="Course Details" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="rounded-xl border border-[#E2E8F0] overflow-hidden">
          <div className="h-20 bg-[#0F294A]" />
          <div className="p-3">
            <div className="text-sm font-semibold text-[#0F294A]">{college.programme}</div>
            <p className="text-xs text-[#64748B] mt-1">{college.name}</p>
            <p className="text-xs text-[#475569] mt-2">{college.years} · {college.seats} seats · {college.eligibility}</p>
          </div>
        </div>
        <button type="button" onClick={() => setOpen((value) => !value)} className="w-full h-10 rounded-lg bg-[#0F294A] text-white text-xs font-semibold cursor-pointer inline-flex items-center justify-center gap-2">
          <BookOpen className="w-4 h-4" /> {open ? 'Hide syllabus' : 'View syllabus'}
        </button>
        {open && (
          <ul className="text-xs text-[#0F294A] space-y-1 list-disc pl-4">
            {syllabus.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
        <button type="button" onClick={() => api.open('apply')} className="w-full h-10 rounded-lg border border-[#C2571A] text-[#C2571A] text-xs font-semibold cursor-pointer">
          Continue application
        </button>
      </div>
    </div>
  );
}

export function HelpScreen({ api }: { api: AppApi }) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [message, setMessage] = useState('');
  const [chat, setChat] = useState<{ from: 'desk' | 'you'; text: string }[]>([
    { from: 'desk', text: 'Helpdesk is simulated. Ask about fees, documents, or merit.' },
  ]);
  const faqs = [
    ['How do I pay a fee?', 'Use Fee Management. Pay now settles the pending line on this device only.'],
    ['Where is my hall ticket?', 'Existing students open Examination Hub and choose Hall tickets.'],
    ['How is a degree verified?', 'Alumni open Digital ID and tap Verify. The match is simulated against APAAR.'],
  ];
  return (
    <div>
      <BackBar title="Help & Support" onBack={api.back} />
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F294A]">
          <LifeBuoy className="w-4 h-4 text-[#C2571A]" /> Support desk
        </div>
        {faqs.map(([q, a], index) => (
          <button key={q} type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)} className="w-full text-left border border-[#E2E8F0] rounded-lg px-3 py-2 cursor-pointer">
            <div className="text-sm font-semibold text-[#0F294A]">{q}</div>
            {openFaq === index && <p className="text-xs text-[#475569] mt-1">{a}</p>}
          </button>
        ))}
        <div className="rounded-xl border border-[#E2E8F0] p-3 space-y-2">
          {chat.map((line, index) => (
            <p key={index} className={`text-xs ${line.from === 'you' ? 'text-[#0F294A] text-right' : 'text-[#475569]'}`}>{line.text}</p>
          ))}
          <div className="flex gap-2">
            <input className="field" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Type a message" />
            <button
              type="button"
              aria-label="Send"
              onClick={() => {
                const text = message.trim();
                if (!text) return;
                setChat((prev) => [...prev, { from: 'you', text }, { from: 'desk', text: 'Noted. A counsellor will not receive this message in the prototype.' }]);
                setMessage('');
              }}
              className="h-10 w-10 rounded-lg bg-[#0F294A] text-white grid place-items-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => api.notify('Calling +91 651 221 1400 is simulated.')} className="h-10 rounded-lg border border-[#CBD5E1] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
            <Phone className="w-3.5 h-3.5" /> Call us
          </button>
          <button type="button" onClick={() => api.open('grievance')} className="h-10 rounded-lg border border-[#CBD5E1] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
            <MessageCircle className="w-3.5 h-3.5" /> Raise a ticket
          </button>
        </div>
        <button type="button" onClick={() => api.notify('Feedback noted. It stays on this device.')} className="text-xs font-semibold text-[#0F294A] underline cursor-pointer">
          App feedback
        </button>
      </div>
    </div>
  );
}
