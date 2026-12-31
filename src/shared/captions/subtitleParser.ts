import type { CaptionCue, Scene } from '../types/project';

function parseTimestamp(raw: string): number | null {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length < 2 || parts.length > 3) return null;
  let hours = 0;
  let minutes = 0;
  let seconds = 0;
  if (parts.length === 3) {
    hours = Number(parts[0]);
    minutes = Number(parts[1]);
    seconds = Number(parts[2]);
  } else {
    minutes = Number(parts[0]);
    seconds = Number(parts[1]);
  }
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || !Number.isFinite(seconds)) {
    return null;
  }
  return Math.max(0, hours * 3600 + minutes * 60 + seconds);
}

export function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function formatVttTimestamp(seconds: number): string {
  return formatSrtTimestamp(seconds).replace(',', '.');
}

/**
 * Parses SRT or WebVTT subtitle files into validated CaptionCue entries.
 */
export function parseSubtitles(content: string): CaptionCue[] {
  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];

  const blocks = normalized
    .replace(/^WEBVTT[^\n]*\n*/i, '')
    .split(/\n{2,}/);

  const cues: CaptionCue[] = [];
  let index = 1;

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;

    let timeLineIdx = lines.findIndex((line) => line.includes('-->'));
    if (timeLineIdx === -1) continue;

    const [startRaw, endRawWithSettings] = lines[timeLineIdx].split('-->');
    if (!startRaw || !endRawWithSettings) continue;
    const endRaw = endRawWithSettings.trim().split(/\s+/)[0];

    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw);
    if (start === null || end === null || end <= start) continue;

    const text = lines
      .slice(timeLineIdx + 1)
      .join(' ')
      .replace(/<[^>]+>/g, '')
      .trim();

    if (!text) continue;
    cues.push({
      id: `cap_${Date.now()}_${index++}`,
      start: Number(start.toFixed(3)),
      end: Number(end.toFixed(3)),
      text,
    });
  }

  return cues.sort((a, b) => a.start - b.start);
}

export function exportCaptionsToSrt(cues: CaptionCue[]): string {
  return [...cues]
    .sort((a, b) => a.start - b.start)
    .map(
      (cue, idx) =>
        `${idx + 1}\n${formatSrtTimestamp(cue.start)} --> ${formatSrtTimestamp(cue.end)}\n${cue.text}`,
    )
    .join('\n\n');
}

export function exportCaptionsToVtt(cues: CaptionCue[]): string {
  const body = [...cues]
    .sort((a, b) => a.start - b.start)
    .map((cue) => `${formatVttTimestamp(cue.start)} --> ${formatVttTimestamp(cue.end)}\n${cue.text}`)
    .join('\n\n');
  return `WEBVTT\n\n${body}`;
}

/**
 * Generates evenly weighted caption timing directly from each scene's narration text & duration.
 * Does NOT fabricate speech recognition; operates strictly on user/AI-provided narration copy.
 */
export function generateCaptionsFromSceneNarrations(scenes: Scene[]): CaptionCue[] {
  const cues: CaptionCue[] = [];
  let cursor = 0;
  let idx = 1;

  for (const scene of scenes) {
    const narration = (scene.narration ?? '').trim();
    if (narration) {
      const sentences = narration
        .split(/(?<=[.!?])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);

      const totalChars = sentences.reduce((sum, s) => sum + s.length, 0) || 1;
      let innerOffset = 0.2;
      const usableDuration = Math.max(0.8, scene.duration - 0.4);

      for (const sentence of sentences) {
        const share = (sentence.length / totalChars) * usableDuration;
        const start = cursor + innerOffset;
        const end = Math.min(cursor + scene.duration - 0.1, start + Math.max(0.8, share));
        cues.push({
          id: `cap_nar_${idx++}`,
          start: Number(start.toFixed(2)),
          end: Number(end.toFixed(2)),
          text: sentence,
        });
        innerOffset += share;
      }
    }
    cursor += scene.duration;
  }

  return cues;
}
