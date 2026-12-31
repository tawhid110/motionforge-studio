import { useStudioStore } from '../../../shared/store/studioStore';
import type { SceneObject } from '../../../shared/types/project';

export function InspectorObjectContent({ sceneId, object }: { sceneId: string; object: SceneObject }) {
  const updateObject = useStudioStore((s) => s.updateObject);

  return (
    <>
      {object.kind === 'text' && (
        <div className="space-y-2.5">
          <label className="block space-y-1">
            <span className="text-[13px] text-[#9BB0A5]">Text Content</span>
            <textarea
              rows={2}
              value={object.text}
              onChange={(e) => updateObject(sceneId, object.id, { text: e.target.value })}
              className="w-full bg-[#0E1512] border border-[#26362E] rounded-xl px-3 py-2 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Animation</span>
              <select
                value={object.textAnimation}
                onChange={(e) =>
                  updateObject(sceneId, object.id, { textAnimation: e.target.value as typeof object.textAnimation })
                }
                className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
              >
                <option value="fade_in">Fade In</option>
                <option value="typewriter">Typewriter</option>
                <option value="word_reveal">Word Reveal</option>
                <option value="letter_reveal">Letter Reveal</option>
                <option value="pop_up">Pop Up</option>
                <option value="floating">Floating</option>
                <option value="tracking">Tracking</option>
                <option value="highlight">Highlight Keywords</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[13px] text-[#9BB0A5]">Font Size</span>
              <input
                type="number"
                min={16}
                max={160}
                value={object.fontSize}
                onChange={(e) => updateObject(sceneId, object.id, { fontSize: Number(e.target.value) || 48 })}
                className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-2.5 font-mono text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
              />
            </label>
          </div>
        </div>
      )}
      {object.kind === 'educational' && (
        <div className="space-y-2.5">
          <label className="block space-y-1">
            <span className="text-[13px] text-[#9BB0A5]">Title</span>
            <input
              value={object.title}
              onChange={(e) => updateObject(sceneId, object.id, { title: e.target.value })}
              className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[13px] text-[#9BB0A5]">Subtitle</span>
            <input
              value={object.subtitle ?? ''}
              onChange={(e) => updateObject(sceneId, object.id, { subtitle: e.target.value })}
              className="w-full min-h-[38px] bg-[#0E1512] border border-[#26362E] rounded-xl px-3 text-[13px] text-[#EEF3EF] focus:outline-none focus:border-[#8FBF9F]"
            />
          </label>
        </div>
      )}
    </>
  );
}
