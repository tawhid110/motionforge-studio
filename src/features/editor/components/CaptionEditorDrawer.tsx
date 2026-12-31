import { Download, Plus, Trash2, Upload, Wand2, X } from 'lucide-react';
import { useRef } from 'react';
import {
  exportCaptionsToSrt,
  exportCaptionsToVtt,
  generateCaptionsFromSceneNarrations,
  parseSubtitles,
} from '../../../shared/captions/subtitleParser';
import { useStudioStore } from '../../../shared/store/studioStore';

interface CaptionEditorDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function CaptionEditorDrawer({ open, onClose }: CaptionEditorDrawerProps) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const setCaptions = useStudioStore((s) => s.setCaptions);
  const updateCaptionStyle = useStudioStore((s) => s.updateCaptionStyle);
  const pushNotice = useStudioStore((s) => s.pushNotice);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open || !project) return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSubtitles(text);
    if (parsed.length === 0) {
      pushNotice('error', 'No valid SRT or VTT subtitle cues found in the selected file.');
    } else {
      setCaptions(parsed);
      pushNotice('success', `Imported ${parsed.length} caption cues from ${file.name}.`);
    }
    e.target.value = '';
  };

  const handleGenerateFromNarration = () => {
    const cues = generateCaptionsFromSceneNarrations(project.scenes);
    if (cues.length === 0) {
      pushNotice('info', 'Add narration text to your scenes first to generate timed captions.');
      return;
    }
    setCaptions(cues);
    pushNotice('success', `Generated ${cues.length} timed captions from scene narration text.`);
  };

  const downloadSubtitleFile = (format: 'srt' | 'vtt') => {
    const content = format === 'srt' ? exportCaptionsToSrt(project.captions) : exportCaptionsToVtt(project.captions);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/\s+/g, '_')}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const addManualCue = () => {
    const lastEnd = project.captions.length > 0 ? project.captions[project.captions.length - 1].end : 0;
    const start = Number(lastEnd.toFixed(2));
    const end = Number(Math.min(project.duration, start + 2.5).toFixed(2));
    setCaptions([
      ...project.captions,
      { id: `cap_${Date.now()}`, start, end: Math.max(start + 0.5, end), text: 'New caption text' },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
      <div className="w-full max-w-lg bg-[#14171d] border-l border-[#282e3b] h-full flex flex-col">
        <div className="px-4 py-3 border-b border-[#252b38] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#f1f5f9]">Caption &amp; Subtitle Editor</h2>
            <p className="text-xs text-[#8b93a5]">Manual editing, SRT/VTT import, narration sync, and burn-in styling</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close caption editor"
            className="p-1.5 rounded text-[#9aa3b5] hover:text-white hover:bg-[#1f2532]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Actions Bar */}
        <div className="px-4 py-2.5 border-b border-[#222835] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addManualCue}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#222836] hover:bg-[#2c3447] text-xs text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add Cue
          </button>
          <button
            type="button"
            onClick={handleGenerateFromNarration}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1d2d4a] hover:bg-[#24395e] text-xs text-[#93c5fd]"
          >
            <Wand2 className="w-3.5 h-3.5" /> Sync from Narration
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1c212c] hover:bg-[#252c3b] text-xs text-[#cbd5e1]"
          >
            <Upload className="w-3.5 h-3.5" /> Import SRT/VTT
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => downloadSubtitleFile('srt')}
            disabled={project.captions.length === 0}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-[#1c212c] hover:bg-[#252c3b] text-xs text-[#cbd5e1] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> SRT
          </button>
          <button
            type="button"
            onClick={() => downloadSubtitleFile('vtt')}
            disabled={project.captions.length === 0}
            className="flex items-center gap-1 px-2 py-1.5 rounded bg-[#1c212c] hover:bg-[#252c3b] text-xs text-[#cbd5e1] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> VTT
          </button>
        </div>

        {/* Caption Style Settings */}
        <div className="px-4 py-3 border-b border-[#222835] bg-[#11141a] space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 font-medium text-[#e6e9f0]">
              <input
                type="checkbox"
                checked={project.captionStyle.enabled}
                onChange={(e) => updateCaptionStyle({ enabled: e.target.checked })}
              />
              Display &amp; Burn-In Subtitles
            </label>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-[11px] text-[#8b93a5]">
                Color
                <input
                  type="color"
                  value={project.captionStyle.color}
                  onChange={(e) => updateCaptionStyle({ color: e.target.value })}
                  className="w-5 h-5 bg-transparent cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-[#8b93a5]">
                Bg
                <input
                  type="color"
                  value={project.captionStyle.backgroundColor}
                  onChange={(e) => updateCaptionStyle({ backgroundColor: e.target.value })}
                  className="w-5 h-5 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-0.5">
              <span className="text-[11px] text-[#8b93a5]">Position</span>
              <select
                value={project.captionStyle.position}
                onChange={(e) => updateCaptionStyle({ position: e.target.value as 'bottom' | 'center' | 'top' })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
              >
                <option value="bottom">Bottom</option>
                <option value="center">Center</option>
                <option value="top">Top</option>
              </select>
            </label>
            <label className="space-y-0.5">
              <span className="text-[11px] text-[#8b93a5]">Align</span>
              <select
                value={project.captionStyle.textAlign}
                onChange={(e) => updateCaptionStyle({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>
            <label className="space-y-0.5">
              <span className="text-[11px] text-[#8b93a5]">Font Size</span>
              <input
                type="number"
                min={18}
                max={72}
                value={project.captionStyle.fontSize}
                onChange={(e) => updateCaptionStyle({ fontSize: Number(e.target.value) || 34 })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
        </div>

        {/* Cue List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {project.captions.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#8b93a5]">
              No captions yet. Click &ldquo;Add Cue&rdquo;, &ldquo;Sync from Narration&rdquo;, or import an SRT/VTT file.
            </div>
          ) : (
            project.captions.map((cue) => (
              <div key={cue.id} className="p-2.5 rounded bg-[#181c24] border border-[#252b38] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <input
                      type="number"
                      step={0.1}
                      min={0}
                      value={cue.start}
                      aria-label="Caption start seconds"
                      onChange={(e) =>
                        setCaptions(
                          project.captions.map((c) =>
                            c.id === cue.id ? { ...c, start: Math.max(0, Number(e.target.value) || 0) } : c,
                          ),
                        )
                      }
                      className="w-20 bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-0.5 font-mono text-xs"
                    />
                    <span className="text-[#64748b]">→</span>
                    <input
                      type="number"
                      step={0.1}
                      min={0.1}
                      value={cue.end}
                      aria-label="Caption end seconds"
                      onChange={(e) =>
                        setCaptions(
                          project.captions.map((c) =>
                            c.id === cue.id ? { ...c, end: Math.max(c.start + 0.2, Number(e.target.value) || 1) } : c,
                          ),
                        )
                      }
                      className="w-20 bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-0.5 font-mono text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCaptions(project.captions.filter((c) => c.id !== cue.id))}
                    aria-label="Delete caption cue"
                    className="p-1 text-[#8b93a5] hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={cue.text}
                  onChange={(e) =>
                    setCaptions(
                      project.captions.map((c) => (c.id === cue.id ? { ...c, text: e.target.value } : c)),
                    )
                  }
                  className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs text-[#f1f5f9]"
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
