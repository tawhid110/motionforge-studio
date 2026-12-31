import { Box, Captions, Film, FolderOpen, Layers, Music, Shapes, Type } from 'lucide-react';
import { useState } from 'react';
import { useStudioStore } from '../../../shared/store/studioStore';
import type {
  EducationalKind,
  ProceduralModelKind,
  ShapeKind,
  TextAnimationPreset,
} from '../../../shared/types/project';
import {
  create3DLayerObject,
  createAudioLayerClip,
  createEducationalLayerObject,
  createMediaLayerObject,
  createShapeLayerObject,
  createTextLayerObject,
} from '../sceneObjectFactory';
import { EditorSidebarContent, type LeftTab } from './EditorSidebarContent';

type SidebarTab = LeftTab | 'captions';

interface EditorLeftSidebarProps {
  onOpenCaptionsDrawer: () => void;
  mobile?: boolean;
}

export function EditorLeftSidebar({ onOpenCaptionsDrawer, mobile = false }: EditorLeftSidebarProps) {
  const [activeTab, setActiveTab] = useState<LeftTab>('scenes');

  const project = useStudioStore((state) => state.projects.find((item) => item.projectId === state.activeProjectId) ?? null);
  const selectedSceneId = useStudioStore((state) => state.selectedSceneId);
  const assets = useStudioStore((state) => state.assets);
  const selectScene = useStudioStore((state) => state.selectScene);
  const addScene = useStudioStore((state) => state.addScene);
  const duplicateScene = useStudioStore((state) => state.duplicateScene);
  const deleteScene = useStudioStore((state) => state.deleteScene);
  const reorderScenes = useStudioStore((state) => state.reorderScenes);
  const addObject = useStudioStore((state) => state.addObject);
  const upsertAudioClip = useStudioStore((state) => state.upsertAudioClip);
  const setActiveSection = useStudioStore((state) => state.setActiveSection);
  const pushNotice = useStudioStore((state) => state.pushNotice);

  if (!project) return null;

  const activeScene = project.scenes.find((scene) => scene.id === selectedSceneId) ?? project.scenes[0];
  if (!activeScene) return null;

  const createTextLayer = (preset: TextAnimationPreset, label: string, sampleText: string) => {
    addObject(
      activeScene.id,
      createTextLayerObject(`obj_txt_${Date.now()}`, activeScene.duration, preset, label, sampleText),
    );
  };
  const createShapeLayer = (kind: ShapeKind, label: string) => {
    addObject(activeScene.id, createShapeLayerObject(`obj_shp_${Date.now()}`, activeScene.duration, kind, label));
  };
  const createEducationalLayer = (kind: EducationalKind, label: string) => {
    addObject(
      activeScene.id,
      createEducationalLayerObject(`obj_edu_${Date.now()}`, activeScene.duration, kind, label),
    );
  };
  const create3DLayer = (kind: ProceduralModelKind, label: string, assetId?: string) => {
    addObject(activeScene.id, create3DLayerObject(`obj_3d_${Date.now()}`, activeScene.duration, kind, label, assetId));
    pushNotice('success', `Added 3D object "${label}" to ${activeScene.name}.`);
  };
  const addMediaAsset = (asset: (typeof assets)[number], kind: 'image' | 'video') => {
    addObject(
      activeScene.id,
      createMediaLayerObject(`obj_media_${Date.now()}`, activeScene.duration, asset.id, asset.name, kind),
    );
    pushNotice('success', `Added ${kind} "${asset.name}" to ${activeScene.name}.`);
  };
  const addAudioAsset = (asset: (typeof assets)[number], trackType: 'narration' | 'music') => {
    upsertAudioClip(
      createAudioLayerClip(
        `aud_${Date.now()}`,
        asset.name,
        asset.id,
        asset.duration ?? 6,
        asset.waveformPeaks ?? [],
        trackType,
      ),
    );
    pushNotice('success', `Placed audio clip "${asset.name}" on timeline.`);
  };

  const tabs: Array<{ id: SidebarTab; label: string; icon: typeof Layers }> = [
    { id: 'scenes', label: 'Scenes', icon: Film },
    { id: 'text', label: 'Text', icon: Type },
    { id: 'shapes', label: 'Shapes', icon: Shapes },
    { id: 'components2d', label: '2D Kits', icon: Layers },
    { id: 'objects3d', label: '3D', icon: Box },
    { id: 'media', label: 'Media', icon: FolderOpen },
    { id: 'audio', label: 'Audio', icon: Music },
    { id: 'captions', label: 'Captions', icon: Captions },
  ];

  return (
    <aside
      className={`${mobile ? 'w-full h-full' : 'w-[292px]'} bg-[#16201B] border-r border-[#26362E] flex shrink-0 overflow-hidden`}
    >
      <div className="w-[68px] bg-[#0E1512] border-r border-[#26362E] py-2 px-1 flex flex-col items-center gap-1 overflow-y-auto no-scrollbar shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (tab.id === 'captions') onOpenCaptionsDrawer();
                else setActiveTab(tab.id);
              }}
              title={tab.label}
              aria-label={tab.label}
              className={`w-full min-h-[44px] py-1.5 rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition active:scale-[0.98] ${
                selected
                  ? 'bg-[#8FBF9F] text-[#0E1512]'
                  : 'text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        <EditorSidebarContent
          activeTab={activeTab}
          project={project}
          activeScene={activeScene}
          modelAssets={assets.filter((asset) => asset.category === 'model3d')}
          mediaAssets={assets.filter((asset) => asset.category === 'image' || asset.category === 'video')}
          audioAssets={assets.filter((asset) => asset.category === 'audio')}
          onSelectScene={selectScene}
          onAddScene={addScene}
          onDuplicateScene={duplicateScene}
          onDeleteScene={deleteScene}
          onReorderScenes={reorderScenes}
          onCreateText={createTextLayer}
          onCreateShape={createShapeLayer}
          onCreateEducational={createEducationalLayer}
          onCreate3D={create3DLayer}
          onAddMedia={addMediaAsset}
          onAddAudio={addAudioAsset}
          onOpenAssets={() => setActiveSection('assets')}
        />
      </div>
    </aside>
  );
}
