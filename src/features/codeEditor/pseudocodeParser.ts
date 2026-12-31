import { generateCaptionsFromSceneNarrations } from '../../shared/captions/subtitleParser';
import {
  createBlankProject,
  createDefaultCaptionStyle,
  createDefaultStudioLights,
  createDefaultTracks,
} from '../../shared/presets/demoProjects';
import { getStylePreset } from '../../shared/presets/stylePresets';
import { computeProjectDuration, sanitizeText } from '../../shared/storage/projectValidation';
import type {
  AssetItem,
  Camera3DConfig,
  MotionPreset,
  ProceduralModelKind,
  Project,
  Scene,
  SceneObject,
  ShapeKind,
  StylePresetId,
  TextAnimationPreset,
  TransitionType,
} from '../../shared/types/project';
import type { ParseDiagnostic, ParsedCodeProjectResult, ScriptProjectOutput } from './types';

const FORMAT_MAP: Record<string, { width: number; height: number }> = {
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
  '720P': { width: 1280, height: 720 },
};

const TEXT_ANIM_MAP: Record<string, TextAnimationPreset> = {
  FADE_IN: 'fade_in',
  TYPEWRITER: 'typewriter',
  WORD_REVEAL: 'word_reveal',
  LETTER_REVEAL: 'letter_reveal',
  POP_UP: 'pop_up',
  FLOATING: 'floating',
  TRACKING: 'tracking',
  HIGHLIGHT: 'highlight',
};

const MOTION_PRESET_MAP: Record<string, MotionPreset> = {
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

const CAMERA_MAP: Record<string, Camera3DConfig['movement']> = {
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

const TRANSITION_MAP: Record<string, TransitionType> = {
  CUT: 'cut',
  FADE: 'fade',
  CROSS_DISSOLVE: 'cross_dissolve',
  SLIDE_LEFT: 'slide_left',
  SLIDE_RIGHT: 'slide_right',
  ZOOM: 'zoom',
  WIPE: 'wipe',
};

const SHAPE_MAP: Record<string, ShapeKind> = {
  CIRCLE: 'circle',
  RECTANGLE: 'rectangle',
  ARROW: 'arrow',
  LINE: 'line',
  CONNECTING_PATH: 'connecting_path',
  DIAGRAM_BOX: 'diagram_box',
  FLOWCHART: 'flowchart',
  PROGRESS_RING: 'progress_ring',
};

function isHexColor(val: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(val);
}

/**
 * Tokenizes a single pseudocode line preserving quoted strings.
 */
function tokenizeLine(line: string): string[] {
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

function unquote(token: string | undefined): string | null {
  if (!token) return null;
  if (token.length >= 2 && token.startsWith('"') && token.endsWith('"')) {
    return token.slice(1, -1);
  }
  return null;
}

function parseCoords(raw: string | undefined): [number, number] | null {
  if (!raw) return null;
  const parts = raw.split(',').map((n) => Number(n));
  if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return null;
  }
  return [parts[0], parts[1]];
}

function resolveModelSource(
  rawPath: string,
  availableAssets: AssetItem[],
  line: number,
  diagnostics: ParseDiagnostic[],
): { modelKind: ProceduralModelKind; assetId?: string; displayName: string } {
  const clean = rawPath.trim();
  const baseName = clean.split('/').pop()?.toLowerCase() ?? clean.toLowerCase();

  // First check exact or filename match against local IndexedDB Asset Library
  const matchedAsset = availableAssets.find(
    (a) =>
      a.category === 'model3d' &&
      (a.name.toLowerCase() === baseName || a.name.toLowerCase() === clean.toLowerCase()),
  );
  if (matchedAsset) {
    const isObj = matchedAsset.extension.toLowerCase() === 'obj' || baseName.endsWith('.obj');
    return {
      modelKind: isObj ? 'imported_obj' : 'imported_glb',
      assetId: matchedAsset.id,
      displayName: matchedAsset.name,
    };
  }

  // Fallback cleanly to matching built-in procedural 3D rigs so scripts render out-of-the-box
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

/**
 * Parses MotionForge Pseudocode into the unified internal Project & Scene schema,
 * returning line-numbered diagnostics for any invalid syntax or values.
 */
export function parsePseudocodeToProject(
  source: string,
  availableAssets: AssetItem[] = [],
): ParsedCodeProjectResult {
  const diagnostics: ParseDiagnostic[] = [];
  const lines = source.replace(/\r\n/g, '\n').split('\n');

  let projectTitle = 'Pseudocode Production';
  let width = 1080;
  let height = 1920;
  let fps: 24 | 30 | 60 = 30;
  let stylePresetId: StylePresetId = 'scientific_explainer';

  const scenes: Scene[] = [];
  let activeScene: Scene | null = null;
  let activeSceneStartLine = 0;

  const ensureInScene = (lineNum: number, cmd: string): boolean => {
    if (!activeScene) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        message: `"${cmd}" must appear inside a SCENE ... END block.`,
      });
      return false;
    }
    return true;
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1;
    const rawLine = lines[idx].trim();
    if (!rawLine || rawLine.startsWith('#') || rawLine.startsWith('//')) {
      continue;
    }

    const tokens = tokenizeLine(rawLine);
    if (tokens.length === 0) continue;

    const cmd = tokens[0].toUpperCase();

    if (cmd === 'PROJECT') {
      const title = unquote(tokens[1]);
      if (!title) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'PROJECT requires a quoted title, e.g. PROJECT "Eye Explainer".',
        });
      } else {
        projectTitle = sanitizeText(title, 'Pseudocode Production', 100);
      }
      continue;
    }

    if (cmd === 'FORMAT') {
      const rawFmt = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
      if (FORMAT_MAP[rawFmt]) {
        width = FORMAT_MAP[rawFmt].width;
        height = FORMAT_MAP[rawFmt].height;
      } else if (/^\d{3,4}X\d{3,4}$/.test(rawFmt)) {
        const [w, h] = rawFmt.split('X').map(Number);
        if (w >= 320 && w <= 4096 && h >= 320 && h <= 4096) {
          width = w;
          height = h;
        } else {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: 'FORMAT dimensions must be between 320 and 4096 pixels.',
          });
        }
      } else {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Unsupported FORMAT "${tokens[1] ?? ''}". Use 9:16, 16:9, 1:1, 720p, or WIDTHxHEIGHT.`,
        });
      }
      continue;
    }

    if (cmd === 'FPS') {
      const num = Number(tokens[1]);
      if (num === 24 || num === 30 || num === 60) {
        fps = num;
      } else {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Unsupported FPS "${tokens[1] ?? ''}". Allowed values are 24, 30, or 60.`,
        });
      }
      continue;
    }

    if (cmd === 'STYLE') {
      const val = (unquote(tokens[1]) ?? tokens[1] ?? '').toLowerCase() as StylePresetId;
      const preset = getStylePreset(val);
      stylePresetId = preset.id;
      continue;
    }

    if (cmd === 'SCENE') {
      if (activeScene) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Nested SCENE is not allowed. Close the scene opened at line ${activeSceneStartLine} with END first.`,
        });
        continue;
      }
      const sceneName = unquote(tokens[1]);
      if (!sceneName) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'SCENE requires a quoted name, e.g. SCENE "Introduction" DURATION 5.',
        });
        continue;
      }
      let duration = 5;
      const durIdx = tokens.findIndex((t) => t.toUpperCase() === 'DURATION');
      if (durIdx !== -1) {
        const parsedDur = Number(tokens[durIdx + 1]);
        if (!Number.isFinite(parsedDur) || parsedDur <= 0 || parsedDur > 300) {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: 'SCENE DURATION must be a positive number between 0.5 and 300 seconds.',
          });
        } else {
          duration = parsedDur;
        }
      }
      const preset = getStylePreset(stylePresetId);
      activeScene = {
        id: `scene_code_${scenes.length + 1}`,
        name: sanitizeText(sceneName, `Scene ${scenes.length + 1}`, 80),
        duration,
        engine: '2d',
        sceneType: '2d_motion_graphics',
        backgroundColor: preset.backgroundColor,
        backgroundGradientTo: preset.backgroundGradientTo,
        narration: '',
        objects: [],
        camera: {
          type: 'perspective',
          position: [0, 0.25, 4.9],
          target: [0, 0, 0],
          fov: 42,
          movement: 'static',
          keyframes: [],
        },
        lights: createDefaultStudioLights(),
        transitionIn: scenes.length === 0 ? { type: 'cut', duration: 0 } : { type: 'cross_dissolve', duration: 0.5 },
        stylePresetId,
      };
      activeSceneStartLine = lineNum;
      continue;
    }

    if (cmd === 'END') {
      if (!activeScene) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'Unexpected END without a matching SCENE block.',
        });
      } else {
        scenes.push(activeScene);
        activeScene = null;
      }
      continue;
    }

    if (cmd === 'BACKGROUND') {
      if (!ensureInScene(lineNum, 'BACKGROUND')) continue;
      const hex1 = unquote(tokens[1]) ?? tokens[1] ?? '';
      if (!isHexColor(hex1)) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Invalid BACKGROUND hex color "${hex1}". Expected 6-digit hex like "#FDF8EE".`,
        });
        continue;
      }
      activeScene!.backgroundColor = hex1;
      activeScene!.backgroundGradientTo = undefined;
      const toIdx = tokens.findIndex((t) => t.toUpperCase() === 'TO');
      if (toIdx !== -1) {
        const hex2 = unquote(tokens[toIdx + 1]) ?? tokens[toIdx + 1] ?? '';
        if (isHexColor(hex2)) {
          activeScene!.backgroundGradientTo = hex2;
        } else {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: `Invalid gradient hex color "${hex2}" after TO.`,
          });
        }
      }
      continue;
    }

    if (cmd === 'TRANSITION') {
      if (!ensureInScene(lineNum, 'TRANSITION')) continue;
      const typeKey = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
      const mapped = TRANSITION_MAP[typeKey];
      if (!mapped) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Unknown TRANSITION "${tokens[1] ?? ''}". Allowed: CUT, FADE, CROSS_DISSOLVE, SLIDE_LEFT, SLIDE_RIGHT, ZOOM, WIPE.`,
        });
        continue;
      }
      let dur = 0.5;
      const dIdx = tokens.findIndex((t) => t.toUpperCase() === 'DURATION');
      if (dIdx !== -1) {
        const n = Number(tokens[dIdx + 1]);
        if (Number.isFinite(n) && n >= 0 && n <= 5) dur = n;
      }
      activeScene!.transitionIn = { type: mapped, duration: mapped === 'cut' ? 0 : dur };
      continue;
    }

    if (cmd === 'NARRATION') {
      if (!ensureInScene(lineNum, 'NARRATION')) continue;
      const text = unquote(tokens[1]);
      if (!text) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'NARRATION requires a quoted script string.',
        });
        continue;
      }
      activeScene!.narration = activeScene!.narration
        ? `${activeScene!.narration} ${sanitizeText(text, '', 800)}`
        : sanitizeText(text, '', 800);
      continue;
    }

    if (cmd === 'TEXT') {
      if (!ensureInScene(lineNum, 'TEXT')) continue;
      const content = unquote(tokens[1]);
      if (!content) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'TEXT requires a quoted string, e.g. TEXT "THE HUMAN EYE".',
        });
        continue;
      }
      let x = 50;
      let y = activeScene!.objects.some((o) => o.kind === 'text') ? 60 : 42;
      let fontSize = 62;
      // Pick legible contrast automatically based on background luminance
      const bgHex = activeScene!.backgroundColor.replace('#', '');
      const r = parseInt(bgHex.slice(0, 2), 16) || 0;
      const g = parseInt(bgHex.slice(2, 4), 16) || 0;
      const b = parseInt(bgHex.slice(4, 6), 16) || 0;
      const isLightBg = (r * 299 + g * 587 + b * 114) / 1000 > 155;
      let color = isLightBg ? '#0f172a' : '#f8fafc';
      let start = 0;
      let duration = activeScene!.duration;

      for (let i = 2; i < tokens.length; i++) {
        const key = tokens[i].toUpperCase();
        if (key === 'AT' && tokens[i + 1]) {
          const coords = parseCoords(tokens[i + 1]);
          if (coords) {
            [x, y] = coords;
          } else {
            diagnostics.push({ line: lineNum, severity: 'error', message: `Invalid AT coordinates "${tokens[i + 1]}". Use x,y (0-100).` });
          }
          i++;
        } else if (key === 'SIZE' && tokens[i + 1]) {
          const s = Number(tokens[i + 1]);
          if (Number.isFinite(s) && s >= 12 && s <= 240) fontSize = s;
          i++;
        } else if (key === 'COLOR' && tokens[i + 1]) {
          const c = unquote(tokens[i + 1]) ?? tokens[i + 1];
          if (isHexColor(c)) color = c;
          else diagnostics.push({ line: lineNum, severity: 'error', message: `Invalid TEXT COLOR "${c}".` });
          i++;
        } else if (key === 'START' && tokens[i + 1]) {
          const s = Number(tokens[i + 1]);
          if (Number.isFinite(s) && s >= 0) start = Math.min(activeScene!.duration - 0.2, s);
          i++;
        } else if (key === 'DURATION' && tokens[i + 1]) {
          const d = Number(tokens[i + 1]);
          if (Number.isFinite(d) && d > 0) duration = Math.min(activeScene!.duration - start, d);
          i++;
        }
      }

      const preset = getStylePreset(stylePresetId);
      const textObj: SceneObject = {
        id: `obj_code_txt_${scenes.length + 1}_${activeScene!.objects.length + 1}`,
        name: sanitizeText(content, 'Text Layer', 32),
        kind: 'text',
        trackId: 'track_text',
        start,
        duration,
        visible: true,
        locked: false,
        x,
        y,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color,
        secondaryColor: preset.accentColor,
        motionPreset: 'none',
        keyframes: [],
        text: sanitizeText(content, '', 300),
        fontFamily: preset.fontFamily,
        fontSize,
        fontWeight: 700,
        textAlign: 'center',
        textAnimation: 'fade_in',
      };
      activeScene!.objects.push(textObj);
      continue;
    }

    if (cmd === 'CALLOUT' || cmd === 'LOWER_THIRD') {
      const isLowerThird = cmd === 'LOWER_THIRD';
      if (!ensureInScene(lineNum, cmd)) continue;
      const title = unquote(tokens[1]);
      if (!title) {
        diagnostics.push({ line: lineNum, severity: 'error', message: `${cmd} requires a quoted title.` });
        continue;
      }
      const detail = unquote(tokens[2]) ?? '';
      let x = isLowerThird ? 8 : 50;
      let y = isLowerThird ? 82 : 76;
      const atIdx = tokens.findIndex((t) => t.toUpperCase() === 'AT');
      if (atIdx !== -1) {
        const coords = parseCoords(tokens[atIdx + 1]);
        if (coords) [x, y] = coords;
      }
      const preset = getStylePreset(stylePresetId);
      activeScene!.objects.push({
        id: `obj_code_cal_${scenes.length + 1}_${activeScene!.objects.length + 1}`,
        name: sanitizeText(title, 'Callout', 32),
        kind: 'educational',
        trackId: 'track_2d',
        start: 0.3,
        duration: Math.max(0.8, activeScene!.duration - 0.5),
        visible: true,
        locked: false,
        x,
        y,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: preset.accentColor,
        motionPreset: 'slide',
        keyframes: [],
        educationalKind: isLowerThird ? 'lower_third' : 'callout_bubble',
        title: sanitizeText(title, 'Callout', 80),
        subtitle: sanitizeText(detail, '', 140) || undefined,
        ...(isLowerThird ? {} : { targetX: 72, targetY: 34 }),
      });
      continue;
    }

    if (cmd === 'SHAPE') {
      if (!ensureInScene(lineNum, 'SHAPE')) continue;
      const kindKey = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
      const shapeKind = SHAPE_MAP[kindKey];
      if (!shapeKind) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Unknown SHAPE "${tokens[1] ?? ''}". Allowed: CIRCLE, RECTANGLE, ARROW, LINE, PROGRESS_RING, DIAGRAM_BOX.`,
        });
        continue;
      }
      const preset = getStylePreset(stylePresetId);
      let x = 50;
      let y = 55;
      let color = preset.accentColor;
      let labelText: string | undefined = unquote(tokens[2]) ?? undefined;
      const atIdx = tokens.findIndex((t) => t.toUpperCase() === 'AT');
      if (atIdx !== -1) {
        const coords = parseCoords(tokens[atIdx + 1]);
        if (coords) [x, y] = coords;
      }
      const colorIdx = tokens.findIndex((t) => t.toUpperCase() === 'COLOR');
      if (colorIdx !== -1) {
        const c = unquote(tokens[colorIdx + 1]) ?? tokens[colorIdx + 1] ?? '';
        if (isHexColor(c)) color = c;
      }

      activeScene!.objects.push({
        id: `obj_code_shp_${scenes.length + 1}_${activeScene!.objects.length + 1}`,
        name: labelText || `${shapeKind} Shape`,
        kind: 'shape',
        trackId: 'track_2d',
        start: 0.2,
        duration: Math.max(0.8, activeScene!.duration - 0.3),
        visible: true,
        locked: false,
        x,
        y,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color,
        motionPreset: 'spring',
        keyframes: [],
        shapeKind,
        width: shapeKind === 'circle' || shapeKind === 'progress_ring' ? 24 : 38,
        height: shapeKind === 'line' || shapeKind === 'arrow' ? 4 : 20,
        strokeWidth: 4,
        filled: shapeKind === 'rectangle' || shapeKind === 'diagram_box',
        progress: shapeKind === 'progress_ring' ? 0.8 : undefined,
        labelText,
      });
      continue;
    }

    if (cmd === 'IMAGE') {
      if (!ensureInScene(lineNum, 'IMAGE')) continue;
      const rawSrc = unquote(tokens[1]);
      if (!rawSrc) {
        diagnostics.push({ line: lineNum, severity: 'error', message: 'IMAGE requires a quoted asset filename.' });
        continue;
      }
      const base = rawSrc.split('/').pop()?.toLowerCase() ?? rawSrc.toLowerCase();
      const matched = availableAssets.find(
        (a) => a.category === 'image' && (a.name.toLowerCase() === base || a.name.toLowerCase() === rawSrc.toLowerCase()),
      );
      if (!matched) {
        diagnostics.push({
          line: lineNum,
          severity: 'warning',
          message: `Image "${rawSrc}" not found in local Asset Library. Import it in Assets to display it.`,
        });
      }
      activeScene!.objects.push({
        id: `obj_code_img_${scenes.length + 1}_${activeScene!.objects.length + 1}`,
        name: matched?.name ?? base,
        kind: 'image',
        trackId: 'track_video',
        start: 0,
        duration: activeScene!.duration,
        visible: true,
        locked: false,
        x: 50,
        y: 50,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        opacity: 1,
        color: '#ffffff',
        motionPreset: 'fade',
        keyframes: [],
        assetId: matched?.id ?? '',
        width: 60,
        height: 45,
        fit: 'contain',
      });
      continue;
    }

    if (cmd === 'MODEL') {
      if (!ensureInScene(lineNum, 'MODEL')) continue;
      const rawModel = unquote(tokens[1]);
      if (!rawModel) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'MODEL requires a quoted asset path or procedural id, e.g. MODEL "assets/eyeball.glb".',
        });
        continue;
      }
      const resolved = resolveModelSource(rawModel, availableAssets, lineNum, diagnostics);
      let scale = 1;
      let color = '#38bdf8';
      const scaleIdx = tokens.findIndex((t) => t.toUpperCase() === 'SCALE');
      if (scaleIdx !== -1) {
        const s = Number(tokens[scaleIdx + 1]);
        if (Number.isFinite(s) && s > 0.1 && s <= 5) scale = s;
      }
      const colorIdx = tokens.findIndex((t) => t.toUpperCase() === 'COLOR');
      if (colorIdx !== -1) {
        const c = unquote(tokens[colorIdx + 1]) ?? tokens[colorIdx + 1] ?? '';
        if (isHexColor(c)) color = c;
      }

      activeScene!.engine = activeScene!.objects.length > 0 ? 'mixed' : 'threejs';
      activeScene!.sceneType = activeScene!.engine === 'mixed' ? 'mixed_2d_3d' : '3d_animation';
      activeScene!.objects.push({
        id: `obj_code_3d_${scenes.length + 1}_${activeScene!.objects.length + 1}`,
        name: resolved.displayName,
        kind: 'model3d',
        trackId: 'track_3d',
        start: 0,
        duration: activeScene!.duration,
        visible: true,
        locked: false,
        x: 0,
        y: 0,
        z: 0,
        rotationX: 0,
        rotationY: 0,
        rotationZ: 0,
        scaleX: scale,
        scaleY: scale,
        scaleZ: scale,
        opacity: 1,
        color,
        motionPreset: 'none',
        keyframes: [],
        modelKind: resolved.modelKind,
        assetId: resolved.assetId,
        autoRotateSpeed: 0,
        roughness: 0.32,
        metalness: 0.12,
      });
      continue;
    }

    if (cmd === 'ROTATE') {
      if (!ensureInScene(lineNum, 'ROTATE')) continue;
      const axis = (tokens[1] ?? '').toUpperCase();
      const degrees = Number(tokens[2]);
      if (!['X', 'Y', 'Z'].includes(axis) || !Number.isFinite(degrees)) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'ROTATE syntax: ROTATE X|Y|Z <degrees> [DURATION <seconds>].',
        });
        continue;
      }
      let dur = activeScene!.duration;
      const dIdx = tokens.findIndex((t) => t.toUpperCase() === 'DURATION');
      if (dIdx !== -1) {
        const parsed = Number(tokens[dIdx + 1]);
        if (Number.isFinite(parsed) && parsed > 0) dur = Math.min(activeScene!.duration, parsed);
      }
      const target = [...activeScene!.objects].reverse().find((o) => o.kind === 'model3d') ??
        activeScene!.objects[activeScene!.objects.length - 1];
      if (!target) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: 'ROTATE must follow a MODEL, SHAPE, or TEXT instruction in the same scene.',
        });
        continue;
      }
      const prop = axis === 'X' ? 'rotationX' : axis === 'Y' ? 'rotationY' : 'rotationZ';
      target.keyframes.push(
        { id: `kf_${lineNum}_0`, time: 0, property: prop, value: 0, easing: 'linear' },
        { id: `kf_${lineNum}_1`, time: dur, property: prop, value: degrees, easing: 'ease_in_out' },
      );
      continue;
    }

    if (cmd === 'ANIMATE') {
      if (!ensureInScene(lineNum, 'ANIMATE')) continue;
      const targetKind = (tokens[1] ?? '').toUpperCase();
      const effectKey = (tokens[2] ?? '').toUpperCase();
      let dur = 1.5;
      const dIdx = tokens.findIndex((t) => t.toUpperCase() === 'DURATION');
      if (dIdx !== -1) {
        const parsed = Number(tokens[dIdx + 1]);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          diagnostics.push({ line: lineNum, severity: 'error', message: 'ANIMATE DURATION must be a positive number.' });
          continue;
        }
        dur = Math.min(activeScene!.duration, parsed);
      }

      if (targetKind === 'TEXT') {
        const lastText = [...activeScene!.objects].reverse().find((o) => o.kind === 'text');
        if (!lastText || lastText.kind !== 'text') {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: 'ANIMATE TEXT requires a preceding TEXT instruction in this scene.',
          });
          continue;
        }
        const mappedText = TEXT_ANIM_MAP[effectKey];
        const mappedMotion = MOTION_PRESET_MAP[effectKey];
        if (!mappedText && !mappedMotion) {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: `Unknown text animation "${tokens[2] ?? ''}". Allowed: FADE_IN, TYPEWRITER, WORD_REVEAL, LETTER_REVEAL, POP_UP, FLOATING, TRACKING, HIGHLIGHT.`,
          });
          continue;
        }
        if (mappedText) lastText.textAnimation = mappedText;
        if (effectKey === 'FADE_IN') {
          lastText.keyframes.push(
            { id: `kf_${lineNum}_op0`, time: 0, property: 'opacity', value: 0, easing: 'linear' },
            { id: `kf_${lineNum}_op1`, time: dur, property: 'opacity', value: 1, easing: 'ease_out' },
          );
        } else if (mappedMotion) {
          lastText.motionPreset = mappedMotion;
        }
      } else {
        const lastObj = activeScene!.objects[activeScene!.objects.length - 1];
        if (!lastObj) {
          diagnostics.push({ line: lineNum, severity: 'error', message: 'ANIMATE requires a preceding element in this scene.' });
          continue;
        }
        const mappedMotion = MOTION_PRESET_MAP[effectKey];
        if (!mappedMotion) {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            message: `Unknown animation preset "${tokens[2] ?? ''}".`,
          });
          continue;
        }
        lastObj.motionPreset = mappedMotion;
      }
      continue;
    }

    if (cmd === 'CAMERA') {
      if (!ensureInScene(lineNum, 'CAMERA')) continue;
      const moveKey = (tokens[1] ?? '').toUpperCase();
      const movement = CAMERA_MAP[moveKey];
      if (!movement) {
        diagnostics.push({
          line: lineNum,
          severity: 'error',
          message: `Unknown CAMERA movement "${tokens[1] ?? ''}". Allowed: ZOOM_IN, SLOW_PUSH_IN, ORBIT_360, PAN_LEFT_TO_RIGHT, TOP_DOWN_TILT, STATIC.`,
        });
        continue;
      }
      activeScene!.camera.movement = movement;
      const dIdx = tokens.findIndex((t) => t.toUpperCase() === 'DURATION');
      if (dIdx !== -1 && moveKey === 'ZOOM_IN') {
        const dur = Number(tokens[dIdx + 1]);
        if (Number.isFinite(dur) && dur > 0) {
          activeScene!.camera.keyframes.push(
            { id: `kf_cam_${lineNum}_0`, time: 0, property: 'cameraZ', value: 5.4, easing: 'linear' },
            {
              id: `kf_cam_${lineNum}_1`,
              time: Math.min(activeScene!.duration, dur),
              property: 'cameraZ',
              value: 3.6,
              easing: 'ease_in_out',
            },
          );
        }
      }
      const fovIdx = tokens.findIndex((t) => t.toUpperCase() === 'FOV');
      if (fovIdx !== -1) {
        const fov = Number(tokens[fovIdx + 1]);
        if (Number.isFinite(fov) && fov >= 20 && fov <= 90) activeScene!.camera.fov = fov;
      }
      continue;
    }

    diagnostics.push({
      line: lineNum,
      severity: 'error',
      message: `Unknown instruction "${tokens[0]}". Supported commands: PROJECT, FORMAT, FPS, STYLE, SCENE, BACKGROUND, TEXT, ANIMATE, SHAPE, CALLOUT, LOWER_THIRD, IMAGE, MODEL, ROTATE, CAMERA, TRANSITION, NARRATION, END.`,
    });
  }

  if (activeScene) {
    diagnostics.push({
      line: activeSceneStartLine,
      severity: 'error',
      message: `Unclosed SCENE "${activeScene.name}" opened on line ${activeSceneStartLine}. Add END to close the scene.`,
    });
  }

  if (scenes.length === 0 && !diagnostics.some((d) => d.severity === 'error')) {
    diagnostics.push({
      line: 1,
      severity: 'error',
      message: 'Add at least one SCENE "Name" DURATION 5 ... END block.',
    });
  }

  const hasErrors = diagnostics.some((d) => d.severity === 'error');
  if (hasErrors) {
    return { ok: false, project: null, diagnostics };
  }

  // Normalize mixed engine if a 3D scene also has 2D objects
  const finalizedScenes = scenes.map((s) => {
    const has3d = s.objects.some((o) => o.kind === 'model3d');
    const has2d = s.objects.some((o) => o.kind !== 'model3d');
    if (has3d && has2d) {
      return { ...s, engine: 'mixed' as const, sceneType: 'mixed_2d_3d' as const };
    }
    return s;
  });

  const now = new Date().toISOString();
  const preset = getStylePreset(stylePresetId);
  const project: Project = {
    projectId: `proj_code_${Date.now()}`,
    name: projectTitle,
    version: 1,
    fps,
    width,
    height,
    duration: computeProjectDuration(finalizedScenes),
    createdAt: now,
    updatedAt: now,
    thumbnailAccent: preset.accentColor,
    thumbnailLabel: `${width > height ? '16:9' : width === height ? '1:1' : '9:16'} Code Production`,
    scenes: finalizedScenes,
    tracks: createDefaultTracks(),
    assets: finalizedScenes.flatMap((s) =>
      s.objects
        .map((o) => ('assetId' in o && o.assetId ? o.assetId : ''))
        .filter(Boolean),
    ),
    audioClips: [],
    captions: generateCaptionsFromSceneNarrations(finalizedScenes),
    captionStyle: createDefaultCaptionStyle(),
    settings: {
      stylePresetId,
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };

  return { ok: true, project, diagnostics };
}

/**
 * Converts a validated sandboxed ScriptProjectOutput into the exact shared Project format.
 */
export function convertScriptOutputToProject(
  output: ScriptProjectOutput,
  availableAssets: AssetItem[] = [],
): ParsedCodeProjectResult {
  const diagnostics: ParseDiagnostic[] = [];
  if (!output || typeof output !== 'object' || !Array.isArray(output.scenes) || output.scenes.length === 0) {
    return {
      ok: false,
      project: null,
      diagnostics: [{ line: 1, severity: 'error', message: 'Script must define at least one scene via studio.scene(...).' }],
    };
  }

  const stylePresetId = getStylePreset(output.style as StylePresetId | undefined).id;
  const width = Math.max(320, Math.min(4096, Math.round(Number(output.width) || 1080)));
  const height = Math.max(320, Math.min(4096, Math.round(Number(output.height) || 1920)));
  const rawFps = Number(output.fps);
  const fps: 24 | 30 | 60 = rawFps === 24 || rawFps === 60 ? rawFps : 30;

  const base = createBlankProject({
    name: sanitizeText(output.title, 'Scripted Studio Video', 100),
    width,
    height,
    fps,
    stylePresetId,
  });

  const scenes: Scene[] = output.scenes.slice(0, 20).map((sc, idx) => {
    const duration = Math.max(1, Math.min(300, Number(sc.duration) || 5));
    const objects: SceneObject[] = [];
    const bg = sc.backgroundColor && isHexColor(sc.backgroundColor) ? sc.backgroundColor : '#0f131b';

    for (const el of sc.elements ?? []) {
      if (el.kind === 'text') {
        const animKey = String(el.animation || 'fade_in').toUpperCase();
        const anim = TEXT_ANIM_MAP[animKey] ?? 'fade_in';
        const kfs =
          animKey === 'FADE_IN' && el.animateDuration
            ? [
                { id: `kf_sc_${idx}_${objects.length}_0`, time: 0, property: 'opacity' as const, value: 0, easing: 'linear' as const },
                {
                  id: `kf_sc_${idx}_${objects.length}_1`,
                  time: Math.min(duration, Math.max(0.2, el.animateDuration)),
                  property: 'opacity' as const,
                  value: 1,
                  easing: 'ease_out' as const,
                },
              ]
            : [];
        objects.push({
          id: `obj_js_txt_${idx}_${objects.length}`,
          name: sanitizeText(el.text, 'Text', 32),
          kind: 'text',
          trackId: 'track_text',
          start: Math.max(0, Number(el.start) || 0),
          duration: Math.min(duration, Math.max(0.5, Number(el.duration) || duration)),
          visible: true,
          locked: false,
          x: Number.isFinite(el.x) ? Number(el.x) : 50,
          y: Number.isFinite(el.y) ? Number(el.y) : 45,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: el.color && isHexColor(el.color) ? el.color : '#f8fafc',
          motionPreset: 'none',
          keyframes: kfs,
          text: sanitizeText(el.text, 'Untitled', 300),
          fontFamily: getStylePreset(stylePresetId).fontFamily,
          fontSize: Math.max(16, Math.min(180, Number(el.fontSize) || 58)),
          fontWeight: 700,
          textAlign: 'center',
          textAnimation: anim,
        });
      } else if (el.kind === 'model') {
        const resolved = resolveModelSource(el.src, availableAssets, idx + 1, diagnostics);
        const s = Math.max(0.2, Math.min(4, Number(el.scale) || 1));
        const kfs =
          el.rotateAxis && Number.isFinite(el.rotateDegrees)
            ? [
                {
                  id: `kf_js_rot_${idx}_0`,
                  time: 0,
                  property: (el.rotateAxis === 'X' ? 'rotationX' : el.rotateAxis === 'Z' ? 'rotationZ' : 'rotationY') as 'rotationX' | 'rotationY' | 'rotationZ',
                  value: 0,
                  easing: 'linear' as const,
                },
                {
                  id: `kf_js_rot_${idx}_1`,
                  time: Math.min(duration, Math.max(0.4, Number(el.rotateDuration) || duration)),
                  property: (el.rotateAxis === 'X' ? 'rotationX' : el.rotateAxis === 'Z' ? 'rotationZ' : 'rotationY') as 'rotationX' | 'rotationY' | 'rotationZ',
                  value: Number(el.rotateDegrees),
                  easing: 'ease_in_out' as const,
                },
              ]
            : [];
        objects.push({
          id: `obj_js_3d_${idx}_${objects.length}`,
          name: resolved.displayName,
          kind: 'model3d',
          trackId: 'track_3d',
          start: 0,
          duration,
          visible: true,
          locked: false,
          x: 0,
          y: 0,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: s,
          scaleY: s,
          scaleZ: s,
          opacity: 1,
          color: el.color && isHexColor(el.color) ? el.color : '#38bdf8',
          motionPreset: MOTION_PRESET_MAP[String(el.motionPreset || 'NONE').toUpperCase()] ?? 'none',
          keyframes: kfs,
          modelKind: resolved.modelKind,
          assetId: resolved.assetId,
          autoRotateSpeed: 0,
          roughness: 0.32,
          metalness: 0.12,
        });
      } else if (el.kind === 'shape') {
        const shapeKind = SHAPE_MAP[String(el.shapeKind || 'CIRCLE').toUpperCase()] ?? 'circle';
        objects.push({
          id: `obj_js_shp_${idx}_${objects.length}`,
          name: el.label || `${shapeKind} Shape`,
          kind: 'shape',
          trackId: 'track_2d',
          start: 0.2,
          duration: Math.max(0.6, duration - 0.3),
          visible: true,
          locked: false,
          x: Number.isFinite(el.x) ? Number(el.x) : 50,
          y: Number.isFinite(el.y) ? Number(el.y) : 55,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: el.color && isHexColor(el.color) ? el.color : '#38bdf8',
          motionPreset: MOTION_PRESET_MAP[String(el.motionPreset || 'SPRING').toUpperCase()] ?? 'spring',
          keyframes: [],
          shapeKind,
          width: Number(el.width) || 26,
          height: Number(el.height) || 18,
          strokeWidth: 4,
          filled: shapeKind === 'rectangle' || shapeKind === 'diagram_box',
          labelText: el.label,
        });
      } else if (el.kind === 'callout') {
        objects.push({
          id: `obj_js_cal_${idx}_${objects.length}`,
          name: sanitizeText(el.title, 'Callout', 32),
          kind: 'educational',
          trackId: 'track_2d',
          start: 0.3,
          duration: Math.max(0.6, duration - 0.4),
          visible: true,
          locked: false,
          x: Number.isFinite(el.x) ? Number(el.x) : 50,
          y: Number.isFinite(el.y) ? Number(el.y) : 76,
          z: 0,
          rotationX: 0,
          rotationY: 0,
          rotationZ: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          opacity: 1,
          color: el.color && isHexColor(el.color) ? el.color : '#38bdf8',
          motionPreset: 'slide',
          keyframes: [],
          educationalKind: 'callout_bubble',
          title: sanitizeText(el.title, 'Callout', 80),
          subtitle: el.detail ? sanitizeText(el.detail, '', 140) : undefined,
        });
      }
    }

    const has3d = objects.some((o) => o.kind === 'model3d');
    const has2d = objects.some((o) => o.kind !== 'model3d');
    const engine: Scene['engine'] = has3d && has2d ? 'mixed' : has3d ? 'threejs' : '2d';
    const camMove = CAMERA_MAP[String(sc.camera?.movement || 'STATIC').toUpperCase()] ?? 'static';
    const transType = TRANSITION_MAP[String(sc.transition?.type || (idx === 0 ? 'CUT' : 'CROSS_DISSOLVE')).toUpperCase()] ?? 'cross_dissolve';

    return {
      id: `scene_js_${idx + 1}`,
      name: sanitizeText(sc.name, `Scene ${idx + 1}`, 80),
      duration,
      engine,
      sceneType: engine === 'mixed' ? 'mixed_2d_3d' : engine === 'threejs' ? '3d_animation' : '2d_motion_graphics',
      backgroundColor: bg,
      backgroundGradientTo: sc.backgroundGradientTo && isHexColor(sc.backgroundGradientTo) ? sc.backgroundGradientTo : undefined,
      narration: sanitizeText(sc.narration, '', 1000),
      objects,
      camera: {
        type: 'perspective',
        position: [0, 0.25, 4.9],
        target: [0, 0, 0],
        fov: Math.max(20, Math.min(90, Number(sc.camera?.fov) || 42)),
        movement: camMove,
        keyframes: [],
      },
      lights: createDefaultStudioLights(),
      transitionIn: {
        type: idx === 0 ? 'cut' : transType,
        duration: idx === 0 || transType === 'cut' ? 0 : Math.min(3, Number(sc.transition?.duration) || 0.5),
      },
      stylePresetId,
    };
  });

  const project: Project = {
    ...base,
    scenes,
    duration: computeProjectDuration(scenes),
    captions: generateCaptionsFromSceneNarrations(scenes),
  };

  return { ok: true, project, diagnostics };
}

/**
 * Serializes any existing MotionForge Project back into readable Pseudocode so users
 * can round-trip seamlessly between the Manual Editor and Code Editor.
 */
export function serializeProjectToPseudocode(project: Project): string {
  const fmt =
    project.width === 1080 && project.height === 1920
      ? '9:16'
      : project.width === 1920 && project.height === 1080
        ? '16:9'
        : project.width === 1080 && project.height === 1080
          ? '1:1'
          : `${project.width}x${project.height}`;

  const lines: string[] = [
    `PROJECT "${project.name.replace(/"/g, "'")}"`,
    `FORMAT ${fmt}`,
    `FPS ${project.fps}`,
    `STYLE ${project.settings.stylePresetId}`,
    '',
  ];

  for (const scene of project.scenes) {
    lines.push(`SCENE "${scene.name.replace(/"/g, "'")}" DURATION ${scene.duration}`);
    lines.push(
      scene.backgroundGradientTo
        ? `BACKGROUND "${scene.backgroundColor}" TO "${scene.backgroundGradientTo}"`
        : `BACKGROUND "${scene.backgroundColor}"`,
    );
    if (scene.transitionIn.type !== 'cut') {
      lines.push(`TRANSITION ${scene.transitionIn.type.toUpperCase()} DURATION ${scene.transitionIn.duration}`);
    }
    if (scene.narration) {
      lines.push(`NARRATION "${scene.narration.replace(/"/g, "'")}"`);
    }
    for (const obj of scene.objects) {
      if (obj.kind === 'text') {
        lines.push(
          `TEXT "${obj.text.replace(/"/g, "'")}" AT ${Math.round(obj.x)},${Math.round(obj.y)} SIZE ${Math.round(obj.fontSize)} COLOR "${obj.color}"`,
        );
        lines.push(`ANIMATE TEXT ${obj.textAnimation.toUpperCase()} DURATION 1.5`);
      } else if (obj.kind === 'model3d') {
        let ref = obj.name;
        switch (obj.modelKind) {
          case 'procedural_eyeball':
            ref = 'assets/eyeball.glb';
            break;
          case 'procedural_solar_system':
            ref = 'procedural:solar_system';
            break;
          case 'procedural_brain':
            ref = 'procedural:brain';
            break;
          case 'procedural_dna_helix':
            ref = 'procedural:dna_helix';
            break;
          case 'procedural_atom':
            ref = 'procedural:atom';
            break;
        }
        lines.push(`MODEL "${ref}" SCALE ${obj.scaleX}`);
        const rotY = obj.keyframes.find((k) => k.property === 'rotationY' && k.value !== 0);
        if (rotY) {
          lines.push(`ROTATE Y ${rotY.value} DURATION ${rotY.time}`);
        }
      } else if (obj.kind === 'shape') {
        lines.push(
          `SHAPE ${obj.shapeKind.toUpperCase()}${obj.labelText ? ` "${obj.labelText.replace(/"/g, "'")}"` : ''} AT ${Math.round(obj.x)},${Math.round(obj.y)} COLOR "${obj.color}"`,
        );
      } else if (obj.kind === 'educational') {
        const command = obj.educationalKind === 'lower_third' ? 'LOWER_THIRD' : 'CALLOUT';
        lines.push(
          `${command} "${obj.title.replace(/"/g, "'")}"${obj.subtitle ? ` "${obj.subtitle.replace(/"/g, "'")}"` : ''} AT ${Math.round(obj.x)},${Math.round(obj.y)}`,
        );
      }
    }
    if (scene.camera.movement !== 'static') {
      lines.push(`CAMERA ${scene.camera.movement.toUpperCase()} DURATION ${Math.max(2, Math.round(scene.duration * 0.7))}`);
    }
    lines.push('END');
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}
