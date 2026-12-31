import { Download } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from './usePwaInstall';

export function PwaInstallButton({ fullWidth = false }: { fullWidth?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePwaInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled) return null;

  const baseClass = `${
    fullWidth ? 'w-full justify-center' : ''
  } flex items-center gap-2 min-h-[44px] px-3.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[#EEF3EF] text-[13px] font-medium transition active:scale-[0.98] whitespace-nowrap shrink-0`;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Install MotionForge Studio for offline use"
        className={baseClass}
      >
        <Download className="w-4 h-4 text-[#8FBF9F]" />
        <span>Install Offline App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIosGuide(true)}
          className={baseClass}
        >
          <Download className="w-4 h-4 text-[#8FBF9F]" />
          <span>Install on iOS</span>
        </button>

        {showIosGuide && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-xl bg-[#16201B] border border-[#26362E] p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#EEF3EF]">Install MotionForge on iOS</h2>
              <p className="text-[13px] text-[#9BB0A5] leading-relaxed">
                1. Tap the <strong className="text-[#EEF3EF]">Share</strong> button in Safari.
                <br />
                2. Select <strong className="text-[#EEF3EF]">Add to Home Screen</strong> for full-screen offline access.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="min-h-[44px] px-4 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
