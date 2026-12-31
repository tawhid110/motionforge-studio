import type { AppSection } from '../../shared/types/project';

export type StudioShortcutAction =
  | 'toggle_shortcuts'
  | 'close_shortcuts'
  | 'toggle_command_palette'
  | 'close_command_palette'
  | 'toggle_play'
  | 'step_prev_frame'
  | 'step_next_frame'
  | 'undo'
  | 'redo'
  | 'save'
  | 'delete_selected';

export interface ShortcutKeyInput {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  inInput: boolean;
  activeSection: AppSection;
  shortcutsModalOpen: boolean;
  commandPaletteOpen?: boolean;
}

export interface ShortcutSpec {
  keys: string[];
  label: string;
  scope: string;
}

export const STUDIO_SHORTCUTS_LIST: ShortcutSpec[] = [
  { keys: ['?'], label: 'Toggle keyboard shortcuts overlay', scope: 'Global' },
  { keys: ['Ctrl', 'K'], label: 'Open command palette (Cmd+K on macOS)', scope: 'Global' },
  { keys: ['Space'], label: 'Play / Pause timeline playback', scope: 'Video Editor' },
  { keys: ['←', '→'], label: 'Step backward / forward 1 frame (Shift = 10 frames)', scope: 'Video Editor' },
  { keys: ['Ctrl', 'Z'], label: 'Undo last edit (Cmd+Z on macOS)', scope: 'Global' },
  { keys: ['Ctrl', 'Y'], label: 'Redo edit (Ctrl+Shift+Z / Cmd+Shift+Z)', scope: 'Global' },
  { keys: ['Ctrl', 'S'], label: 'Save active project immediately to IndexedDB', scope: 'Global' },
  { keys: ['Delete'], label: 'Remove currently selected layer or audio clip', scope: 'Video Editor' },
];

/**
 * Pure keyboard shortcut dispatcher.
 * Protects form inputs/textareas/selects from hijacking typing while allowing Ctrl+S and Escape.
 */
export function resolveStudioShortcut(input: ShortcutKeyInput): StudioShortcutAction | null {
  const {
    key,
    code,
    ctrlKey,
    metaKey,
    shiftKey,
    altKey,
    inInput,
    activeSection,
    shortcutsModalOpen,
    commandPaletteOpen,
  } = input;
  const mod = Boolean(ctrlKey || metaKey);
  const lower = key.toLowerCase();

  if (key === 'Escape' && commandPaletteOpen) {
    return 'close_command_palette';
  }

  if (key === 'Escape' && shortcutsModalOpen) {
    return 'close_shortcuts';
  }

  if (mod && lower === 'k' && !altKey) {
    return 'toggle_command_palette';
  }

  if (mod && lower === 's' && !altKey) {
    return 'save';
  }

  if (inInput) {
    return null;
  }

  if ((key === '?' || (shiftKey && key === '/')) && !mod && !altKey) {
    return 'toggle_shortcuts';
  }

  if (mod && lower === 'z' && !shiftKey && !altKey) {
    return 'undo';
  }

  if (mod && !altKey && (lower === 'y' || (shiftKey && lower === 'z'))) {
    return 'redo';
  }

  if (activeSection !== 'editor') {
    return null;
  }

  if ((code === 'Space' || key === ' ') && !mod && !altKey) {
    return 'toggle_play';
  }

  if (key === 'ArrowLeft' && !mod && !altKey) {
    return 'step_prev_frame';
  }

  if (key === 'ArrowRight' && !mod && !altKey) {
    return 'step_next_frame';
  }

  if ((key === 'Delete' || key === 'Backspace') && !mod && !altKey) {
    return 'delete_selected';
  }

  return null;
}

/**
 * Deterministic frame-stepping helper clamped cleanly to [0, duration].
 */
export function stepTimeByFrames(
  currentTimeSec: number,
  fps: number,
  deltaFrames: number,
  durationSec: number,
): number {
  const safeFps = Math.max(1, Number.isFinite(fps) ? fps : 30);
  const safeDur = Math.max(0, Number.isFinite(durationSec) ? durationSec : 0);
  const next = currentTimeSec + deltaFrames / safeFps;
  return Number(Math.max(0, Math.min(safeDur, next)).toFixed(4));
}
