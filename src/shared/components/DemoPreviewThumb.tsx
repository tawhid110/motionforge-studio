import { Play } from 'lucide-react';

export function DemoPreviewThumb({
  templateId,
  ratioLabel,
}: {
  templateId: string;
  ratioLabel: string;
}) {
  return (
    <div className="relative w-full aspect-[16/10] rounded-lg bg-[#0E1512] border border-[#26362E] overflow-hidden flex items-center justify-center">
      {templateId === 'showcase_eye_anatomy' && (
        <svg viewBox="0 0 160 100" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="100" fill="#111A16" />
          <circle cx="80" cy="50" r="32" fill="#1E2B24" stroke="#8FBF9F" strokeWidth="1.5" />
          <circle cx="80" cy="50" r="18" fill="#2A4035" stroke="#8FBF9F" strokeWidth="1.5" />
          <circle cx="80" cy="50" r="8" fill="#0E1512" />
          <circle cx="75" cy="45" r="2.5" fill="#EEF3EF" opacity="0.85" />
          <line x1="100" y1="36" x2="128" y2="24" stroke="#8FBF9F" strokeWidth="1.2" opacity="0.7" />
          <rect x="128" y="18" width="22" height="10" rx="3" fill="#1E2B24" stroke="#26362E" />
        </svg>
      )}

      {templateId === 'showcase_dna_vertical' && (
        <svg viewBox="0 0 160 100" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="100" fill="#111A16" />
          <rect x="52" y="8" width="56" height="84" rx="6" fill="#16201B" stroke="#26362E" />
          <path
            d="M 66 20 C 94 34, 66 52, 94 66 C 82 76, 70 82, 66 86"
            fill="none"
            stroke="#8FBF9F"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 94 20 C 66 34, 94 52, 66 66 C 78 76, 90 82, 94 86"
            fill="none"
            stroke="#C4B68C"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <line x1="71" y1="28" x2="89" y2="28" stroke="#9BB0A5" strokeWidth="1.4" opacity="0.65" />
          <line x1="73" y1="43" x2="87" y2="43" stroke="#9BB0A5" strokeWidth="1.4" opacity="0.65" />
          <line x1="71" y1="58" x2="89" y2="58" stroke="#9BB0A5" strokeWidth="1.4" opacity="0.65" />
          <line x1="73" y1="73" x2="87" y2="73" stroke="#9BB0A5" strokeWidth="1.4" opacity="0.65" />
        </svg>
      )}

      {templateId === 'showcase_solar_orbital' && (
        <svg viewBox="0 0 160 100" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="100" fill="#111A16" />
          <ellipse cx="80" cy="52" rx="56" ry="24" fill="none" stroke="#26362E" strokeWidth="1.3" />
          <ellipse cx="80" cy="52" rx="36" ry="15" fill="none" stroke="#364B40" strokeWidth="1.3" />
          <circle cx="80" cy="52" r="11" fill="#C4B68C" />
          <circle cx="114" cy="46" r="5" fill="#8FBF9F" />
          <circle cx="34" cy="59" r="4" fill="#9BB0A5" />
          <circle cx="122" cy="64" r="3" fill="#6D947B" />
        </svg>
      )}

      {templateId === 'showcase_brain_signals' && (
        <svg viewBox="0 0 160 100" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="100" fill="#111A16" />
          <path
            d="M 54 62 C 42 54, 44 30, 66 26 C 78 20, 96 22, 106 32 C 122 36, 120 62, 102 66 C 90 74, 66 72, 54 62 Z"
            fill="#1B2A23"
            stroke="#8FBF9F"
            strokeWidth="1.5"
          />
          <circle cx="64" cy="44" r="3" fill="#8FBF9F" />
          <circle cx="84" cy="36" r="3" fill="#EEF3EF" />
          <circle cx="98" cy="52" r="3" fill="#C4B68C" />
          <circle cx="76" cy="58" r="2.8" fill="#8FBF9F" />
          <path
            d="M 64 44 L 84 36 L 98 52 L 76 58 Z"
            fill="none"
            stroke="#8FBF9F"
            strokeWidth="1.2"
            opacity="0.7"
          />
        </svg>
      )}

      {templateId === 'showcase_brain_pain_comedy' && (
        <svg viewBox="0 0 160 100" className="w-full h-full" aria-hidden="true">
          <rect width="160" height="100" fill="#111A16" />
          <circle cx="80" cy="50" r="31" fill="#1B2A23" stroke="#D97777" strokeWidth="1.5" />
          <path d="M67 54 L67 69 M67 58 L57 65 M67 58 L77 63 M67 69 L60 80 M67 69 L75 80" fill="none" stroke="#8FBF9F" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="67" cy="43" r="11" fill="#F2D1AE" stroke="#8FBF9F" strokeWidth="1.5" />
          <circle cx="64" cy="42" r="1.5" fill="#17221D" />
          <circle cx="70" cy="42" r="1.5" fill="#17221D" />
          <circle cx="67" cy="47" r="2" fill="none" stroke="#573B35" />
          <path d="M54 19 L58 28 L50 25 L44 34 L48 24 L42 19 L52 21 Z" fill="#F2C14E" />
          <rect x="88" y="33" width="48" height="13" rx="6.5" fill="#142019" stroke="#D97777" />
          <text x="112" y="42" textAnchor="middle" fill="#EEF3EF" fontSize="5.5" fontFamily="sans-serif" fontWeight="700">TINY TINGLE!</text>
          <path d="M92 57 C106 46 117 67 132 55" fill="none" stroke="#8FBF9F" strokeWidth="1.5" />
          <circle cx="105" cy="57" r="2" fill="#F2C14E" />
        </svg>
      )}

      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#0E1512]/85 border border-[#26362E] font-mono text-[11px] text-[#9BB0A5]">
        {ratioLabel}
      </span>

      <span className="absolute bottom-2 right-2 w-8 h-8 rounded-lg bg-[#8FBF9F] text-[#0E1512] flex items-center justify-center shadow-sm group-hover:bg-[#9FCBAE] transition-colors">
        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
      </span>
    </div>
  );
}
