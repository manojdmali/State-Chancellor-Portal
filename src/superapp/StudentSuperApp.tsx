import React, { useMemo, useState } from 'react';
import { Bell, Home, LayoutGrid, QrCode, User } from 'lucide-react';
import { getDefaultStudentPhoto } from '../utils/studentPhotos';
import {
  PERSONAS,
  SCREEN_GROUPS,
  TAB_SCREEN,
  tabForScreen,
  type PersonaId,
  type ScreenId,
  type TabId,
} from './data';
import {
  ApplyScreen,
  CertificatesScreen,
  CollegesScreen,
  ConvocationScreen,
  CourseScreen,
  CutoffScreen,
  ExamsScreen,
  FeesScreen,
  GrievanceScreen,
  HelpScreen,
  HomeScreen,
  IdScreen,
  InboxScreen,
  ProfileScreen,
  ResultsScreen,
  ScholarshipScreen,
  ServicesScreen,
  TrackerScreen,
  UniversitiesScreen,
  VaultScreen,
  type AppApi,
} from './screens';

const TABS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'services', label: 'Services', icon: LayoutGrid },
  { id: 'id', label: 'QR ID', icon: QrCode },
  { id: 'inbox', label: 'Inbox', icon: Bell },
  { id: 'profile', label: 'Profile', icon: User },
];

export function StudentSuperApp({ onExit }: { onExit: () => void }) {
  const [personaId, setPersonaId] = useState<PersonaId>('enrolled');
  const [screen, setScreen] = useState<ScreenId>('home');
  const [stack, setStack] = useState<ScreenId[]>([]);
  const [tab, setTab] = useState<TabId>('home');
  const [toast, setToast] = useState<string | null>(null);
  const [collegeId, setCollegeId] = useState('COL-001');
  const [universityId, setUniversityId] = useState('ALL');
  const [step, setStep] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [feeSettled, setFeeSettled] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [tickets, setTickets] = useState<{ id: string; category: string; priority: string }[]>([]);
  const [requestedCerts, setRequestedCerts] = useState<string[]>([]);
  const [convocationOn, setConvocationOn] = useState(false);
  const [verified, setVerified] = useState(false);

  const photo = useMemo(() => getDefaultStudentPhoto('STU-2026-001', 'Female'), []);

  function notify(text: string) {
    setToast(text);
    window.setTimeout(() => setToast((current) => (current === text ? null : current)), 2800);
  }

  function open(next: ScreenId) {
    setStack((current) => [...current, screen]);
    setScreen(next);
  }

  function back() {
    setStack((current) => {
      const copy = [...current];
      const previous = copy.pop() ?? 'home';
      setScreen(previous);
      if (previous === 'home' || previous === 'services' || previous === 'id' || previous === 'inbox' || previous === 'profile') {
        setTab(previous);
      }
      return copy;
    });
  }

  function goTab(next: TabId) {
    setStack([]);
    setTab(next);
    setScreen(TAB_SCREEN[next]);
  }

  function jump(next: ScreenId) {
    setStack([]);
    setScreen(next);
    setTab(tabForScreen(next));
  }

  const api: AppApi = {
    personaId,
    photo,
    open,
    back,
    notify,
    collegeId,
    setCollegeId,
    universityId,
    setUniversityId,
    step,
    setStep,
    submitted,
    submitApplication: () => setSubmitted(true),
    feeSettled,
    settleFee: () => setFeeSettled(true),
    readIds,
    markRead: (id) => setReadIds((current) => (current.includes(id) ? current : [...current, id])),
    markAllRead: () => setReadIds(['n1', 'n2', 'n3', 'n4']),
    tickets,
    addTicket: (category, priority) => setTickets((current) => [...current, { id: `GRV-2026-${String(current.length + 1).padStart(4, '0')}`, category, priority }]),
    requestedCerts,
    requestCert: (name) => setRequestedCerts((current) => (current.includes(name) ? current : [...current, name])),
    convocationOn,
    setConvocationOn,
    verified,
    setVerified,
  };

  return (
    <div className="min-h-screen bg-[#E7EDF4] text-[#0F172A]">
      <header className="h-14 px-4 sm:px-6 flex items-center justify-between gap-3 border-b border-[#D5DDE8] bg-white">
        <div>
          <div className="text-sm font-semibold text-[#0F294A]">Student Super App</div>
          <div className="text-[11px] text-[#64748B]">Discover, apply, learn, graduate</div>
        </div>
        <button type="button" onClick={onExit} className="h-9 px-3 rounded-md border border-[#CBD5E1] text-xs font-semibold text-[#0F294A] cursor-pointer">
          Back to portal
        </button>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-4 lg:py-6 grid lg:grid-cols-[280px_minmax(0,1fr)] gap-6 items-start">
        <aside className="bg-white border border-[#E2E8F0] rounded-xl p-3 space-y-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] px-1">Journey</div>
            <div className="mt-2 grid grid-cols-2 lg:grid-cols-1 gap-1">
              {PERSONAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPersonaId(item.id);
                    setFeeSettled(false);
                    setSubmitted(false);
                    setConvocationOn(false);
                    jump('home');
                  }}
                  className={`text-left rounded-lg px-3 py-2 cursor-pointer ${personaId === item.id ? 'bg-[#0F294A] text-white' : 'hover:bg-[#F8FAFC] text-[#0F294A]'}`}
                >
                  <div className="text-xs font-semibold">{item.label}</div>
                  <div className={`text-[11px] mt-0.5 ${personaId === item.id ? 'text-white/75' : 'text-[#64748B]'}`}>{item.audience}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            {SCREEN_GROUPS.map((group) => (
              <div key={group.title}>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B] px-1">{group.title}</div>
                <div className="mt-1">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jump(item.id)}
                      className={`w-full text-left px-2 py-1.5 rounded-md text-xs cursor-pointer ${screen === item.id ? 'bg-[#EEF4FA] text-[#0F294A] font-semibold' : 'text-[#334155] hover:bg-[#F8FAFC]'}`}
                    >
                      <span className="font-mono text-[10px] text-[#64748B] mr-2">{item.n}</span>
                      {item.title}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        <div className="flex justify-center">
          <div className="relative w-full max-w-[400px] h-[min(844px,calc(100vh-120px))] bg-[#F7F8FA] rounded-[28px] border border-[#D5DDE8] shadow-xl overflow-hidden flex flex-col">
            <div className="h-8 bg-[#0F294A] text-white text-[11px] px-4 flex items-center justify-between shrink-0">
              <span>State Chancellor</span>
              <span>{PERSONAS.find((item) => item.id === personaId)?.status}</span>
            </div>
            <div className="flex-1 overflow-y-auto">
              <ScreenView screen={screen} api={api} />
            </div>
            <nav className="h-16 border-t border-[#E2E8F0] bg-white grid grid-cols-5 shrink-0" aria-label="Student app">
              {TABS.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                const center = item.id === 'id';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTab(item.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${active ? 'text-[#0F294A]' : 'text-[#64748B]'}`}
                  >
                    <span className={center ? 'h-9 w-9 -mt-4 rounded-full bg-[#C2571A] text-white grid place-items-center shadow' : ''}>
                      <Icon className="w-4 h-4" />
                    </span>
                    {item.label}
                  </button>
                );
              })}
            </nav>
            {toast && (
              <div role="status" className="absolute left-3 right-3 bottom-20 rounded-lg bg-[#0F294A] text-white text-xs px-3 py-2 shadow-lg">
                {toast}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ScreenView({ screen, api }: { screen: ScreenId; api: AppApi }) {
  switch (screen) {
    case 'home':
      return <HomeScreen api={api} />;
    case 'id':
      return <IdScreen api={api} />;
    case 'apply':
      return <ApplyScreen api={api} />;
    case 'universities':
      return <UniversitiesScreen api={api} />;
    case 'colleges':
      return <CollegesScreen api={api} />;
    case 'cutoffs':
      return <CutoffScreen api={api} />;
    case 'tracker':
      return <TrackerScreen api={api} />;
    case 'exams':
      return <ExamsScreen api={api} />;
    case 'results':
      return <ResultsScreen api={api} />;
    case 'fees':
      return <FeesScreen api={api} />;
    case 'vault':
      return <VaultScreen api={api} />;
    case 'scholarship':
      return <ScholarshipScreen api={api} />;
    case 'grievance':
      return <GrievanceScreen api={api} />;
    case 'inbox':
      return <InboxScreen api={api} />;
    case 'certificates':
      return <CertificatesScreen api={api} />;
    case 'convocation':
      return <ConvocationScreen api={api} />;
    case 'profile':
      return <ProfileScreen api={api} />;
    case 'services':
      return <ServicesScreen api={api} />;
    case 'course':
      return <CourseScreen api={api} />;
    case 'help':
      return <HelpScreen api={api} />;
    default:
      return <HomeScreen api={api} />;
  }
}
