import type { Project } from '../types/project';
import { createHumanEyeDemoProject } from './humanEyeDemo';
import { createSolarSystemDemoProject } from './solarSystemDemo';
import { createTypographyDemoProject } from './typographyDemo';
import { buildBrainTemplate } from './brainTemplate';
import { buildProduct3DTemplate } from './productShowcaseTemplate';
import { buildInfographicTemplate } from './infographicTemplate';

export interface StudioTemplateDefinition {
  id: string;
  name: string;
  category: string;
  ratioLabel: string;
  durationSec: number;
  engineLabel: string;
  description: string;
  accentColor: string;
  buildProject: (customName?: string) => Project;
}

export const STUDIO_TEMPLATES: StudioTemplateDefinition[] = [
  {
    id: 'tpl_science_explainer',
    name: 'Science Explainer (Human Eye)',
    category: 'Science Explainer',
    ratioLabel: '9:16',
    durationSec: 30,
    engineLabel: 'Mixed 2D + 3D',
    description: 'Complete 6-scene anatomical walkthrough pairing a procedural 3D eyeball with callout labels.',
    accentColor: '#38bdf8',
    buildProject: (customName) => {
      const proj = createHumanEyeDemoProject(`proj_${Date.now()}`);
      if (customName) proj.name = customName;
      return proj;
    },
  },
  {
    id: 'tpl_solar_system',
    name: 'Educational Presentation (Solar System)',
    category: 'Educational Presentation',
    ratioLabel: '16:9',
    durationSec: 25,
    engineLabel: 'Three.js + 2D',
    description: 'Widescreen astronomy presentation with animated planetary orbits, scale diagram, and titles.',
    accentColor: '#f59e0b',
    buildProject: (customName) => {
      const proj = createSolarSystemDemoProject(`proj_${Date.now()}`);
      if (customName) proj.name = customName;
      return proj;
    },
  },
  {
    id: 'tpl_anatomy_brain',
    name: 'Anatomy Explainer (Human Brain)',
    category: 'Anatomy Explainer',
    ratioLabel: '16:9',
    durationSec: 11,
    engineLabel: 'Mixed 2D + 3D',
    description: 'Sculpted 3D cerebral hemisphere rig paired with cortical callout pointers and summary cards.',
    accentColor: '#10b981',
    buildProject: (customName) => buildBrainTemplate(customName || 'Human Brain Anatomy'),
  },
  {
    id: 'tpl_product_showcase',
    name: 'Product Showcase',
    category: 'Product Showcase',
    ratioLabel: '16:9',
    durationSec: 6,
    engineLabel: 'Three.js PBR',
    description: 'Anisotropic studio-lit 3D centerpiece with slow push-in camera and clean product typography.',
    accentColor: '#60a5fa',
    buildProject: (customName) => buildProduct3DTemplate(customName || 'Product Showcase', 1920, 1080),
  },
  {
    id: 'tpl_social_short',
    name: 'Social Media Short',
    category: 'Social Media Short',
    ratioLabel: '9:16',
    durationSec: 15,
    engineLabel: '2D Motion',
    description: 'Fast-paced 5-scene vertical kinetic typography template built for Reels and Shorts.',
    accentColor: '#3b82f6',
    buildProject: (customName) => {
      const proj = createTypographyDemoProject(`proj_${Date.now()}`);
      if (customName) proj.name = customName;
      return proj;
    },
  },
  {
    id: 'tpl_text_storytelling',
    name: 'Text-Based Storytelling',
    category: 'Text Storytelling',
    ratioLabel: '9:16',
    durationSec: 15,
    engineLabel: '2D Typography',
    description: 'Sequential word reveals, highlighted keywords, and clean transitions for essay videos.',
    accentColor: '#a855f7',
    buildProject: (customName) => {
      const proj = createTypographyDemoProject(`proj_${Date.now()}`);
      proj.name = customName || 'Text Storytelling Essay';
      proj.thumbnailAccent = '#a855f7';
      return proj;
    },
  },
  {
    id: 'tpl_infographic',
    name: 'Infographic Animation',
    category: 'Infographic Animation',
    ratioLabel: '1:1',
    durationSec: 5,
    engineLabel: '2D Vector',
    description: 'Square timeline diagram and animated progress gauge designed for data explainers.',
    accentColor: '#f59e0b',
    buildProject: (customName) => buildInfographicTemplate(customName || 'Infographic Animation'),
  },
  {
    id: 'tpl_3d_object_presentation',
    name: '3D Object Presentation',
    category: '3D Presentation',
    ratioLabel: '1:1',
    durationSec: 6,
    engineLabel: 'Three.js Studio',
    description: 'Ready-made studio lighting rig and turntable camera ready for your imported GLB/OBJ models.',
    accentColor: '#38bdf8',
    buildProject: (customName) => buildProduct3DTemplate(customName || '3D Object Presentation', 1080, 1080),
  },
];
