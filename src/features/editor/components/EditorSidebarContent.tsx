import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import type {
  AssetItem,
  EducationalKind,
  ProceduralModelKind,
  Project,
  Scene,
  ShapeKind,
  TextAnimationPreset,
} from '../../../shared/types/project';

export type LeftTab = 'scenes' | 'text' | 'shapes' | 'components2d' | 'objects3d' | 'media' | 'audio';

interface EditorSidebarContentProps {
  activeTab: LeftTab;
  project: Project;
  activeScene: Scene;
  modelAssets: AssetItem[];
  mediaAssets: AssetItem[];
  audioAssets: AssetItem[];
  onSelectScene: (sceneId: string, seekToStart: boolean) => void;
  onAddScene: () => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onReorderScenes: (fromIndex: number, toIndex: number) => void;
  onCreateText: (preset: TextAnimationPreset, label: string, sampleText: string) => void;
  onCreateShape: (kind: ShapeKind, label: string) => void;
  onCreateEducational: (kind: EducationalKind, label: string) => void;
  onCreate3D: (kind: ProceduralModelKind, label: string, assetId?: string) => void;
  onAddMedia: (asset: AssetItem, kind: 'image' | 'video') => void;
  onAddAudio: (asset: AssetItem, trackType: 'narration' | 'music') => void;
  onOpenAssets: () => void;
}

export function EditorSidebarContent({
  activeTab,
  project,
  activeScene,
  modelAssets,
  mediaAssets,
  audioAssets,
  onSelectScene,
  onAddScene,
  onDuplicateScene,
  onDeleteScene,
  onReorderScenes,
  onCreateText,
  onCreateShape,
  onCreateEducational,
  onCreate3D,
  onAddMedia,
  onAddAudio,
  onOpenAssets,
}: EditorSidebarContentProps) {
  if (activeTab === 'scenes') {
    return (
      <>
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#e6e9f0]">Project Scenes ({project.scenes.length})</h2>
          <button
            type="button"
            onClick={onAddScene}
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#222836] hover:bg-[#2c3446] text-xs text-[#e6e9f0] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>
        <div className="space-y-1.5">
          {project.scenes.map((scene, index) => {
            const isSelected = scene.id === activeScene.id;
            return (
              <div
                key={scene.id}
                className={`rounded border p-2 transition-colors ${
                  isSelected
                    ? 'bg-[#1d2433] border-[#3b82f6]'
                    : 'bg-[#181c24] border-[#252b38] hover:border-[#343d50]'
                }`}
              >
                <button type="button" onClick={() => onSelectScene(scene.id, true)} className="w-full text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#f1f5f9] truncate">{scene.name}</span>
                    <span className="text-[11px] font-mono text-[#94a3b8] shrink-0">{scene.duration.toFixed(1)}s</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#8b93a5] flex items-center gap-1.5">
                    <span>{scene.engine === 'mixed' ? 'Mixed 2D+3D' : scene.engine === 'threejs' ? '3D' : '2D'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{scene.objects.length} layers</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{scene.transitionIn.type.replace('_', ' ')}</span>
                  </div>
                </button>
                <div className="mt-2 pt-1.5 border-t border-[#262d3b] flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onReorderScenes(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move ${scene.name} earlier`}
                    className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderScenes(index, index + 1)}
                    disabled={index === project.scenes.length - 1}
                    aria-label={`Move ${scene.name} later`}
                    className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateScene(scene.id)}
                    aria-label={`Duplicate ${scene.name}`}
                    className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScene(scene.id)}
                    disabled={project.scenes.length <= 1}
                    aria-label={`Delete ${scene.name}`}
                    className="p-1 rounded text-[#8b93a5] hover:text-red-400 hover:bg-[#252c3b] disabled:opacity-30"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </>
    );
  }

  if (activeTab === 'text') {
    return (
      <div className="space-y-2">
        <h2 className="text-xs font-semibold text-[#e6e9f0]">Animated Typography</h2>
        <p className="text-[11px] text-[#8b93a5]">Click to add a deterministic text component to {activeScene.name}.</p>
        {(
          [
            ['fade_in', 'Fade-In Text', 'SMOOTH FADE TITLE'],
            ['typewriter', 'Typewriter Text', 'Step-by-step visual guide.'],
            ['word_reveal', 'Word-by-Word Reveal', 'EXPLAIN COMPLEX IDEAS CLEARLY'],
            ['letter_reveal', 'Letter-by-Letter Reveal', 'PRECISION ANIMATION'],
            ['pop_up', 'Pop-Up Title', 'KEY INSIGHT'],
            ['floating', 'Floating Text', 'GENTLE MOTION'],
            ['tracking', 'Tracking Expansion', 'MOTIONFORGE STUDIO'],
            ['highlight', 'Highlighted Keywords', 'KEY MOTION CONCEPT'],
          ] as Array<[TextAnimationPreset, string, string]>
        ).map(([preset, label, sample]) => (
          <button
            key={preset}
            type="button"
            onClick={() => onCreateText(preset, label, sample)}
            className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] transition-colors"
          >
            <div className="text-xs font-medium text-[#f1f5f9]">{label}</div>
            <div className="text-[11px] text-[#8b93a5] truncate mt-0.5">{sample}</div>
          </button>
        ))}
      </div>
    );
  }

  if (activeTab === 'components2d') {
    const choices: Array<[EducationalKind, string]> = [
          ['anatomical_label', 'Anatomical Pointer Label'],
          ['callout_bubble', 'Callout Bubble'],
          ['numbered_step', 'Numbered Step Banner'],
          ['comparison', 'Side-by-Side Comparison'],
          ['timeline_graphic', 'Horizontal Timeline'],
          ['scientific_diagram', 'Key Takeaways Card'],
          ['label', 'Clean Annotation Label'],
          ['lower_third', 'Lower-Third Title Card'],
    ];
    return (
      <div className="space-y-2">
        <h2 className="text-xs font-semibold text-[#e6e9f0]">Educational 2D Graphics</h2>
        {choices.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            onClick={() => onCreateEducational(kind, label)}
            className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs font-medium text-[#f1f5f9] transition-colors"
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  if (activeTab === 'shapes') {
    const choices: Array<[ShapeKind, string]> = [
          ['circle', 'Animated Circle'],
          ['rectangle', 'Animated Rectangle'],
          ['arrow', 'Directional Arrow'],
          ['line', 'Animated Rule Line'],
          ['connecting_path', 'Connecting Path'],
          ['diagram_box', 'Diagram Node Box'],
          ['flowchart', '3-Node Flowchart'],
          ['progress_ring', 'Progress Ring Gauge'],
    ];
    return (
      <div className="space-y-2">
        <h2 className="text-xs font-semibold text-[#e6e9f0]">Vector Shapes &amp; Diagrams</h2>
        {choices.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            onClick={() => onCreateShape(kind, label)}
            className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs font-medium text-[#f1f5f9] transition-colors"
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  if (activeTab === 'objects3d') {
    return (
      <div className="space-y-3">
        <h2 className="text-xs font-semibold text-[#e6e9f0]">Procedural 3D Subjects</h2>
        <div className="space-y-1.5">
          {(
            [
              ['procedural_eyeball', 'Human Eyeball (8-Part)', 'Cornea, iris, pupil, lens & light rays'],
              ['procedural_solar_system', 'Solar System Rig', 'Sun, 6 orbiting planets, Saturn rings & stars'],
              ['procedural_brain', 'Human Brain Model', 'Hemispheres, cerebellum & neural pulse'],
              ['procedural_sculpture', 'Studio Kinetic Sculpture', 'Brushed metallic torus & gyro rings'],
              ['procedural_dna_helix', 'DNA Double Helix', 'Animated twin strands with base-pair rungs'],
              ['procedural_atom', 'Procedural Atom', 'Glowing nucleus and animated electron orbits'],
            ] as Array<[ProceduralModelKind, string, string]>
          ).map(([kind, title, description]) => (
            <button
              key={kind}
              type="button"
              onClick={() => onCreate3D(kind, title)}
              className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] transition-colors"
            >
              <div className="text-xs font-medium text-[#f1f5f9]">{title}</div>
              <div className="text-[11px] text-[#8b93a5] mt-0.5">{description}</div>
            </button>
          ))}
        </div>
        <div className="pt-2 border-t border-[#252b38] space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#cbd5e1]">Imported GLB / OBJ</h3>
            <button type="button" onClick={onOpenAssets} className="text-[11px] text-[#60a5fa] hover:underline">
              Import 3D
            </button>
          </div>
          {modelAssets.length === 0 ? (
            <p className="text-[11px] text-[#8b93a5]">
              No custom GLB/GLTF/OBJ models imported yet. Import them in the Asset Library.
            </p>
          ) : (
            modelAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() =>
                  onCreate3D(asset.extension === 'obj' ? 'imported_obj' : 'imported_glb', asset.name, asset.id)
                }
                className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs text-[#f1f5f9]"
              >
                <div className="truncate font-medium">{asset.name}</div>
                <div className="text-[10px] text-[#8b93a5] uppercase">{asset.extension} · Add to Scene</div>
              </button>
            ))
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'media') {
    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#e6e9f0]">Images &amp; Video Clips</h2>
          <button type="button" onClick={onOpenAssets} className="text-[11px] text-[#60a5fa] hover:underline">
            Import Media
          </button>
        </div>
        {mediaAssets.length === 0 ? (
          <p className="text-[11px] text-[#8b93a5]">
            Import PNG, JPG, WebP, MP4, or WebM files in the Asset Library to place them on your canvas.
          </p>
        ) : (
          mediaAssets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => onAddMedia(asset, asset.category === 'video' ? 'video' : 'image')}
              className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs text-[#f1f5f9]"
            >
              <div className="truncate font-medium">{asset.name}</div>
              <div className="text-[11px] text-[#8b93a5]">{asset.category} · Click to insert</div>
            </button>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-[#e6e9f0]">Audio &amp; Narration</h2>
        <button type="button" onClick={onOpenAssets} className="text-[11px] text-[#60a5fa] hover:underline">
          Import Audio
        </button>
      </div>
      {audioAssets.length === 0 ? (
        <p className="text-[11px] text-[#8b93a5]">
          Import MP3, WAV, or AAC audio files in the Asset Library to add narration, background music, or SFX with
          waveform display.
        </p>
      ) : (
        audioAssets.map((asset) => (
          <div key={asset.id} className="p-2 rounded bg-[#181c24] border border-[#252b38] space-y-1.5">
            <div className="text-xs font-medium text-[#f1f5f9] truncate">{asset.name}</div>
            <div className="text-[11px] text-[#8b93a5] font-mono">
              {asset.duration ? `${asset.duration.toFixed(1)}s` : 'Audio'} · {asset.extension.toUpperCase()}
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => onAddAudio(asset, 'narration')}
                className="flex-1 py-1 text-[11px] rounded bg-[#222836] hover:bg-[#2d3548] text-[#e6e9f0]"
              >
                + Narration
              </button>
              <button
                type="button"
                onClick={() => onAddAudio(asset, 'music')}
                className="flex-1 py-1 text-[11px] rounded bg-[#222836] hover:bg-[#2d3548] text-[#e6e9f0]"
              >
                + Music
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
