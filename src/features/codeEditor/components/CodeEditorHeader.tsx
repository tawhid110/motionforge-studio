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
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#222732] pb-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#f8fafc]">Code &amp; Pseudocode Editor</h1>
        <p className="text-xs text-[#8b93a5] max-w-2xl">
          Author multi-scene 2D &amp; 3D productions 100% locally using MotionForge Pseudocode, sandboxed
          JavaScript/TypeScript, or structured JSON—no external AI keys required.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onLoadActiveProject}
          disabled={!activeProjectAvailable}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] disabled:opacity-40 border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Load Active Project
        </button>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
        >
          <Upload className="w-3.5 h-3.5" />
          Import JSON
        </button>
        <button
          type="button"
          onClick={onExportJsonFile}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a1f29] hover:bg-[#232a38] border border-[#2a3140] text-xs font-medium text-[#e6e9f0]"
        >
          <Download className="w-3.5 h-3.5" />
          Export JSON
        </button>
        <input ref={fileInputRef} type="file" accept=".json" onChange={onImportJsonFile} className="hidden" />
      </div>
    </div>
  );
}
