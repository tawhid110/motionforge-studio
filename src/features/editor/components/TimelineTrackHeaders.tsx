import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Unlock, Volume2, VolumeX } from 'lucide-react';
import type { Project } from '../../../shared/types/project';

interface TimelineTrackHeadersProps {
  tracks: Project['tracks'];
  onReorder: (trackId: string, direction: 'up' | 'down') => void;
  onUpdate: (trackId: string, updates: Partial<Project['tracks'][number]>) => void;
}

export function TimelineTrackHeaders({ tracks, onReorder, onUpdate }: TimelineTrackHeadersProps) {
  return (
    <div className="w-[156px] sm:w-[214px] bg-[#16201B] border-r border-[#26362E] flex flex-col shrink-0 overflow-y-auto">
      <div className="h-7 px-2.5 border-b border-[#26362E] flex items-center text-[11px] font-medium text-[#9BB0A5]">
        TRACKS
      </div>
      <div className="h-8 px-2.5 border-b border-[#26362E] flex items-center text-[12px] font-semibold text-[#EEF3EF]">
        Scenes
      </div>
      {tracks.map((track, index) => (
        <div
          key={track.id}
          className="h-9 px-2 border-b border-[#1E2B24] flex items-center justify-between gap-1 text-[12px]"
        >
          <span className="truncate text-[#EEF3EF] font-medium">{track.name}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onReorder(track.id, 'up')}
              disabled={index === 0}
              aria-label={`Move ${track.name} track up`}
              className="hidden sm:inline-flex p-0.5 text-[#9BB0A5] hover:text-[#EEF3EF] disabled:opacity-25"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onReorder(track.id, 'down')}
              disabled={index === tracks.length - 1}
              aria-label={`Move ${track.name} track down`}
              className="hidden sm:inline-flex p-0.5 text-[#9BB0A5] hover:text-[#EEF3EF] disabled:opacity-25"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { muted: !track.muted })}
              aria-label={track.muted ? `Unmute ${track.name}` : `Mute ${track.name}`}
              className={`p-1 ${track.muted ? 'text-[#D97777]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'}`}
            >
              {track.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { hidden: !track.hidden })}
              aria-label={track.hidden ? `Show ${track.name}` : `Hide ${track.name}`}
              className={`p-1 ${track.hidden ? 'text-[#C4B68C]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'}`}
            >
              {track.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { locked: !track.locked })}
              aria-label={track.locked ? `Unlock ${track.name}` : `Lock ${track.name}`}
              className={`p-1 ${track.locked ? 'text-[#C4B68C]' : 'text-[#9BB0A5] hover:text-[#EEF3EF]'}`}
            >
              {track.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
