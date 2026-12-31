import type { Project } from '../../shared/types/project';

export type CodeEditorMode = 'pseudocode' | 'script' | 'json';

export interface ParseDiagnostic {
  line: number;
  severity: 'error' | 'warning' | 'info';
  message: string;
}

export interface ParsedCodeProjectResult {
  ok: boolean;
  project: Project | null;
  diagnostics: ParseDiagnostic[];
}

export interface ScriptSceneInstruction {
  name: string;
  duration: number;
  backgroundColor?: string;
  backgroundGradientTo?: string;
  narration?: string;
  transition?: {
    type: string;
    duration?: number;
  };
  camera?: {
    movement?: string;
    fov?: number;
  };
  elements: Array<
    | {
        kind: 'text';
        text: string;
        x?: number;
        y?: number;
        fontSize?: number;
        color?: string;
        start?: number;
        duration?: number;
        animation?: string;
        animateDuration?: number;
      }
    | {
        kind: 'shape';
        shapeKind: string;
        label?: string;
        color?: string;
        x?: number;
        y?: number;
        width?: number;
        height?: number;
        motionPreset?: string;
      }
    | {
        kind: 'callout';
        title: string;
        detail?: string;
        x?: number;
        y?: number;
        color?: string;
      }
    | {
        kind: 'image';
        src: string;
        x?: number;
        y?: number;
        duration?: number;
      }
    | {
        kind: 'model';
        src: string;
        scale?: number;
        color?: string;
        rotateAxis?: 'X' | 'Y' | 'Z';
        rotateDegrees?: number;
        rotateDuration?: number;
        motionPreset?: string;
      }
  >;
}

export interface ScriptProjectOutput {
  title: string;
  width?: number;
  height?: number;
  fps?: number;
  style?: string;
  scenes: ScriptSceneInstruction[];
}
