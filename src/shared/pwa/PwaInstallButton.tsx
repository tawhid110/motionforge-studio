import { Download } from 'lucide-react';
import { useState } from 'react';
import { usePwaInstall } from './usePwaInstall';

export function PwaInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePwaInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Install MotionForge Studio for offline desktop use"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#18202e] hover:bg-[#222d40] border border-[#2c384e] text-[#cbd5e1] hover:text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-[#38bdf8]" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIosGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#18202e] hover:bg-[#222d40] border border-[#2c384e] text-[#cbd5e1] text-xs font-medium whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 text-[#38bdf8]" />
          <span>Install</span>
        </button>

        {showIosGuide && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <div className="w-full max-w-sm rounded-lg bg-[#14171d] border border-[#2a3140] p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white">Install MotionForge on iOS</h2>
              <p className="text-xs text-[#9aa3b5] leading-relaxed">
                1. Tap the <strong className="text-white">Share</strong> button in Safari.
                <br />
                2. Scroll down and select <strong className="text-white">Add to Home Screen</strong> for full-screen offline access.
              </p>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setShowIosGuide(false)}
                  className="px-3.5 py-1.5 rounded bg-[#222a3a] hover:bg-[#2d374c] text-xs font-medium text-white"
                >
                  Close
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
