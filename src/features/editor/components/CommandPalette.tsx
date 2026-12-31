import { Box, Code2, Download, LayoutTemplate, Search, Type } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import { create3DLayerObject, createTextLayerObject } from '../sceneObjectFactory';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onOpenExportModal: () => void;
}

interface PaletteCommand {
  id: string;
  label: string;
  description: string;
  keywords: string;
  icon: LucideIcon;
  disabled?: boolean;
  run: () => void;
}

export function CommandPalette({ open, onClose, onOpenExportModal }: CommandPaletteProps) {
  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const addObject = useStudioStore((s) => s.addObject);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const activeScene = project?.scenes.find((scene) => scene.id === selectedSceneId) ?? project?.scenes[0];
  const commands: PaletteCommand[] = [
    {
      id: 'add-text',
      label: 'Add text layer',
      description: 'Create a title in the active scene',
      keywords: 'text title typography layer',
      icon: Type,
      disabled: !activeScene,
      run: () => {
        if (!activeScene) {
          pushNotice('error', 'Open a project before adding a text layer.');
          return;
        }
        addObject(
          activeScene.id,
          createTextLayerObject(
            `obj_palette_text_${Date.now()}`,
            activeScene.duration,
            'fade_in',
            'Text Layer',
            'New Text',
          ),
        );
      },
    },
    {
      id: 'add-3d-model',
      label: 'Add 3D model',
      description: 'Add a procedural kinetic sculpture to the active scene',
      keywords: '3d model sculpture object',
      icon: Box,
      disabled: !activeScene,
      run: () => {
        if (!activeScene) {
          pushNotice('error', 'Open a project before adding a 3D model.');
          return;
        }
        addObject(
          activeScene.id,
          create3DLayerObject(
            `obj_palette_3d_${Date.now()}`,
            activeScene.duration,
            'procedural_sculpture',
            'Kinetic Sculpture',
          ),
        );
      },
    },
    {
      id: 'open-code-editor',
      label: 'Switch to Pseudocode editor',
      description: 'Write the project as MotionForge DSL or JSON',
      keywords: 'code mode pseudocode script',
      icon: Code2,
      run: () => setActiveSection('code_editor'),
    },
    {
      id: 'export-project',
      label: 'Export current project',
      description: 'Open resolution and video format settings',
      keywords: 'render mp4 webm download',
      icon: Download,
      disabled: !project,
      run: onOpenExportModal,
    },
    {
      id: 'open-templates',
      label: 'Open templates',
      description: 'Browse playable showcase and production templates',
      keywords: 'template demo showcase',
      icon: LayoutTemplate,
      run: () => setActiveSection('templates'),
    },
  ];

  const normalizedQuery = query.trim().toLowerCase();
  const filteredCommands = commands.filter((command) =>
    `${command.label} ${command.description} ${command.keywords}`.toLowerCase().includes(normalizedQuery),
  );

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    inputRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const runCommand = (command: PaletteCommand) => {
    if (command.disabled) return;
    onClose();
    command.run();
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/70 flex items-start justify-center p-4 pt-[12vh]"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-palette-title"
        data-testid="command-palette"
        className="w-full max-w-xl rounded-xl bg-[#16201B] border border-[#26362E] shadow-2xl overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="command-palette-title" className="sr-only">
          Command Palette
        </h2>
        <div className="flex items-center gap-3 px-4 border-b border-[#26362E]">
          <Search className="w-4 h-4 text-[#8FBF9F] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setActiveIndex((index) => Math.min(filteredCommands.length - 1, index + 1));
              } else if (event.key === 'ArrowUp') {
                event.preventDefault();
                setActiveIndex((index) => Math.max(0, index - 1));
              } else if (event.key === 'Enter' && filteredCommands[activeIndex]) {
                event.preventDefault();
                runCommand(filteredCommands[activeIndex]);
              }
            }}
            aria-label="Search commands"
            placeholder="Search actions…"
            className="w-full min-h-[48px] bg-transparent py-3 text-sm text-[#EEF3EF] placeholder:text-[#9BB0A5] focus:outline-none"
          />
          <kbd className="px-2 py-1 rounded-lg border border-[#26362E] bg-[#0E1512] text-[12px] font-mono text-[#9BB0A5] shrink-0">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1" role="listbox" aria-label="Available commands">
          {filteredCommands.length === 0 ? (
            <p className="px-3 py-6 text-center text-[13px] text-[#9BB0A5]">No matching commands.</p>
          ) : (
            filteredCommands.map((command, index) => {
              const Icon = command.icon;
              return (
                <button
                  key={command.id}
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  disabled={command.disabled}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => runCommand(command)}
                  className={`w-full min-h-[48px] px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ${
                    index === activeIndex
                      ? 'bg-[#1E2B24] text-[#EEF3EF] border border-[#8FBF9F]/40'
                      : 'text-[#EEF3EF] hover:bg-[#1E2B24] border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#8FBF9F] shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{command.label}</span>
                    <span className="block text-[13px] text-[#9BB0A5]">{command.description}</span>
                  </span>
                  <span className="text-[13px] font-mono text-[#9BB0A5]">↵</span>
                </button>
              );
            })
          )}
        </div>
        <div className="px-4 py-2.5 border-t border-[#26362E] bg-[#0E1512] text-[13px] text-[#9BB0A5]">
          Use ↑ ↓ to select · Enter to run · Ctrl/Cmd+K to toggle
        </div>
      </section>
    </div>
  );
}
