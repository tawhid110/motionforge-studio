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
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Scenes ({project.scenes.length})</h2>
          <button
            type="button"
            onClick={onAddScene}
            className="min-h-[36px] flex items-center gap-1 px-2.5 rounded-xl bg-[#8FBF9F] hover:bg-[#9FCBAE] text-[13px] font-semibold text-[#0E1512] transition active:scale-[0.98] whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
        <div className="space-y-2">
          {project.scenes.map((scene, index) => {
            const isSelected = scene.id === activeScene.id;
            return (
              <div
                key={scene.id}
                className={`rounded-xl border p-3 transition-colors ${
                  isSelected
                    ? 'bg-[#1E2B24] border-[#8FBF9F]'
                    : 'bg-[#0E1512] border-[#26362E] hover:border-[#364B40]'
                }`}
              >
                <button type="button" onClick={() => onSelectScene(scene.id, true)} className="w-full text-left">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[#EEF3EF] truncate">{scene.name}</span>
                    <span className="text-[13px] font-mono text-[#9BB0A5] shrink-0">{scene.duration.toFixed(1)}s</span>
                  </div>
                  <div className="mt-1 text-[13px] text-[#9BB0A5] flex items-center gap-1.5 truncate">
                    <span>{scene.engine === 'mixed' ? '2D+3D' : scene.engine === 'threejs' ? '3D' : '2D'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{scene.objects.length} layers</span>
                  </div>
                </button>
                <div className="mt-2 pt-2 border-t border-[#26362E] flex items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={() => onReorderScenes(index, index - 1)}
                    disabled={index === 0}
                    aria-label={`Move ${scene.name} earlier`}
                    className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onReorderScenes(index, index + 1)}
                    disabled={index === project.scenes.length - 1}
                    aria-label={`Move ${scene.name} later`}
                    className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24] disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateScene(scene.id)}
                    aria-label={`Duplicate ${scene.name}`}
                    className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteScene(scene.id)}
                    disabled={project.scenes.length <= 1}
                    aria-label={`Delete ${scene.name}`}
                    className="p-1.5 rounded-lg text-[#9BB0A5] hover:text-[#D97777] hover:bg-[#251717] disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Animated Typography</h2>
        <p className="text-[13px] text-[#9BB0A5]">Tap to add to {activeScene.name}.</p>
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
            className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] transition active:scale-[0.98]"
          >
            <div className="text-[13px] font-medium text-[#EEF3EF]">{label}</div>
            <div className="text-[13px] text-[#9BB0A5] truncate mt-0.5">{sample}</div>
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
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Educational 2D Graphics</h2>
        {choices.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            onClick={() => onCreateEducational(kind, label)}
            className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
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
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Vector Shapes &amp; Diagrams</h2>
        {choices.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            onClick={() => onCreateShape(kind, label)}
            className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] font-medium text-[#EEF3EF] transition active:scale-[0.98]"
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
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Procedural 3D Subjects</h2>
        <div className="space-y-2">
          {(
            [
              ['procedural_eyeball', 'Human Eyeball (8-Part)', 'Cornea, iris, pupil, lens & rays'],
              ['procedural_solar_system', 'Solar System Rig', 'Sun, 6 orbiting planets & rings'],
              ['procedural_brain', 'Human Brain Model', 'Hemispheres, cerebellum & pulse'],
              ['procedural_sculpture', 'Studio Kinetic Sculpture', 'Brushed metallic torus & rings'],
              ['procedural_dna_helix', 'DNA Double Helix', 'Twin strands with base-pair rungs'],
              ['procedural_atom', 'Procedural Atom', 'Nucleus & animated electron orbits'],
            ] as Array<[ProceduralModelKind, string, string]>
          ).map(([kind, title, description]) => (
            <button
              key={kind}
              type="button"
              onClick={() => onCreate3D(kind, title)}
              className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] transition active:scale-[0.98]"
            >
              <div className="text-[13px] font-medium text-[#EEF3EF]">{title}</div>
              <div className="text-[13px] text-[#9BB0A5] mt-0.5">{description}</div>
            </button>
          ))}
        </div>
        <div className="pt-3 border-t border-[#26362E] space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#EEF3EF]">Imported GLB / OBJ</h3>
            <button type="button" onClick={onOpenAssets} className="text-[13px] text-[#8FBF9F] hover:underline">
              Import 3D
            </button>
          </div>
          {modelAssets.length === 0 ? (
            <p className="text-[13px] text-[#9BB0A5]">
              No custom GLB/GLTF/OBJ models imported yet. Import them in Assets.
            </p>
          ) : (
            modelAssets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                onClick={() =>
                  onCreate3D(asset.extension === 'obj' ? 'imported_obj' : 'imported_glb', asset.name, asset.id)
                }
                className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] text-[#EEF3EF]"
              >
                <div className="truncate font-medium">{asset.name}</div>
                <div className="text-[13px] text-[#9BB0A5] uppercase">{asset.extension} · Add to Scene</div>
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
          <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Images &amp; Video</h2>
          <button type="button" onClick={onOpenAssets} className="text-[13px] text-[#8FBF9F] hover:underline">
            Import Media
          </button>
        </div>
        {mediaAssets.length === 0 ? (
          <p className="text-[13px] text-[#9BB0A5]">
            Import PNG, JPG, WebP, MP4, or WebM files in Assets to place them on your canvas.
          </p>
        ) : (
          mediaAssets.map((asset) => (
            <button
              key={asset.id}
              type="button"
              onClick={() => onAddMedia(asset, asset.category === 'video' ? 'video' : 'image')}
              className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#0E1512] hover:bg-[#1E2B24] border border-[#26362E] text-[13px] text-[#EEF3EF]"
            >
              <div className="truncate font-medium">{asset.name}</div>
              <div className="text-[13px] text-[#9BB0A5]">{asset.category} · Tap to insert</div>
            </button>
          ))
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-[#EEF3EF]">Audio &amp; Narration</h2>
        <button type="button" onClick={onOpenAssets} className="text-[13px] text-[#8FBF9F] hover:underline">
          Import Audio
        </button>
      </div>
      {audioAssets.length === 0 ? (
        <p className="text-[13px] text-[#9BB0A5]">
          Import MP3, WAV, or AAC audio files in Assets for narration, music, or SFX.
        </p>
      ) : (
        audioAssets.map((asset) => (
          <div key={asset.id} className="p-3 rounded-xl bg-[#0E1512] border border-[#26362E] space-y-2">
            <div className="text-[13px] font-medium text-[#EEF3EF] truncate">{asset.name}</div>
            <div className="text-[13px] text-[#9BB0A5] font-mono">
              {asset.duration ? `${asset.duration.toFixed(1)}s` : 'Audio'} · {asset.extension.toUpperCase()}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onAddAudio(asset, 'narration')}
                className="flex-1 min-h-[40px] text-[13px] rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[#EEF3EF] transition"
              >
                + Narration
              </button>
              <button
                type="button"
                onClick={() => onAddAudio(asset, 'music')}
                className="flex-1 min-h-[40px] text-[13px] rounded-xl bg-[#1E2B24] hover:bg-[#26362E] text-[#EEF3EF] transition"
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
