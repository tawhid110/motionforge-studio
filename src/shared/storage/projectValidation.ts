import type {
  Project,
  Scene,
  SceneEngine,
  SceneObject,
  StylePresetId,
  TextAnimationPreset,
  TransitionType,
} from '../types/project';

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
  warnings: string[];
}

export interface AiScenePlanScene {
  scene_id: string;
  name: string;
  duration: number;
  engine: '2d' | 'threejs' | 'mixed';
  visual_type:
    | 'typography'
    | 'educational_diagram'
    | 'anatomical_3d'
    | 'solar_3d'
    | 'brain_3d'
    | 'sculpture_3d'
    | 'motion_graphics';
  description: string;
  narration: string;
  headline: string;
  subheadline?: string;
  accentColor?: string;
  backgroundColor?: string;
  labels?: string[];
  cameraMovement?: 'static' | 'slow_push_in' | 'orbit_360' | 'pan_left_to_right' | 'top_down_tilt';
  textAnimation?: TextAnimationPreset;
  transition?: TransitionType;
}

export interface AiScenePlan {
  title: string;
  summary: string;
  scenes: AiScenePlanScene[];
}

const VALID_FPS = new Set([24, 30, 60]);
const VALID_ENGINES = new Set<SceneEngine>(['2d', 'threejs', 'mixed', 'media']);

export function computeProjectDuration(scenes: Scene[]): number {
  return Number(scenes.reduce((acc, s) => acc + Math.max(1, Number(s.duration) || 1), 0).toFixed(2));
}

export function sanitizeText(value: unknown, fallback = '', maxLen = 500): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, maxLen) || fallback;
}

/**
 * Validates and migrates an imported or loaded Project JSON payload.
 * Never silently accepts corrupted data.
 */
export function validateProjectPayload(raw: unknown): ValidationResult<Project> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: ['Project payload must be a valid JSON object.'], warnings };
  }

  const obj = raw as Record<string, unknown>;
  const projectId = sanitizeText(obj.projectId, '');
  const name = sanitizeText(obj.name, '');
  if (!projectId) errors.push('Missing required field "projectId".');
  if (!name) errors.push('Missing required field "name".');

  const version = Number(obj.version ?? 1);
  if (!Number.isFinite(version) || version < 1) {
    errors.push('Invalid project schema version.');
  }

  const fps = Number(obj.fps ?? 30);
  const safeFps = (VALID_FPS.has(fps) ? fps : 30) as 24 | 30 | 60;
  if (!VALID_FPS.has(fps)) warnings.push(`Unsupported FPS (${fps}); normalized to 30 FPS.`);

  const width = Number(obj.width ?? 1920);
  const height = Number(obj.height ?? 1080);
  if (!Number.isFinite(width) || width < 320 || width > 4096) {
    errors.push('Project width must be between 320 and 4096 pixels.');
  }
  if (!Number.isFinite(height) || height < 320 || height > 4096) {
    errors.push('Project height must be between 320 and 4096 pixels.');
  }

  if (!Array.isArray(obj.scenes)) {
    errors.push('Project must contain a "scenes" array.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  const rawScenes = obj.scenes as Record<string, unknown>[];
  const scenes: Scene[] = rawScenes.map((s, idx) => {
    const engine = VALID_ENGINES.has(s.engine as SceneEngine) ? (s.engine as SceneEngine) : '2d';
    const duration = Math.max(1, Math.min(300, Number(s.duration) || 5));
    return {
      id: sanitizeText(s.id, `scene_${idx + 1}`),
      name: sanitizeText(s.name, `Scene ${idx + 1}`),
      duration,
      engine,
      sceneType: (s.sceneType as Scene['sceneType']) || '2d_motion_graphics',
      backgroundColor: sanitizeText(s.backgroundColor, '#0e1118', 32),
      backgroundGradientTo: typeof s.backgroundGradientTo === 'string' ? s.backgroundGradientTo : undefined,
      ...(typeof s.backgroundSpotlight === 'string' ? { backgroundSpotlight: s.backgroundSpotlight } : {}),
      ...(Number.isInteger(s.backgroundParticleCount) && Number(s.backgroundParticleCount) >= 0 && Number(s.backgroundParticleCount) <= 100
        ? { backgroundParticleCount: Number(s.backgroundParticleCount) }
        : {}),
      narration: typeof s.narration === 'string' ? sanitizeText(s.narration, '', 1500) : '',
      objects: Array.isArray(s.objects) ? (s.objects as SceneObject[]) : [],
      camera: (s.camera as Scene['camera']) || {
        type: 'perspective',
        position: [0, 0.4, 5.2],
        target: [0, 0, 0],
        fov: 42,
        movement: 'static',
        keyframes: [],
      },
      lights: Array.isArray(s.lights) ? (s.lights as Scene['lights']) : [],
      transitionIn: (s.transitionIn as Scene['transitionIn']) || { type: 'fade', duration: 0.5 },
      stylePresetId: s.stylePresetId as StylePresetId | undefined,
    };
  });

  const project: Project = {
    projectId,
    name,
    version: 1,
    fps: safeFps,
    width: Math.round(width),
    height: Math.round(height),
    duration: computeProjectDuration(scenes),
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
    thumbnailAccent: sanitizeText(obj.thumbnailAccent, '#3b82f6', 32),
    thumbnailLabel: sanitizeText(obj.thumbnailLabel, 'Studio Project', 60),
    scenes,
    tracks: Array.isArray(obj.tracks) ? (obj.tracks as Project['tracks']) : [],
    assets: Array.isArray(obj.assets) ? (obj.assets as string[]) : [],
    audioClips: Array.isArray(obj.audioClips) ? (obj.audioClips as Project['audioClips']) : [],
    captions: Array.isArray(obj.captions) ? (obj.captions as Project['captions']) : [],
    captionStyle: (obj.captionStyle as Project['captionStyle']) || {
      enabled: true,
      position: 'bottom',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 36,
      color: '#ffffff',
      outlineColor: '#000000',
      outlineWidth: 3,
      backgroundColor: '#0b0d12',
      backgroundOpacity: 0.72,
      textAlign: 'center',
    },
    settings: (obj.settings as Project['settings']) || {
      stylePresetId: 'scientific_explainer',
      previewQuality: 'normal',
      snapToGrid: true,
      snapInterval: 0.5,
      burnInCaptions: true,
    },
  };

  return { ok: true, data: project, errors, warnings };
}

/**
 * Attempts safe JSON extraction & schema validation for AI-generated scene plans.
 */
export function parseAndValidateAiScenePlan(rawText: string): ValidationResult<AiScenePlan> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawText || typeof rawText !== 'string') {
    return { ok: false, errors: ['AI response was empty.'], warnings };
  }

  let candidate = rawText.trim();
  const fencedMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    candidate = fencedMatch[1].trim();
    warnings.push('Stripped Markdown code fences from AI JSON output.');
  }

  // Fallback recovery: extract outermost JSON object braces
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidate = candidate.slice(firstBrace, lastBrace + 1);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (err) {
    return {
      ok: false,
      errors: [`AI returned invalid JSON: ${err instanceof Error ? err.message : 'parse failure'}`],
      warnings,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errors: ['AI JSON root must be an object containing a "scenes" array.'], warnings };
  }

  const root = parsed as Record<string, unknown>;
  if (!Array.isArray(root.scenes) || root.scenes.length === 0) {
    return { ok: false, errors: ['AI scene plan must include at least one scene.'], warnings };
  }

  const allowedVisualTypes = new Set([
    'typography',
    'educational_diagram',
    'anatomical_3d',
    'solar_3d',
    'brain_3d',
    'sculpture_3d',
    'motion_graphics',
  ]);
  const allowedCamera = new Set([
    'static',
    'slow_push_in',
    'orbit_360',
    'pan_left_to_right',
    'top_down_tilt',
  ]);
  const allowedTextAnim = new Set<TextAnimationPreset>([
    'fade_in',
    'typewriter',
    'word_reveal',
    'letter_reveal',
    'pop_up',
    'floating',
    'tracking',
    'highlight',
  ]);
  const allowedTransitions = new Set<TransitionType>([
    'cut',
    'fade',
    'cross_dissolve',
    'slide_left',
    'slide_right',
    'zoom',
    'wipe',
  ]);

  const validatedScenes: AiScenePlanScene[] = root.scenes.slice(0, 12).map((item, idx) => {
    const s = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const rawEngine = String(s.engine || '2d');
    const engine: '2d' | 'threejs' | 'mixed' =
      rawEngine === 'threejs' || rawEngine === 'mixed' || rawEngine === '2d' ? rawEngine : '2d';
    const rawVis = String(s.visual_type || 'motion_graphics');
    const visual_type = (
      allowedVisualTypes.has(rawVis) ? rawVis : engine === '2d' ? 'motion_graphics' : 'sculpture_3d'
    ) as AiScenePlanScene['visual_type'];
    const duration = Math.max(3, Math.min(20, Number(s.duration) || 6));

    return {
      scene_id: sanitizeText(s.scene_id, `scene_${String(idx + 1).padStart(3, '0')}`, 40),
      name: sanitizeText(s.name, `Scene ${idx + 1}`, 80),
      duration,
      engine,
      visual_type,
      description: sanitizeText(s.description, 'Animated production scene', 300),
      narration: sanitizeText(s.narration, '', 800),
      headline: sanitizeText(s.headline, sanitizeText(s.name, `Scene ${idx + 1}`, 60), 120),
      subheadline: typeof s.subheadline === 'string' ? sanitizeText(s.subheadline, '', 180) : undefined,
      accentColor: /^#[0-9a-fA-F]{6}$/.test(String(s.accentColor || '')) ? String(s.accentColor) : '#3b82f6',
      backgroundColor: /^#[0-9a-fA-F]{6}$/.test(String(s.backgroundColor || ''))
        ? String(s.backgroundColor)
        : '#0f131b',
      labels: Array.isArray(s.labels)
        ? s.labels.map((l) => sanitizeText(l, '', 60)).filter(Boolean).slice(0, 5)
        : [],
      cameraMovement: allowedCamera.has(String(s.cameraMovement))
        ? (s.cameraMovement as AiScenePlanScene['cameraMovement'])
        : 'slow_push_in',
      textAnimation: allowedTextAnim.has(s.textAnimation as TextAnimationPreset)
        ? (s.textAnimation as TextAnimationPreset)
        : 'word_reveal',
      transition: allowedTransitions.has(s.transition as TransitionType)
        ? (s.transition as TransitionType)
        : 'cross_dissolve',
    };
  });

  return {
    ok: true,
    data: {
      title: sanitizeText(root.title, 'AI Generated Production', 100),
      summary: sanitizeText(root.summary, 'Structured multi-scene video plan.', 300),
      scenes: validatedScenes,
    },
    errors,
    warnings,
  };
}
