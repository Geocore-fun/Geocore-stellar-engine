/**
 * stellar-sky: the Geocore Stellar Engine's sky generator as a package, shared by the engine app (this repository's
 * `src/`, through the `@sky` alias) and the Geocore site (which vendors this folder, `scripts/sync-stellar-sky.mjs` in
 * the website repo). One source for every layer, pass and shader; nothing here imports React or the app.
 *
 * The site's entry points: `decodeSkyCode` (a code to a checked scene), `buildSkyFaces` (a scene to six faces) and
 * `setCatalogBase` (where the star catalogue is served). The engine's: `encodeSkyCode`, and the renderer it previews with.
 */
export {
  buildSkyFaces,
  maxSkyFaceSize,
  SkyBuildError,
  type SkyBuild,
  type SkyBuildReason,
} from './buildSky';
export { setCatalogBase } from './data/loadCatalog';
export * from './layers';
export { applySceneParams, sceneLayers, type SceneLayer } from './renderer/applySceneParams';
export { SkyboxPipeline } from './renderer/SkyboxPipeline';
export * from './scene';
export {
  decodeSkyCode,
  encodeSkyCode,
  extractSkyCode,
  SKY_CODE_MAX_LENGTH,
  SKY_CODE_PREFIX,
  SKY_CODE_VERSION,
  type SkyCodeProblem,
  type SkyCodeRead,
} from './skyCode';
export {
  CUBE_FACES,
  type Color3,
  type Color4,
  type CubeFace,
  type CubemapFaceData,
  type HexColor,
} from './types';
