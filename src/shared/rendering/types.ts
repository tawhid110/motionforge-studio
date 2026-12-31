import type { Scene } from '../types/project';

/**
 * Unified SceneRenderer contract shared across 2D, Three.js 3D, and Media adapters.
 */
export interface SceneRenderer {
  initialize(width: number, height: number): void;
  loadScene(scene: Scene): Promise<void> | void;
  updateFrame(localTimeSec: number, scene: Scene): void;
  renderFrame(): HTMLCanvasElement | null;
  resize(width: number, height: number): void;
  dispose(): void;
}
