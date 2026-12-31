import type { Project } from '../types/project';
import { createHumanEyeDemoProject } from './humanEyeDemo';
import { createSolarSystemDemoProject } from './solarSystemDemo';
import { createTypographyDemoProject } from './typographyDemo';

export function createSeedDemoProjects(): Project[] {
  return [
    createHumanEyeDemoProject(),
    createSolarSystemDemoProject(),
    createTypographyDemoProject(),
  ];
}
