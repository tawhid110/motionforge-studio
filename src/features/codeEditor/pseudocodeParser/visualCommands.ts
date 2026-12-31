import { getStylePreset } from '../../../shared/presets/stylePresets';
import { sanitizeText } from '../../../shared/storage/projectValidation';
import type { SceneObject } from '../../../shared/types/project';
import { SHAPE_MAP, isHexColor, parseCoords, resolveModelSource, unquote } from './mappings';
import { ensureInScene, type PseudocodeParseState } from './state';

export function processVisualCommand(
  state: PseudocodeParseState,
  command: string,
  tokens: string[],
  line: number,
): boolean {
  if (command === 'TEXT') {
    if (!ensureInScene(state, line, command)) return true;
    const content = unquote(tokens[1]);
    if (!content) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'TEXT requires a quoted string, e.g. TEXT "THE HUMAN EYE".',
      });
      return true;
    }

    let x = 50;
    let y = state.activeScene!.objects.some((object) => object.kind === 'text') ? 60 : 42;
    let fontSize = 62;
    const backgroundHex = state.activeScene!.backgroundColor.replace('#', '');
    const red = Number.parseInt(backgroundHex.slice(0, 2), 16) || 0;
    const green = Number.parseInt(backgroundHex.slice(2, 4), 16) || 0;
    const blue = Number.parseInt(backgroundHex.slice(4, 6), 16) || 0;
    const isLightBackground = (red * 299 + green * 587 + blue * 114) / 1000 > 155;
    let color = isLightBackground ? '#0f172a' : '#f8fafc';
    let start = 0;
    let duration = state.activeScene!.duration;

    for (let index = 2; index < tokens.length; index++) {
      const key = tokens[index].toUpperCase();
      if (key === 'AT' && tokens[index + 1]) {
        const coordinates = parseCoords(tokens[index + 1]);
        if (coordinates) {
          [x, y] = coordinates;
        } else {
          state.diagnostics.push({
            line,
            severity: 'error',
            message: `Invalid AT coordinates "${tokens[index + 1]}". Use x,y (0-100).`,
          });
        }
        index++;
      } else if (key === 'SIZE' && tokens[index + 1]) {
        const size = Number(tokens[index + 1]);
        if (Number.isFinite(size) && size >= 12 && size <= 240) fontSize = size;
        index++;
      } else if (key === 'COLOR' && tokens[index + 1]) {
        const parsedColor = unquote(tokens[index + 1]) ?? tokens[index + 1];
        if (isHexColor(parsedColor)) color = parsedColor;
        else state.diagnostics.push({ line, severity: 'error', message: `Invalid TEXT COLOR "${parsedColor}".` });
        index++;
      } else if (key === 'START' && tokens[index + 1]) {
        const parsedStart = Number(tokens[index + 1]);
        if (Number.isFinite(parsedStart) && parsedStart >= 0) {
          start = Math.min(state.activeScene!.duration - 0.2, parsedStart);
        }
        index++;
      } else if (key === 'DURATION' && tokens[index + 1]) {
        const parsedDuration = Number(tokens[index + 1]);
        if (Number.isFinite(parsedDuration) && parsedDuration > 0) {
          duration = Math.min(state.activeScene!.duration - start, parsedDuration);
        }
        index++;
      }
    }

    const preset = getStylePreset(state.stylePresetId);
    const textObject: SceneObject = {
      id: `obj_code_txt_${state.scenes.length + 1}_${state.activeScene!.objects.length + 1}`,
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
    state.activeScene!.objects.push(textObject);
    return true;
  }

  if (command === 'CALLOUT' || command === 'LOWER_THIRD') {
    const isLowerThird = command === 'LOWER_THIRD';
    if (!ensureInScene(state, line, command)) return true;
    const title = unquote(tokens[1]);
    if (!title) {
      state.diagnostics.push({ line, severity: 'error', message: `${command} requires a quoted title.` });
      return true;
    }
    const detail = unquote(tokens[2]) ?? '';
    let x = isLowerThird ? 8 : 50;
    let y = isLowerThird ? 82 : 76;
    const atIndex = tokens.findIndex((token) => token.toUpperCase() === 'AT');
    if (atIndex !== -1) {
      const coordinates = parseCoords(tokens[atIndex + 1]);
      if (coordinates) [x, y] = coordinates;
    }
    const preset = getStylePreset(state.stylePresetId);
    state.activeScene!.objects.push({
      id: `obj_code_cal_${state.scenes.length + 1}_${state.activeScene!.objects.length + 1}`,
      name: sanitizeText(title, 'Callout', 32),
      kind: 'educational',
      trackId: 'track_2d',
      start: 0.3,
      duration: Math.max(0.8, state.activeScene!.duration - 0.5),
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
    return true;
  }

  if (command === 'SHAPE') {
    if (!ensureInScene(state, line, command)) return true;
    const kindKey = (unquote(tokens[1]) ?? tokens[1] ?? '').toUpperCase();
    const shapeKind = SHAPE_MAP[kindKey];
    if (!shapeKind) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: `Unknown SHAPE "${tokens[1] ?? ''}". Allowed: CIRCLE, RECTANGLE, ARROW, LINE, PROGRESS_RING, DIAGRAM_BOX.`,
      });
      return true;
    }
    const preset = getStylePreset(state.stylePresetId);
    let x = 50;
    let y = 55;
    let color = preset.accentColor;
    const labelText = unquote(tokens[2]) ?? undefined;
    const atIndex = tokens.findIndex((token) => token.toUpperCase() === 'AT');
    if (atIndex !== -1) {
      const coordinates = parseCoords(tokens[atIndex + 1]);
      if (coordinates) [x, y] = coordinates;
    }
    const colorIndex = tokens.findIndex((token) => token.toUpperCase() === 'COLOR');
    if (colorIndex !== -1) {
      const parsedColor = unquote(tokens[colorIndex + 1]) ?? tokens[colorIndex + 1] ?? '';
      if (isHexColor(parsedColor)) color = parsedColor;
    }

    state.activeScene!.objects.push({
      id: `obj_code_shp_${state.scenes.length + 1}_${state.activeScene!.objects.length + 1}`,
      name: labelText || `${shapeKind} Shape`,
      kind: 'shape',
      trackId: 'track_2d',
      start: 0.2,
      duration: Math.max(0.8, state.activeScene!.duration - 0.3),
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
    return true;
  }

  if (command === 'IMAGE') {
    if (!ensureInScene(state, line, command)) return true;
    const rawSource = unquote(tokens[1]);
    if (!rawSource) {
      state.diagnostics.push({ line, severity: 'error', message: 'IMAGE requires a quoted asset filename.' });
      return true;
    }
    const baseName = rawSource.split('/').pop()?.toLowerCase() ?? rawSource.toLowerCase();
    const matchedAsset = state.availableAssets.find(
      (asset) =>
        asset.category === 'image' &&
        (asset.name.toLowerCase() === baseName || asset.name.toLowerCase() === rawSource.toLowerCase()),
    );
    if (!matchedAsset) {
      state.diagnostics.push({
        line,
        severity: 'warning',
        message: `Image "${rawSource}" not found in local Asset Library. Import it in Assets to display it.`,
      });
    }
    state.activeScene!.objects.push({
      id: `obj_code_img_${state.scenes.length + 1}_${state.activeScene!.objects.length + 1}`,
      name: matchedAsset?.name ?? baseName,
      kind: 'image',
      trackId: 'track_video',
      start: 0,
      duration: state.activeScene!.duration,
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
      assetId: matchedAsset?.id ?? '',
      width: 60,
      height: 45,
      fit: 'contain',
    });
    return true;
  }

  if (command === 'MODEL') {
    if (!ensureInScene(state, line, command)) return true;
    const rawModel = unquote(tokens[1]);
    if (!rawModel) {
      state.diagnostics.push({
        line,
        severity: 'error',
        message: 'MODEL requires a quoted asset path or procedural id, e.g. MODEL "assets/eyeball.glb".',
      });
      return true;
    }
    const resolved = resolveModelSource(rawModel, state.availableAssets, line, state.diagnostics);
    let scale = 1;
    let color = '#38bdf8';
    const scaleIndex = tokens.findIndex((token) => token.toUpperCase() === 'SCALE');
    if (scaleIndex !== -1) {
      const parsedScale = Number(tokens[scaleIndex + 1]);
      if (Number.isFinite(parsedScale) && parsedScale > 0.1 && parsedScale <= 5) scale = parsedScale;
    }
    const colorIndex = tokens.findIndex((token) => token.toUpperCase() === 'COLOR');
    if (colorIndex !== -1) {
      const parsedColor = unquote(tokens[colorIndex + 1]) ?? tokens[colorIndex + 1] ?? '';
      if (isHexColor(parsedColor)) color = parsedColor;
    }
    state.activeScene!.engine = state.activeScene!.objects.length > 0 ? 'mixed' : 'threejs';
    state.activeScene!.sceneType = state.activeScene!.engine === 'mixed' ? 'mixed_2d_3d' : '3d_animation';
    state.activeScene!.objects.push({
      id: `obj_code_3d_${state.scenes.length + 1}_${state.activeScene!.objects.length + 1}`,
      name: resolved.displayName,
      kind: 'model3d',
      trackId: 'track_3d',
      start: 0,
      duration: state.activeScene!.duration,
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
    return true;
  }
  return false;
}
