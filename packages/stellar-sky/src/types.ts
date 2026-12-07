/**
 * The generator's shared types: colours, the cube's faces, a face read back from the GPU. The engine app re-exports
 * them from `src/types` beside its own UI types.
 */

/** RGBA color as normalized [0..1] floats */
export type Color4 = [number, number, number, number];

/** RGB color as normalized [0..1] floats */
export type Color3 = [number, number, number];

/** Hex color string like '#ff0000' */
export type HexColor = `#${string}`;

/** Cubemap face identifiers */
export type CubeFace = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

/** All six cubemap faces in render order */
export const CUBE_FACES: readonly CubeFace[] = ['px', 'nx', 'py', 'ny', 'pz', 'nz'] as const;

/**
 * One face read back from the renderer: RGBA bytes, rows bottom-first exactly as WebGL reads them, which is the order
 * `texImage2D` expects for a cube map face with `UNPACK_FLIP_Y_WEBGL` off.
 */
export interface CubemapFaceData {
  face: CubeFace;
  pixels: Uint8Array;
  width: number;
  height: number;
}
