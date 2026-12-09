import React, { useState } from 'react';
import { PortalProvider, usePortal } from './context/PortalContext';
import { PublicPortal } from './components/PublicPortal';
import { WorkspaceShell } from './components/WorkspaceShell';
import { AuthModal } from './components/AuthModal';
import { OfflineIndicator } from './components/PWAControls';
import { StudentSuperApp } from './superapp/StudentSuperApp';

const PortalRouter: React.FC = () => {
  const { currentUser, toast } = usePortal();
  const [authModalTab, setAuthModalTab] = useState<'roles' | 'login' | 'register' | 'recovery' | null>(null);
  const [studentApp, setStudentApp] = useState(() => new URLSearchParams(window.location.search).get('app') === 'student');

  function openStudentApp() {
    const url = new URL(window.location.href);
    url.searchParams.set('app', 'student');
    window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    setStudentApp(true);
  }

  function closeStudentApp() {
    const url = new URL(window.location.href);
    url.searchParams.delete('app');
    const search = url.searchParams.toString();
    window.history.replaceState({}, '', `${url.pathname}${search ? `?${search}` : ''}`);
    setStudentApp(false);
  }

  if (studentApp) {
    return <StudentSuperApp onExit={closeStudentApp} />;
  }

  return (
    <>
      {currentUser ? (
        <WorkspaceShell onOpenStudentApp={openStudentApp} />
      ) : (
        <PublicPortal onOpenAuth={(tab = 'roles') => setAuthModalTab(tab)} onOpenStudentApp={openStudentApp} />
      )}

      {authModalTab && (
        <AuthModal initialTab={authModalTab} onClose={() => setAuthModalTab(null)} />
      )}

      {toast && (
        <div
          role="status"
          className={`no-print fixed bottom-16 lg:bottom-5 right-5 z-50 max-w-md rounded-md border px-4 py-3 text-xs font-medium shadow-lg ${
            toast.tone === 'error'
              ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
              : toast.tone === 'warning'
                ? 'bg-[#FFFBEB] border-[#F59E0B] text-[#92400E]'
                : toast.tone === 'info'
                  ? 'bg-[#EEF4FA] border-[#93C5FD] text-[#0F294A]'
                  : 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]'
          }`}
        >
          {toast.text}
        </div>
      )}

      <OfflineIndicator />
    </>
  );
};

export default function App() {
  return (
    <PortalProvider>
      <PortalRouter />
    </PortalProvider>
  );
}
