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
        className="w-full max-w-md rounded-lg bg-[#14171d] border border-[#2a3140] overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3 border-b border-[#252b38] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[#38bdf8]" />
            <h2 id="shortcuts-modal-title" className="text-sm font-semibold text-white">
              Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="p-1.5 rounded text-[#8b93a5] hover:text-white hover:bg-[#1f2533]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 divide-y divide-[#1f2533]">
          {STUDIO_SHORTCUTS_LIST.map((item) => (
            <div
              key={item.label}
              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4 text-xs"
            >
              <div>
                <div className="text-[#e6e9f0] font-medium">{item.label}</div>
                <div className="text-[11px] text-[#7c8599]">{item.scope}</div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {item.keys.map((k) => (
                  <kbd
                    key={k}
                    className="px-2 py-0.5 rounded bg-[#0e1014] border border-[#2f384c] font-mono text-[11px] text-[#cbd5e1]"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-2.5 border-t border-[#252b38] bg-[#11141a] flex items-center justify-between text-[11px] text-[#8b93a5]">
          <span>Press ? anytime to toggle this reference.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded bg-[#1d222d] hover:bg-[#262d3c] text-[#e6e9f0] font-medium"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
