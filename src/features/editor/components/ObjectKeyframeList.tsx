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
    <div className="space-y-2 pt-3 border-t border-[#26362E]">
      <h3 className="text-[13px] font-semibold text-[#C4B68C]">Keyframes ({keyframes.length})</h3>
      {keyframes.map((keyframe) => (
        <div
          key={keyframe.id}
          className="flex items-center justify-between text-[13px] bg-[#0E1512] px-3 py-2 rounded-xl border border-[#26362E]"
        >
          <span className="font-mono text-[#EEF3EF]">
            {keyframe.property} = {keyframe.value} @ {keyframe.time}s
          </span>
          <button
            type="button"
            onClick={() => removeKeyframe(sceneId, objectId, keyframe.id)}
            aria-label={`Delete keyframe ${keyframe.property}`}
            className="p-1 text-[#9BB0A5] hover:text-[#D97777]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
