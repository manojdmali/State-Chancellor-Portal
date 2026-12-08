import React, { useState } from 'react';
import { Download, WifiOff, Smartphone } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { ModalDialog } from './ModalDialog';

interface PWAInstallButtonProps {
  label?: string;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  label = 'Install App',
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white text-[#0F294A] hover:bg-[#EEF4FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F294A] ${
          compact ? 'min-h-[36px] px-2.5 py-1.5 text-xs font-medium' : 'min-h-[44px] px-3.5 py-2 text-xs font-semibold'
        }`}
        aria-label={label}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label}</span>
      </button>

      {showGuide && (
        <ModalDialog
          title="Install State Chancellor Portal (PWA)"
          subtitle="Home-screen access with offline-cached notices & slips"
          onClose={() => setShowGuide(false)}
          maxWidthClass="max-w-md"
          closeLabel="Close"
        >
          <div className="p-6 space-y-4 text-sm text-[#334155]">
            <div className="flex items-center gap-2 text-[#0F294A] font-semibold">
              <Smartphone className="w-4 h-4 text-[#C2571A] shrink-0" />
              <span>{isIOS ? 'Install on iPhone / iPad (Safari)' : 'Install on Android / Desktop'}</span>
            </div>
            {isIOS ? (
              <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm">
                <li>Tap the <strong>Share</strong> icon in your Safari toolbar.</li>
                <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                <li>Confirm <strong>Chancellor</strong> to launch in standalone app mode.</li>
              </ol>
            ) : (
              <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm">
                <li>Open your browser address bar or menu (<strong>⋮</strong>).</li>
                <li>Choose <strong>Install State Chancellor Portal</strong> or <strong>Add to Home Screen</strong>.</li>
                <li>Access offline-cached notices, admit cards, and receipts anytime.</li>
              </ol>
            )}
            <p className="text-xs text-[#64748B] pt-3 border-t border-[#E2E8F0]">
              Service worker caching is active for rapid loading on low-bandwidth campus and rural networks.
            </p>
          </div>
        </ModalDialog>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-16 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-md border border-[#B45309] bg-[#FFFBEB] px-3.5 py-2 text-xs font-medium text-[#92400E] shadow-md no-print"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Offline Mode — Viewing cached portal data. Live decision checks require connectivity.</span>
    </div>
  );
};
