import {
  ArrowDown,
  ArrowUp,
  Box,
  Captions,
  Copy,
  Film,
  FolderOpen,
  Layers,
  Music,
  Plus,
  Shapes,
  Trash2,
  Type,
} from 'lucide-react';
import { useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import type {
  EducationalKind,
  ProceduralModelKind,
  SceneObject,
  ShapeKind,
  TextAnimationPreset,
} from '../../../shared/types/project';

type LeftTab = 'scenes' | 'text' | 'shapes' | 'components2d' | 'objects3d' | 'media' | 'audio' | 'captions';

interface EditorLeftSidebarProps {
  onOpenCaptionsDrawer: () => void;
}

export function EditorLeftSidebar({ onOpenCaptionsDrawer }: EditorLeftSidebarProps) {
  const [activeTab, setActiveTab] = useState<LeftTab>('scenes');

  const project = useStudioStore((s) => s.projects.find((p) => p.projectId === s.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((s) => s.selectedSceneId);
  const assets = useStudioStore((s) => s.assets);

  const selectScene = useStudioStore((s) => s.selectScene);
  const addScene = useStudioStore((s) => s.addScene);
  const duplicateScene = useStudioStore((s) => s.duplicateScene);
  const deleteScene = useStudioStore((s) => s.deleteScene);
  const reorderScenes = useStudioStore((s) => s.reorderScenes);
  const addObject = useStudioStore((s) => s.addObject);
  const upsertAudioClip = useStudioStore((s) => s.upsertAudioClip);
  const setActiveSection = useStudioStore((s) => s.setActiveSection);
  const pushNotice = useStudioStore((s) => s.pushNotice);

  if (!project) return null;

  const activeScene = project.scenes.find((s) => s.id === selectedSceneId) ?? project.scenes[0];
  if (!activeScene) return null;

  const createTextLayer = (preset: TextAnimationPreset, label: string, sampleText: string) => {
    const obj: SceneObject = {
      id: `obj_txt_${Date.now()}`,
      name: label,
      kind: 'text',
      trackId: 'track_text',
      start: 0.2,
      duration: Math.max(1.5, activeScene.duration - 0.4),
      visible: true,
      locked: false,
      x: 50,
      y: 35,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#f8fafc',
      secondaryColor: '#3b82f6',
      motionPreset: 'fade',
      keyframes: [],
      text: sampleText,
      highlightWords: preset === 'highlight' ? ['KEY', 'MOTION'] : undefined,
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 56,
      fontWeight: 700,
      textAlign: 'center',
      textAnimation: preset,
    };
    addObject(activeScene.id, obj);
  };

  const createShapeLayer = (shapeKind: ShapeKind, label: string) => {
    const obj: SceneObject = {
      id: `obj_shp_${Date.now()}`,
      name: label,
      kind: 'shape',
      trackId: 'track_2d',
      start: 0.2,
      duration: Math.max(1.5, activeScene.duration - 0.4),
      visible: true,
      locked: false,
      x: 50,
      y: 55,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#38bdf8',
      motionPreset: 'spring',
      keyframes: [],
      shapeKind,
      width: shapeKind === 'circle' || shapeKind === 'progress_ring' ? 22 : 34,
      height: shapeKind === 'line' || shapeKind === 'arrow' ? 4 : 20,
      strokeWidth: 5,
      filled: shapeKind === 'rectangle' || shapeKind === 'diagram_box',
      progress: shapeKind === 'progress_ring' ? 0.78 : undefined,
      labelText: shapeKind === 'progress_ring' ? '78%' : shapeKind === 'diagram_box' ? 'Stage 01' : undefined,
    };
    addObject(activeScene.id, obj);
  };

  const createEducationalLayer = (educationalKind: EducationalKind, label: string) => {
    const obj: SceneObject = {
      id: `obj_edu_${Date.now()}`,
      name: label,
      kind: 'educational',
      trackId: 'track_2d',
      start: 0.3,
      duration: Math.max(1.5, activeScene.duration - 0.5),
      visible: true,
      locked: false,
      x: educationalKind === 'lower_third' ? 8 : 50,
      y: educationalKind === 'lower_third' ? 82 : 65,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#38bdf8',
      secondaryColor: '#f59e0b',
      motionPreset: 'slide',
      keyframes: [],
      educationalKind,
      title:
        educationalKind === 'lower_third'
          ? 'YOUR TITLE HERE'
          : educationalKind === 'comparison'
          ? 'CONCEPT A | CONCEPT B'
          : educationalKind === 'anatomical_label'
            ? 'KEY STRUCTURE'
            : label.toUpperCase(),
      subtitle: educationalKind === 'lower_third' ? 'Add a short supporting line' : 'Editable explanatory note',
      stepNumber: 1,
      targetX: educationalKind === 'callout_bubble' ? 72 : 50,
      targetY: educationalKind === 'callout_bubble' ? 34 : 48,
      items: ['Step 1: Input', 'Step 2: Process', 'Step 3: Result'],
    };
    addObject(activeScene.id, obj);
  };

  const create3DLayer = (modelKind: ProceduralModelKind, label: string, assetId?: string) => {
    const obj: SceneObject = {
      id: `obj_3d_${Date.now()}`,
      name: label,
      kind: 'model3d',
      trackId: 'track_3d',
      start: 0,
      duration: activeScene.duration,
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#38bdf8',
      motionPreset: 'none',
      keyframes: [],
      modelKind,
      assetId,
      roughness: 0.32,
      metalness: modelKind === 'procedural_sculpture' ? 0.85 : 0.12,
      autoRotateSpeed: 14,
      customParam: 0.75,
    };
    addObject(activeScene.id, obj);
    pushNotice('success', `Added 3D object "${label}" to ${activeScene.name}.`);
  };

  const addMediaAssetToScene = (assetId: string, name: string, kind: 'image' | 'video') => {
    const obj: SceneObject = {
      id: `obj_media_${Date.now()}`,
      name,
      kind,
      trackId: 'track_video',
      start: 0,
      duration: activeScene.duration,
      visible: true,
      locked: false,
      x: 50,
      y: 50,
      z: 0,
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0,
      scaleX: 1,
      scaleY: 1,
      scaleZ: 1,
      opacity: 1,
      color: '#ffffff',
      motionPreset: 'fade',
      keyframes: [],
      assetId,
      width: 68,
      height: 58,
      fit: 'contain',
    };
    addObject(activeScene.id, obj);
    pushNotice('success', `Added ${kind} "${name}" to ${activeScene.name}.`);
  };

  const addAudioAssetToTimeline = (assetId: string, name: string, duration: number, peaks: number[], trackType: 'narration' | 'music' | 'sfx') => {
    upsertAudioClip({
      id: `aud_${Date.now()}`,
      name,
      assetId,
      trackType,
      start: 0,
      duration: Math.max(1, duration || 6),
      trimStart: 0,
      volume: trackType === 'music' ? 0.55 : 1.0,
      fadeIn: 0.3,
      fadeOut: 0.5,
      muted: false,
      waveformPeaks: peaks.length > 0 ? peaks : Array.from({ length: 48 }, (_, i) => 0.25 + ((i * 19) % 50) / 100),
    });
    pushNotice('success', `Placed audio clip "${name}" on timeline.`);
  };

  const tabs: Array<{ id: LeftTab; label: string; icon: typeof Layers }> = [
    { id: 'scenes', label: 'Scenes', icon: Film },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'shapes', label: 'Shapes', icon: Shapes },
    { id: 'components2d', label: '2D Kits', icon: Layers },
    { id: 'objects3d', label: '3D', icon: Box },
    { id: 'media', label: 'Media', icon: FolderOpen },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'captions', label: 'Captions', icon: Captions },
  ];

  const modelAssets = assets.filter((a) => a.category === 'model3d');
  const mediaAssets = assets.filter((a) => a.category === 'image' || a.category === 'video');
  const audioAssets = assets.filter((a) => a.category === 'audio');

  return (
    <aside className="w-[286px] bg-[#14171d] border-r border-[#252a36] flex shrink-0 overflow-hidden">
      {/* Compact Icon Rail */}
      <div className="w-[64px] bg-[#101319] border-r border-[#222732] py-2 flex flex-col items-center gap-1 shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'captions') {
                  onOpenCaptionsDrawer();
                } else {
                  setActiveTab(tab.id);
                }
              }}
              title={tab.label}
              aria-label={tab.label}
              className={`w-[54px] py-2 rounded flex flex-col items-center gap-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'bg-[#1f2633] text-[#60a5fa]'
                  : 'text-[#8b93a5] hover:text-[#e6e9f0] hover:bg-[#191d26]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Panel */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'scenes' && (
          <>
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#e6e9f0]">Project Scenes ({project.scenes.length})</h2>
              <button
                type="button"
                onClick={() => addScene()}
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#222836] hover:bg-[#2c3446] text-xs text-[#e6e9f0] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Scene
              </button>
            </div>

            <div className="space-y-1.5">
              {project.scenes.map((scene, idx) => {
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
                    <button
                      type="button"
                      onClick={() => selectScene(scene.id, true)}
                      className="w-full text-left"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#f1f5f9] truncate">{scene.name}</span>
                        <span className="text-[11px] font-mono text-[#94a3b8] shrink-0">
                          {scene.duration.toFixed(1)}s
                        </span>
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
                        onClick={() => reorderScenes(idx, idx - 1)}
                        disabled={idx === 0}
                        aria-label={`Move ${scene.name} earlier`}
                        className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderScenes(idx, idx + 1)}
                        disabled={idx === project.scenes.length - 1}
                        aria-label={`Move ${scene.name} later`}
                        className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateScene(scene.id)}
                        aria-label={`Duplicate ${scene.name}`}
                        className="p-1 rounded text-[#8b93a5] hover:text-white hover:bg-[#252c3b]"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteScene(scene.id)}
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
        )}

        {activeTab === 'text' && (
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
                onClick={() => createTextLayer(preset, label, sample)}
                className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] transition-colors"
              >
                <div className="text-xs font-medium text-[#f1f5f9]">{label}</div>
                <div className="text-[11px] text-[#8b93a5] truncate mt-0.5">{sample}</div>
              </button>
            ))}
          </div>
        )}

        {activeTab === 'shapes' && (
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[#e6e9f0]">Vector Shapes &amp; Diagrams</h2>
            {(
              [
                ['circle', 'Animated Circle'],
                ['rectangle', 'Animated Rectangle'],
                ['arrow', 'Directional Arrow'],
                ['line', 'Animated Rule Line'],
                ['connecting_path', 'Connecting Path'],
                ['diagram_box', 'Diagram Node Box'],
                ['flowchart', '3-Node Flowchart'],
                ['progress_ring', 'Progress Ring Gauge'],
              ] as Array<[ShapeKind, string]>
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                onClick={() => createShapeLayer(kind, label)}
                className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs font-medium text-[#f1f5f9] transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'components2d' && (
          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[#e6e9f0]">Educational 2D Graphics</h2>
            {(
              [
                ['anatomical_label', 'Anatomical Pointer Label'],
                ['callout_bubble', 'Callout Bubble'],
                ['numbered_step', 'Numbered Step Banner'],
                ['comparison', 'Side-by-Side Comparison'],
                ['timeline_graphic', 'Horizontal Timeline'],
                ['scientific_diagram', 'Key Takeaways Card'],
                ['label', 'Clean Annotation Label'],
                ['lower_third', 'Lower-Third Title Card'],
              ] as Array<[EducationalKind, string]>
            ).map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                onClick={() => createEducationalLayer(kind, label)}
                className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs font-medium text-[#f1f5f9] transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'objects3d' && (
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
              ).map(([kind, title, desc]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => create3DLayer(kind, title)}
                  className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] transition-colors"
                >
                  <div className="text-xs font-medium text-[#f1f5f9]">{title}</div>
                  <div className="text-[11px] text-[#8b93a5] mt-0.5">{desc}</div>
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-[#252b38] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#cbd5e1]">Imported GLB / OBJ</h3>
                <button
                  type="button"
                  onClick={() => setActiveSection('assets')}
                  className="text-[11px] text-[#60a5fa] hover:underline"
                >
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
                      create3DLayer(
                        asset.extension === 'obj' ? 'imported_obj' : 'imported_glb',
                        asset.name,
                        asset.id,
                      )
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
        )}

        {activeTab === 'media' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#e6e9f0]">Images &amp; Video Clips</h2>
              <button
                type="button"
                onClick={() => setActiveSection('assets')}
                className="text-[11px] text-[#60a5fa] hover:underline"
              >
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
                  onClick={() => addMediaAssetToScene(asset.id, asset.name, asset.category === 'video' ? 'video' : 'image')}
                  className="w-full text-left px-2.5 py-2 rounded bg-[#181c24] hover:bg-[#202634] border border-[#252b38] text-xs text-[#f1f5f9]"
                >
                  <div className="truncate font-medium">{asset.name}</div>
                  <div className="text-[11px] text-[#8b93a5]">{asset.category} · Click to insert</div>
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === 'audio' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#e6e9f0]">Audio &amp; Narration</h2>
              <button
                type="button"
                onClick={() => setActiveSection('assets')}
                className="text-[11px] text-[#60a5fa] hover:underline"
              >
                Import Audio
              </button>
            </div>
            {audioAssets.length === 0 ? (
              <p className="text-[11px] text-[#8b93a5]">
                Import MP3, WAV, or AAC audio files in the Asset Library to add narration, background music, or SFX with waveform display.
              </p>
            ) : (
              audioAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="p-2 rounded bg-[#181c24] border border-[#252b38] space-y-1.5"
                >
                  <div className="text-xs font-medium text-[#f1f5f9] truncate">{asset.name}</div>
                  <div className="text-[11px] text-[#8b93a5] font-mono">
                    {asset.duration ? `${asset.duration.toFixed(1)}s` : 'Audio'} · {asset.extension.toUpperCase()}
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        addAudioAssetToTimeline(asset.id, asset.name, asset.duration ?? 6, asset.waveformPeaks ?? [], 'narration')
                      }
                      className="flex-1 py-1 text-[11px] rounded bg-[#222836] hover:bg-[#2d3548] text-[#e6e9f0]"
                    >
                      + Narration
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addAudioAssetToTimeline(asset.id, asset.name, asset.duration ?? 6, asset.waveformPeaks ?? [], 'music')
                      }
                      className="flex-1 py-1 text-[11px] rounded bg-[#222836] hover:bg-[#2d3548] text-[#e6e9f0]"
                    >
                      + Music
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
