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
    <div className="fixed inset-0 z-50 bg-black/65 flex justify-end">
      <div className="w-full max-w-lg bg-[#16201B] border-l border-[#26362E] h-full flex flex-col">
        <div className="px-4 py-3.5 border-b border-[#26362E] flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#EEF3EF]">Captions &amp; Subtitles</h2>
            <p className="text-[13px] text-[#9BB0A5]">Manual cues, SRT/VTT import, narration sync &amp; styling</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close caption editor"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-[#26362E] flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addManualCue}
            className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" /> Add Cue
          </button>
          <button
            type="button"
            onClick={handleGenerateFromNarration}
            className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl bg-[#1E2B24] hover:bg-[#26362E] border border-[#26362E] text-[13px] text-[#8FBF9F] transition active:scale-[0.98]"
          >
            <Wand2 className="w-4 h-4" /> Sync Narration
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] flex items-center gap-1.5 px-3 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] text-[#EEF3EF]"
          >
            <Upload className="w-4 h-4" /> Import
          </button>
          <input ref={fileInputRef} type="file" accept=".srt,.vtt" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => downloadSubtitleFile('srt')}
            disabled={project.captions.length === 0}
            className="min-h-[40px] flex items-center gap-1 px-3 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] text-[#EEF3EF] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> SRT
          </button>
          <button
            type="button"
            onClick={() => downloadSubtitleFile('vtt')}
            disabled={project.captions.length === 0}
            className="min-h-[40px] flex items-center gap-1 px-3 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] text-[#EEF3EF] disabled:opacity-40"
          >
            <Download className="w-3.5 h-3.5" /> VTT
          </button>
        </div>

        <div className="px-4 py-3 border-b border-[#26362E] bg-[#0E1512] space-y-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-2 font-medium text-[#EEF3EF]">
              <input
                type="checkbox"
                checked={project.captionStyle.enabled}
                onChange={(e) => updateCaptionStyle({ enabled: e.target.checked })}
                className="accent-[#8FBF9F]"
              />
              Display &amp; Burn-In Subtitles
            </label>
            <div className="flex items-center gap-2.5">
              <label className="flex items-center gap-1 text-[13px] text-[#9BB0A5]">
                Color
                <input
                  type="color"
                  value={project.captionStyle.color}
                  onChange={(e) => updateCaptionStyle({ color: e.target.value })}
                  className="w-6 h-6 bg-transparent cursor-pointer"
                />
              </label>
              <label className="flex items-center gap-1 text-[13px] text-[#9BB0A5]">
                Bg
                <input
                  type="color"
                  value={project.captionStyle.backgroundColor}
                  onChange={(e) => updateCaptionStyle({ backgroundColor: e.target.value })}
                  className="w-6 h-6 bg-transparent cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Position</span>
              <select
                value={project.captionStyle.position}
                onChange={(e) => updateCaptionStyle({ position: e.target.value as 'bottom' | 'center' | 'top' })}
                className="w-full min-h-[38px] bg-[#16201B] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF]"
              >
                <option value="bottom">Bottom</option>
                <option value="center">Center</option>
                <option value="top">Top</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Align</span>
              <select
                value={project.captionStyle.textAlign}
                onChange={(e) => updateCaptionStyle({ textAlign: e.target.value as 'left' | 'center' | 'right' })}
                className="w-full min-h-[38px] bg-[#16201B] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF]"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Size</span>
              <input
                type="number"
                min={18}
                max={72}
                value={project.captionStyle.fontSize}
                onChange={(e) => updateCaptionStyle({ fontSize: Number(e.target.value) || 34 })}
                className="w-full min-h-[38px] bg-[#16201B] border border-[#26362E] rounded-xl px-2 font-mono text-[13px] text-[#EEF3EF]"
              />
            </label>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {project.captions.length === 0 ? (
            <div className="text-center py-10 text-[13px] text-[#9BB0A5]">
              No captions yet. Tap &ldquo;Add Cue&rdquo;, &ldquo;Sync Narration&rdquo;, or import SRT/VTT.
            </div>
          ) : (
            project.captions.map((cue) => (
              <div key={cue.id} className="p-3 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px]">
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
                      className="w-20 min-h-[36px] bg-[#16201B] border border-[#26362E] rounded-lg px-2 font-mono text-[13px] text-[#EEF3EF]"
                    />
                    <span className="text-[#9BB0A5]">→</span>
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
                      className="w-20 min-h-[36px] bg-[#16201B] border border-[#26362E] rounded-lg px-2 font-mono text-[13px] text-[#EEF3EF]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setCaptions(project.captions.filter((c) => c.id !== cue.id))}
                    aria-label="Delete caption cue"
                    className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717]"
                  >
                    <Trash2 className="w-4 h-4" />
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
                  className="w-full bg-[#16201B] border border-[#26362E] rounded-xl px-3 py-2 text-[13px] text-[#EEF3EF]"
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
