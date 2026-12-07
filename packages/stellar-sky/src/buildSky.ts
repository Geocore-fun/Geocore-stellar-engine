/**
 * One sky built off screen: a scene's six cube faces, rendered once by the same pipeline the engine previews and exports
 * with, then read back. What the Geocore site calls to turn a sky code into the faces its globe's sky samples.
 *
 * Only the layers the scene has on are made (`SkyboxPipeline`'s `layers`), so a sky with no catalogue stars never fetches
 * the star catalogue and never compiles a shader it does not draw. The GPU context is the build's own and is released
 * when it ends, so a build leaves nothing behind.
 */

import { applySceneParams, sceneLayers } from './renderer/applySceneParams';
import { SkyboxPipeline } from './renderer/SkyboxPipeline';
import type { SceneParams } from './scene';
import type { CubemapFaceData } from './types';

/** How long the layers' data (the star catalogue) may take to arrive before the build gives up. */
const ASSET_TIMEOUT_MS = 20000;

/** Why a build failed: no WebGL 2 here, the star data never came, or the GPU refused (or lost) the work. */
export type SkyBuildReason = 'no-webgl2' | 'assets' | 'gpu';

export class SkyBuildError extends Error {
  readonly reason: SkyBuildReason;

  constructor(reason: SkyBuildReason, message: string) {
    super(message);
    this.name = 'SkyBuildError';
    this.reason = reason;
  }
}

export interface SkyBuild {
  faces: CubemapFaceData[];
  /** The face size actually built (the asked one, lowered to what this GPU can render). */
  faceSize: number;
  /** Milliseconds from start to the faces read back, the data's download included. */
  ms: number;
}

/** The largest square face this browser's WebGL 2 can render into, or 0 with no WebGL 2. */
export function maxSkyFaceSize(): number {
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return 0;
  const size = Math.min(
    gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) as number,
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,
  );
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return size;
}

/**
 * Builds a scene's faces at `faceSize` (lowered to the GPU's limit). Rows are bottom-first, as WebGL reads them and as a
 * cube map face is uploaded with `UNPACK_FLIP_Y_WEBGL` off.
 */
export async function buildSkyFaces(scene: SceneParams, faceSize: number): Promise<SkyBuild> {
  const started = performance.now();
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;

  const settled: Array<() => void> = [];
  let pending = 0;
  const onAssets = (count: number) => {
    pending = count;
    if (count === 0) settled.splice(0).forEach((resolve) => resolve());
  };
  const used = sceneLayers(scene)
    .filter((layer) => layer.enabled)
    .map((layer) => layer.id);
  let pipeline: SkyboxPipeline | null = null;
  try {
    try {
      // Made small, then sized to the GPU's limit below: the limit is only known once its context exists.
      pipeline = new SkyboxPipeline(canvas, 64, onAssets, { layers: used });
    } catch (error) {
      if (!canvas.getContext('webgl2'))
        throw new SkyBuildError('no-webgl2', 'WebGL 2 is not available');
      throw error;
    }
    const gl = pipeline.getGL();
    const limit = Math.min(
      gl.getParameter(gl.MAX_CUBE_MAP_TEXTURE_SIZE) as number,
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,
    );
    const size = Math.max(64, Math.min(faceSize, limit));
    applySceneParams(pipeline, { ...scene, faceSize: size });
    if (pending > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new SkyBuildError('assets', 'The star data did not arrive')),
          ASSET_TIMEOUT_MS,
        );
        settled.push(() => {
          clearTimeout(timer);
          resolve();
        });
      });
    }
    pipeline.renderCubemap(scene.seed);
    const faces = pipeline.readCubemapData();
    if (gl.isContextLost()) throw new SkyBuildError('gpu', 'The graphics context was lost');
    return { faces, faceSize: size, ms: performance.now() - started };
  } catch (error) {
    if (error instanceof SkyBuildError) throw error;
    throw new SkyBuildError('gpu', error instanceof Error ? error.message : String(error));
  } finally {
    // The pipeline frees what it made; the context itself is this build's alone, so it is let go of too (the engine's
    // own Renderer never loses its context, which it re-uses).
    const gl = pipeline?.getGL();
    pipeline?.dispose();
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
