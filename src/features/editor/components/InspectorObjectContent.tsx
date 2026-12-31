import { useStudioStore } from '../../../shared/store/studioStore';
import type { SceneObject } from '../../../shared/types/project';

export function InspectorObjectContent({ sceneId, object }: { sceneId: string; object: SceneObject }) {
  const updateObject = useStudioStore((s) => s.updateObject);

  return (
    <>
      {object.kind === 'text' && (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Text Content</span>
            <textarea
              rows={2}
              value={object.text}
              onChange={(e) => updateObject(sceneId, object.id, { text: e.target.value })}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs text-[#f1f5f9] focus:outline-none focus:border-[#3b82f6]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1">
              <span className="text-[11px] text-[#8b93a5]">Text Animation</span>
              <select
                value={object.textAnimation}
                onChange={(e) => updateObject(sceneId, object.id, { textAnimation: e.target.value as typeof object.textAnimation })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-1.5 py-1 text-xs"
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
              <span className="text-[11px] text-[#8b93a5]">Font Size</span>
              <input
                type="number"
                min={16}
                max={160}
                value={object.fontSize}
                onChange={(e) => updateObject(sceneId, object.id, { fontSize: Number(e.target.value) || 48 })}
                className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 font-mono text-xs"
              />
            </label>
          </div>
        </div>
      )}
      {object.kind === 'educational' && (
        <div className="space-y-2">
          <label className="block space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Title</span>
            <input
              value={object.title}
              onChange={(e) => updateObject(sceneId, object.id, { title: e.target.value })}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] text-[#8b93a5]">Subtitle</span>
            <input
              value={object.subtitle ?? ''}
              onChange={(e) => updateObject(sceneId, object.id, { subtitle: e.target.value })}
              className="w-full bg-[#0e1014] border border-[#2a3140] rounded px-2 py-1 text-xs"
            />
          </label>
        </div>
      )}
    </>
  );
}
