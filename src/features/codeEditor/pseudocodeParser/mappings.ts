import type { AssetItem, Camera3DConfig, MotionPreset, ProceduralModelKind, ShapeKind, TextAnimationPreset, TransitionType } from '../../../shared/types/project';
import type { ParseDiagnostic } from '../types';

export const FORMAT_MAP: Record<string, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
  '720P': { width: 1280, height: 720 },
};

export const TEXT_ANIM_MAP: Record<string, TextAnimationPreset> = {
  FADE_IN: 'fade_in',
  TYPEWRITER: 'typewriter',
  WORD_REVEAL: 'word_reveal',
  LETTER_REVEAL: 'letter_reveal',
  POP_UP: 'pop_up',
  FLOATING: 'floating',
  TRACKING: 'tracking',
  HIGHLIGHT: 'highlight',
};

export const MOTION_PRESET_MAP: Record<string, MotionPreset> = {
  NONE: 'none',
  ZOOM: 'zoom',
  ZOOM_IN: 'zoom',
  PAN: 'pan',
  ROTATE: 'rotate',
  SCALE: 'scale',
  BOUNCE: 'bounce',
  SPRING: 'spring',
  FADE: 'fade',
  FADE_IN: 'fade',
  SLIDE: 'slide',
  MASK_REVEAL: 'mask_reveal',
  PATH_ANIMATION: 'path_animation',
};

export const CAMERA_MAP: Record<string, Camera3DConfig['movement']> = {
  STATIC: 'static',
  ZOOM_IN: 'slow_push_in',
  SLOW_PUSH_IN: 'slow_push_in',
  ORBIT_360: 'orbit_360',
  ORBIT: 'orbit_360',
  PAN_LEFT_TO_RIGHT: 'pan_left_to_right',
  PAN: 'pan_left_to_right',
  TOP_DOWN_TILT: 'top_down_tilt',
  TILT: 'top_down_tilt',
};

export const TRANSITION_MAP: Record<string, TransitionType> = {
  CUT: 'cut',
  FADE: 'fade',
  CROSS_DISSOLVE: 'cross_dissolve',
  SLIDE_LEFT: 'slide_left',
  SLIDE_RIGHT: 'slide_right',
  ZOOM: 'zoom',
  WIPE: 'wipe',
};

export const SHAPE_MAP: Record<string, ShapeKind> = {
  CIRCLE: 'circle',
  RECTANGLE: 'rectangle',
  ARROW: 'arrow',
  LINE: 'line',
  CONNECTING_PATH: 'connecting_path',
  DIAGRAM_BOX: 'diagram_box',
  FLOWCHART: 'flowchart',
  PROGRESS_RING: 'progress_ring',
};

export function isHexColor(value: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export function tokenizeLine(line: string): string[] {
  const tokens: string[] = [];
  const regex = /"([^"\\]*(?:\\.[^"\\]*)*)"|'([^'\\]*(?:\\.[^'\\]*)*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(line)) !== null) {
    if (match[1] !== undefined) {
      tokens.push(`"${match[1].replace(/\\"/g, '"')}"`);
    } else if (match[2] !== undefined) {
      tokens.push(`"${match[2].replace(/\\'/g, "'")}"`);
    } else if (match[3] !== undefined) {
      tokens.push(match[3]);
    }
  }
  return tokens;
}

export function unquote(token: string | undefined): string | null {
  if (!token) return null;
  if (token.length >= 2 && token.startsWith('"') && token.endsWith('"')) {
    return token.slice(1, -1);
  }
  return null;
}

export function parseCoords(raw: string | undefined): [number, number] | null {
  if (!raw) return null;
  const parts = raw.split(',').map(Number);
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return null;
  }
  return [parts[0], parts[1]];
}

export function resolveModelSource(
  rawPath: string,
  availableAssets: AssetItem[],
  line: number,
  diagnostics: ParseDiagnostic[],
): { modelKind: ProceduralModelKind; assetId?: string; displayName: string } {
  const clean = rawPath.trim();
  const baseName = clean.split('/').pop()?.toLowerCase() ?? clean.toLowerCase();
  const matchedAsset = availableAssets.find(
    (asset) =>
      asset.category === 'model3d' &&
      (asset.name.toLowerCase() === baseName || asset.name.toLowerCase() === clean.toLowerCase()),
  );
  if (matchedAsset) {
    const isObj = matchedAsset.extension.toLowerCase() === 'obj' || baseName.endsWith('.obj');
    return {
      modelKind: isObj ? 'imported_obj' : 'imported_glb',
      assetId: matchedAsset.id,
      displayName: matchedAsset.name,
    };
  }

  const lower = clean.toLowerCase();
  if (lower.includes('dna') || lower.includes('helix')) {
    return { modelKind: 'procedural_dna_helix', displayName: baseName || 'DNA Double Helix' };
  }
  if (lower.includes('atom')) {
    return { modelKind: 'procedural_atom', displayName: baseName || 'Procedural Atom' };
  }
  if (lower.includes('eye') || lower.includes('ocular')) {
    if (lower.endsWith('.glb') || lower.endsWith('.gltf') || lower.endsWith('.obj')) {
      diagnostics.push({
        line,
        severity: 'info',
        message: `Local asset "${clean}" not found in Asset Library — mapped to built-in 3D Human Eyeball rig. Upload "${baseName}" in Assets to override.`,
      });
    }
    return { modelKind: 'procedural_eyeball', displayName: baseName || 'Procedural Eyeball' };
  }
  if (lower.includes('solar') || lower.includes('planet') || lower.includes('sun')) {
    return { modelKind: 'procedural_solar_system', displayName: baseName || 'Solar System Rig' };
  }
  if (lower.includes('brain') || lower.includes('neuron')) {
    return { modelKind: 'procedural_brain', displayName: baseName || 'Human Brain Model' };
  }
  if (lower.endsWith('.glb') || lower.endsWith('.gltf') || lower.endsWith('.obj')) {
    diagnostics.push({
      line,
      severity: 'warning',
      message: `3D model "${clean}" is not in your local Asset Library yet — using built-in 3D Sculpture placeholder until imported.`,
    });
  }
  return { modelKind: 'procedural_sculpture', displayName: baseName || '3D Kinetic Sculpture' };
}
