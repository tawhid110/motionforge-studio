import type { AspectPresetId, StylePresetId } from '../types/project';

export interface VisualStylePreset {
  id: StylePresetId;
  name: string;
  description: string;
  backgroundColor: string;
  backgroundGradientTo: string;
  primaryTextColor: string;
  accentColor: string;
  secondaryColor: string;
  fontFamily: string;
  defaultTransition: 'fade' | 'cross_dissolve' | 'slide_left' | 'zoom' | 'wipe';
}

export const VISUAL_STYLE_PRESETS: VisualStylePreset[] = [
  {
    id: 'scientific_explainer',
    name: 'Scientific Explainer',
    description: 'Clean dark lab backdrop, anatomical 3D models, precise callout labels, and calm motion.',
    backgroundColor: '#0c1118',
    backgroundGradientTo: '#141e2e',
    primaryTextColor: '#f1f5f9',
    accentColor: '#38bdf8',
    secondaryColor: '#94a3b8',
    fontFamily: 'Plus Jakarta Sans',
    defaultTransition: 'cross_dissolve',
  },
  {
    id: 'flat_vector',
    name: 'Flat Vector',
    description: 'Crisp geometric shapes, limited editorial palette, and smooth eased slides.',
    backgroundColor: '#13161f',
    backgroundGradientTo: '#1b2030',
    primaryTextColor: '#ffffff',
    accentColor: '#f59e0b',
    secondaryColor: '#60a5fa',
    fontFamily: 'DM Sans',
    defaultTransition: 'slide_left',
  },
  {
    id: 'minimal_motion',
    name: 'Minimal Motion Graphics',
    description: 'High-contrast kinetic typography, restrained geometry, and clean fade cuts.',
    backgroundColor: '#0b0c10',
    backgroundGradientTo: '#161822',
    primaryTextColor: '#f8fafc',
    accentColor: '#3b82f6',
    secondaryColor: '#a1a1aa',
    fontFamily: 'Plus Jakarta Sans',
    defaultTransition: 'fade',
  },
  {
    id: 'presentation_3d',
    name: '3D Presentation',
    description: 'Studio-lit 3D subjects, calibrated camera push-ins, and architectural typography.',
    backgroundColor: '#0d1016',
    backgroundGradientTo: '#1a202c',
    primaryTextColor: '#f1f5f9',
    accentColor: '#60a5fa',
    secondaryColor: '#cbd5e1',
    fontFamily: 'Plus Jakarta Sans',
    defaultTransition: 'zoom',
  },
  {
    id: 'comic_explainer',
    name: 'Comic Explainer',
    description: 'Bold outlines, callout speech bubbles, punchy spring timing, and high contrast.',
    backgroundColor: '#18141c',
    backgroundGradientTo: '#241b2e',
    primaryTextColor: '#fefce8',
    accentColor: '#f97316',
    secondaryColor: '#facc15',
    fontFamily: 'Plus Jakarta Sans',
    defaultTransition: 'wipe',
  },
  {
    id: 'realistic_educational',
    name: 'Realistic Educational',
    description: 'Detailed models with warm/cool studio lighting, close-up camera moves, and clear captions.',
    backgroundColor: '#0e1116',
    backgroundGradientTo: '#19212c',
    primaryTextColor: '#f8fafc',
    accentColor: '#10b981',
    secondaryColor: '#94a3b8',
    fontFamily: 'DM Sans',
    defaultTransition: 'cross_dissolve',
  },
];

export interface AspectPreset {
  id: AspectPresetId;
  name: string;
  ratioLabel: string;
  width: number;
  height: number;
}

export const ASPECT_PRESETS: AspectPreset[] = [
  { id: 'youtube_landscape', name: 'YouTube Landscape', ratioLabel: '16:9', width: 1920, height: 1080 },
  { id: 'youtube_vertical', name: 'YouTube Vertical', ratioLabel: '9:16', width: 1080, height: 1920 },
  { id: 'square', name: 'Square', ratioLabel: '1:1', width: 1080, height: 1080 },
  { id: 'hd_preview', name: 'HD Preview', ratioLabel: '16:9', width: 1280, height: 720 },
];

export function getStylePreset(id?: StylePresetId): VisualStylePreset {
  return VISUAL_STYLE_PRESETS.find((p) => p.id === id) ?? VISUAL_STYLE_PRESETS[0];
}
