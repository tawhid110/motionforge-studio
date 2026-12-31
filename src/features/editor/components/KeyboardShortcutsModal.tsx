import { Keyboard, X } from 'lucide-react';
import { STUDIO_SHORTCUTS_LIST } from '../shortcuts';

interface KeyboardShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        data-testid="shortcuts-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 border-b border-[#26362E] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#8FBF9F]" />
            <h2 id="shortcuts-modal-title" className="text-sm font-semibold text-[#EEF3EF]">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 divide-y divide-[#26362E]">
          {STUDIO_SHORTCUTS_LIST.map((item) => (
            <div
              key={item.label}
              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-[13px]"
            >
              <div>
                <div className="text-[#EEF3EF] font-medium">{item.label}</div>
                <div className="text-[13px] text-[#9BB0A5]">{item.scope}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded-lg bg-[#0E1512] border border-[#26362E] font-mono text-[13px] text-[#EEF3EF]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-[#26362E] bg-[#0E1512] flex items-center justify-between gap-2 text-[13px] text-[#9BB0A5]">
          <span>Press ? anytime to toggle.</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[#0E1512] font-semibold transition active:scale-[0.98]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
