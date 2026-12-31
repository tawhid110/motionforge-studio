import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { resolveStudioShortcut, stepTimeByFrames } from './shortcuts';

describe('Editor Keyboard Shortcuts & Frame Stepping', () => {
  it('resolves ?, Space, Left/Right, Undo/Redo, Save, and Delete accurately', () => {
    assert.equal(
      resolveStudioShortcut({
        key: 'k',
        ctrlKey: true,
        inInput: false,
        activeSection: 'projects',
        shortcutsModalOpen: false,
      }),
      'toggle_command_palette',
    );
    assert.equal(
      resolveStudioShortcut({
        key: 'k',
        metaKey: true,
        inInput: true,
        activeSection: 'editor',
        shortcutsModalOpen: false,
      }),
      'toggle_command_palette',
    );
    assert.equal(
      resolveStudioShortcut({
        key: 'Escape',
        inInput: false,
        activeSection: 'editor',
        shortcutsModalOpen: false,
        commandPaletteOpen: true,
      }),
      'close_command_palette',
    );
    assert.equal(
      resolveStudioShortcut({ key: '?', shiftKey: true, inInput: false, activeSection: 'projects', shortcutsModalOpen: false }),
      'toggle_shortcuts',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'Escape', inInput: false, activeSection: 'editor', shortcutsModalOpen: true }),
      'close_shortcuts',
    );
    assert.equal(
      resolveStudioShortcut({ key: ' ', code: 'Space', inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'toggle_play',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'ArrowLeft', inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'step_prev_frame',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'ArrowRight', inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'step_next_frame',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'z', ctrlKey: true, inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'undo',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'y', ctrlKey: true, inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'redo',
    );
    assert.equal(
      resolveStudioShortcut({ key: 's', ctrlKey: true, inInput: true, activeSection: 'editor', shortcutsModalOpen: false }),
      'save',
    );
    assert.equal(
      resolveStudioShortcut({ key: 'Delete', inInput: false, activeSection: 'editor', shortcutsModalOpen: false }),
      'delete_selected',
    );
  });

  it('ignores non-save editor shortcuts while typing inside form inputs or outside editor', () => {
    assert.equal(
      resolveStudioShortcut({ key: 'Delete', inInput: true, activeSection: 'editor', shortcutsModalOpen: false }),
      null,
    );
    assert.equal(
      resolveStudioShortcut({ key: '?', inInput: true, activeSection: 'editor', shortcutsModalOpen: false }),
      null,
    );
    assert.equal(
      resolveStudioShortcut({ key: 'ArrowRight', inInput: false, activeSection: 'projects', shortcutsModalOpen: false }),
      null,
    );
  });

  it('steps timeline frames deterministically with boundary clamping', () => {
    assert.equal(stepTimeByFrames(1.0, 30, 1, 10), 1.0333);
    assert.equal(stepTimeByFrames(0.01, 30, -1, 10), 0);
    assert.equal(stepTimeByFrames(9.99, 30, 5, 10), 10);
  });
});
