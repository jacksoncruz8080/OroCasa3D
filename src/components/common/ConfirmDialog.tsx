import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'default';
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  onConfirm,
  onCancel,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const backdropDownRef = useRef(false);

  useEffect(() => {
    if (!open) {
      setSubmitting(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const handleConfirmClick = async () => {
    try {
      setSubmitting(true);
      await onConfirm();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onMouseDown={(e) => {
        backdropDownRef.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (backdropDownRef.current && e.target === e.currentTarget && !submitting) {
          onCancel();
        }
        backdropDownRef.current = false;
      }}
    >
      <div className="bg-white rounded-xl max-w-md w-full border border-[#D9D1C5] shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#F7F6F2] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                variant === 'danger'
                  ? 'bg-red-50 text-red-700 border border-red-200/80'
                  : 'bg-[#F7F6F2] text-[#A58A60] border border-[#D9D1C5]'
              }`}
            >
              {variant === 'danger' ? (
                <Trash2 className="w-4 h-4" />
              ) : (
                <AlertTriangle className="w-4 h-4" />
              )}
            </div>
            <h3 id="confirm-dialog-title" className="font-serif text-xl text-[#242424] font-normal">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="p-1 text-[#5A5752] hover:text-[#242424] rounded-full hover:bg-[#F7F6F2] transition-colors cursor-pointer"
            aria-label="Fechar confirmação"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="text-sm text-[#5A5752] leading-relaxed">{message}</p>
        </div>

        <div className="px-6 py-4 bg-[#F7F6F2]/70 border-t border-[#D9D1C5]/40 flex items-center justify-end gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#5A5752] hover:text-[#242424] bg-white border border-[#D9D1C5] rounded transition-colors cursor-pointer disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleConfirmClick}
            className={`px-5 py-2 text-xs uppercase tracking-wider font-medium text-white rounded transition-colors cursor-pointer disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-[#242424] hover:bg-[#A58A60]'
            }`}
          >
            {submitting ? 'Processando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
