import type { ShowcaseTemplateDefinition } from './showcaseProject';
import { buildEyeAnatomyShowcase } from './eyeAnatomyShowcase';
import { buildDnaHelixShowcase } from './dnaHelixShowcase';
import { buildSolarSystemShowcase } from './solarSystemShowcase';
import { buildBrainSignalShowcase } from './brainSignalShowcase';
import { buildBrainPainComedyShowcase } from './brainPainComedyShowcase';

export type { ShowcaseTemplateDefinition } from './showcaseProject';
export { buildEyeAnatomyShowcase } from './eyeAnatomyShowcase';
export { buildDnaHelixShowcase } from './dnaHelixShowcase';
export { buildSolarSystemShowcase } from './solarSystemShowcase';
export { buildBrainSignalShowcase } from './brainSignalShowcase';
export { buildBrainPainComedyShowcase } from './brainPainComedyShowcase';

export const INSTANT_SHOWCASE_TEMPLATES: ShowcaseTemplateDefinition[] = [
  {
    id: 'showcase_eye_anatomy',
    name: '3D Human Eye Anatomy Explainer',
    shortTitle: '3D Human Eye Anatomy',
    tagline: 'Procedural 3D eyeball rig, corneal callouts, smooth orbit & timed captions.',
    category: 'Instant 3D Showcase',
    ratioLabel: '16:9',
    durationSec: 7.5,
    engineLabel: 'Three.js + 2D Motion',
    accentColor: '#38bdf8',
    buildProject: buildEyeAnatomyShowcase,
  },
  {
    id: 'showcase_dna_vertical',
    name: 'DNA Double Helix — Vertical Short',
    shortTitle: 'DNA Helix Short',
    tagline: 'Animated DNA rig, precise base-pair callouts, vertical captions & camera push.',
    category: 'Instant 3D Showcase',
    ratioLabel: '9:16',
    durationSec: 8,
    engineLabel: 'Three.js + 2D Motion',
    accentColor: '#38bdf8',
    buildProject: buildDnaHelixShowcase,
  },
  {
    id: 'showcase_solar_orbital',
    name: 'Solar System Orbital Dynamics',
    shortTitle: 'Solar System Orbits',
    tagline: 'Animated 3D planetary orbits, tracking titles, camera zoom & scale cards.',
    category: 'Instant 3D Showcase',
    ratioLabel: '16:9',
    durationSec: 7.0,
    engineLabel: 'Three.js + 2D Motion',
    accentColor: '#f59e0b',
    buildProject: buildSolarSystemShowcase,
  },
  {
    id: 'showcase_brain_signals',
    name: 'Neural Brain Signal Flow',
    shortTitle: 'Brain Signal Flow',
    tagline: '3D cerebral cortex rig, kinetic typography, synaptic callouts & dissolve cuts.',
    category: 'Instant 3D Showcase',
    ratioLabel: '16:9',
    durationSec: 7.5,
    engineLabel: 'Three.js + 2D Motion',
    accentColor: '#10b981',
    buildProject: buildBrainSignalShowcase,
  },
  {
    id: 'showcase_brain_pain_comedy',
    name: 'Brain Pain Comedy (2D)',
    shortTitle: 'Brain Pain Comedy (2D)',
    tagline: 'A phone-first medical comedy short with expressive 2D actors, diagrams, badges & punchy effects.',
    category: 'Instant 2D Showcase',
    ratioLabel: '9:16',
    durationSec: 9.6,
    engineLabel: 'Pure 2D Canvas',
    accentColor: '#D97777',
    buildProject: buildBrainPainComedyShowcase,
  },
];
