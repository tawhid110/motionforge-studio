import { Download, RefreshCw, Upload } from 'lucide-react';
import { useRef } from 'react';

interface CodeEditorHeaderProps {
  activeProjectAvailable: boolean;
  onLoadActiveProject: () => void;
  onImportJsonFile: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onExportJsonFile: () => void;
}

export function CodeEditorHeader({
  activeProjectAvailable,
  onLoadActiveProject,
  onImportJsonFile,
  onExportJsonFile,
}: CodeEditorHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#26362E] pb-4">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#EEF3EF]">Code Editor</h1>
        <p className="text-[13px] sm:text-sm text-[#9BB0A5] max-w-2xl">
          Author 2D &amp; 3D scenes locally using MotionForge Pseudocode, sandboxed JS/TS, or structured JSON.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onLoadActiveProject}
          disabled={!activeProjectAvailable}
          className="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] disabled:opacity-40 border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
        >
          <RefreshCw className="w-4 h-4 text-[#8FBF9F]" />
          Load Active
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
        >
          <Upload className="w-4 h-4 text-[#8FBF9F]" />
          Import JSON
        </button>
        <button
          type="button"
          onClick={onExportJsonFile}
          className="min-h-[44px] flex items-center gap-2 px-3.5 rounded-xl bg-[#16201B] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
        >
          <Download className="w-4 h-4 text-[#8FBF9F]" />
          Export JSON
        </button>
        <input ref={fileInputRef} type="file" accept=".json" onChange={onImportJsonFile} className="hidden" />
      </div>
    </div>
  );
}
