import { Trash2 } from 'lucide-react';
import { useStudioStore } from '../../../shared/store/studioStore';
import type { Keyframe } from '../../../shared/types/project';

export function ObjectKeyframeList({
  sceneId,
  objectId,
  keyframes,
}: {
  sceneId: string;
  objectId: string;
  keyframes: Keyframe[];
}) {
  const removeKeyframe = useStudioStore((s) => s.removeKeyframe);

  if (keyframes.length === 0) return null;

  return (
    <div className="space-y-1.5 pt-2 border-t border-[#222836]">
      <h3 className="text-[11px] font-semibold text-[#fbbf24]">Keyframes ({keyframes.length})</h3>
      {keyframes.map((keyframe) => (
        <div
          key={keyframe.id}
          className="flex items-center justify-between text-[11px] bg-[#181c24] px-2 py-1 rounded border border-[#252b38]"
        >
          <span className="font-mono text-[#e6e9f0]">
            {keyframe.property} = {keyframe.value} @ {keyframe.time}s
          </span>
          <button
            type="button"
            onClick={() => removeKeyframe(sceneId, objectId, keyframe.id)}
            aria-label={`Delete keyframe ${keyframe.property}`}
            className="text-[#8b93a5] hover:text-red-400"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
