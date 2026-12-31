import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, Unlock, Volume2, VolumeX } from 'lucide-react';
import type { Project } from '../../../shared/types/project';

interface TimelineTrackHeadersProps {
  tracks: Project['tracks'];
  onReorder: (trackId: string, direction: 'up' | 'down') => void;
  onUpdate: (trackId: string, updates: Partial<Project['tracks'][number]>) => void;
}

export function TimelineTrackHeaders({ tracks, onReorder, onUpdate }: TimelineTrackHeadersProps) {
  return (
    <div className="w-[214px] bg-[#14171e] border-r border-[#242a37] flex flex-col shrink-0 overflow-y-auto">
      <div className="h-7 px-2.5 border-b border-[#222835] flex items-center text-[10px] font-medium text-[#8b93a5]">
        SCENES &amp; TRACKS
      </div>
      <div className="h-8 px-2.5 border-b border-[#1f2430] flex items-center text-[11px] font-semibold text-[#cbd5e1]">
        Scene Sequence
      </div>
      {tracks.map((track, index) => (
        <div
          key={track.id}
          className="h-9 px-2 border-b border-[#1e232e] flex items-center justify-between gap-1 text-[11px]"
        >
          <span className="truncate text-[#cbd5e1] font-medium">{track.name}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onReorder(track.id, 'up')}
              disabled={index === 0}
              aria-label={`Move ${track.name} track up`}
              className="p-0.5 text-[#64748b] hover:text-white disabled:opacity-25"
            >
              <ArrowUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onReorder(track.id, 'down')}
              disabled={index === tracks.length - 1}
              aria-label={`Move ${track.name} track down`}
              className="p-0.5 text-[#64748b] hover:text-white disabled:opacity-25"
            >
              <ArrowDown className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { muted: !track.muted })}
              aria-label={track.muted ? `Unmute ${track.name}` : `Mute ${track.name}`}
              className={`p-0.5 ${track.muted ? 'text-amber-400' : 'text-[#64748b] hover:text-white'}`}
            >
              {track.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { hidden: !track.hidden })}
              aria-label={track.hidden ? `Show ${track.name}` : `Hide ${track.name}`}
              className={`p-0.5 ${track.hidden ? 'text-amber-400' : 'text-[#64748b] hover:text-white'}`}
            >
              {track.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={() => onUpdate(track.id, { locked: !track.locked })}
              aria-label={track.locked ? `Unlock ${track.name}` : `Lock ${track.name}`}
              className={`p-0.5 ${track.locked ? 'text-amber-400' : 'text-[#64748b] hover:text-white'}`}
            >
              {track.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
