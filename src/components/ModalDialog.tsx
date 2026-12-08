import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalDialogProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  headerActions?: React.ReactNode;
  footerActions?: React.ReactNode;
  closeLabel?: string;
  children: React.ReactNode;
}

export const ModalDialog: React.FC<ModalDialogProps> = ({
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-2xl',
  headerActions,
  footerActions,
  closeLabel = 'Close',
  children,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#091B33]/65 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[92vh] sm:max-h-[88vh] flex flex-col rounded-t-xl sm:rounded-lg border border-[#CBD5E1] bg-white shadow-2xl overflow-hidden`}
      >
        {/* Modal Header with Prominent Top-Right Close Icon */}
        <div className="no-print flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-[#0F294A] text-white shrink-0">
          <div className="min-w-0">
            <h2 id="modal-dialog-title" className="text-sm sm:text-base font-semibold truncate">
              {title}
            </h2>
            {subtitle && <p className="text-xs text-[#CBD5E1] truncate mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-white"
              aria-label="Close popup"
              title="Close (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain">{children}</div>

        {/* Sticky Bottom Bar with Explicit Close Button */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#0F294A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#EEF4FA] transition-colors cursor-pointer"
          >
            {closeLabel}
          </button>
          {footerActions && <div className="flex flex-wrap items-center gap-2">{footerActions}</div>}
        </div>
      </div>
    </div>
  );
};
