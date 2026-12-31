import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createDefaultStudioLights } from '../../../shared/presets/demoProjects';
import { ThreeSceneRenderer } from '../../../shared/rendering/threeSceneRenderer';
import type { AssetItem, Scene } from '../../../shared/types/project';

interface ModelPreviewModalProps {
  asset: AssetItem | null;
  onClose: () => void;
}

export function ModelPreviewModal({ asset, onClose }: ModelPreviewModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!asset || !containerRef.current) return;
    setErrorMsg(null);

    const renderer = new ThreeSceneRenderer();
    renderer.initialize(520, 340);

    const previewScene: Scene = {
      id: `preview_${asset.id}`,
      name: asset.name,
      duration: 10,
      engine: 'threejs',
      sceneType: '3d_animation',
      backgroundColor: '#0E1512',
      camera: { type: 'perspective', position: [0, 0.5, 4.2], target: [0, 0, 0], fov: 40, movement: 'static', keyframes: [] },
      lights: createDefaultStudioLights(),
      transitionIn: { type: 'cut', duration: 0 },
      objects: [
        {
          id: 'preview_obj',
          name: asset.name,
          kind: 'model3d',
          trackId: 'track_3d',
          start: 0,
          duration: 10,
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
          color: '#EEF3EF',
          motionPreset: 'none',
          keyframes: [],
          modelKind: asset.extension === 'obj' ? 'imported_obj' : 'imported_glb',
          assetId: asset.id,
          roughness: 0.35,
          metalness: 0.15,
          autoRotateSpeed: 32,
        },
      ],
    };

    let timerId = 0;
    let disposed = false;
    const host = containerRef.current;

    void renderer
      .loadScene(previewScene)
      .then(() => {
        if (disposed) return;
        let t = 0;
        const draw = () => {
          if (disposed) return;
          renderer.updateFrame(t, previewScene);
          const canvas = renderer.renderFrame();
          if (canvas && !host.contains(canvas)) {
            host.innerHTML = '';
            canvas.className = 'w-full h-full object-contain rounded-xl';
            host.appendChild(canvas);
          }
          t += 0.08;
          timerId = window.setTimeout(draw, renderer.getIsSoftwareGl() ? 110 : 40);
        };
        draw();
      })
      .catch(() => {
        if (!disposed) {
          setErrorMsg('Unable to load this 3D model. The file may be corrupted or unsupported.');
        }
      });

    return () => {
      disposed = true;
      clearTimeout(timerId);
      renderer.dispose();
      host.innerHTML = '';
    };
  }, [asset]);

  if (!asset) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-xl bg-[#16201B] border border-[#26362E] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#26362E] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#EEF3EF] truncate">{asset.name}</h2>
            <p className="text-[13px] text-[#9BB0A5] uppercase">
              {asset.extension} 3D Model · {(asset.sizeBytes / 1024).toFixed(1)} KB
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D model preview"
            className="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-[#9BB0A5] hover:text-[#EEF3EF] hover:bg-[#1E2B24]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4">
          {errorMsg ? (
            <div className="h-[320px] flex items-center justify-center text-[13px] text-[#F4C4C4] bg-[#251717] rounded-xl border border-[#D97777]/50 p-4 text-center">
              {errorMsg}
            </div>
          ) : (
            <div
              ref={containerRef}
              className="h-[320px] w-full bg-[#0E1512] rounded-xl border border-[#26362E] flex items-center justify-center"
            />
          )}
        </div>
      </div>
    </div>
  );
}
