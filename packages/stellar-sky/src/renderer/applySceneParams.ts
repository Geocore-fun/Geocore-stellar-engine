/**
 * Push a complete set of scene parameters into a pipeline's layers and passes.
 *
 * The single mapping from store-shaped parameters to the GPU side. The live
 * preview, single export, batch export, its restore and a sky code's one-off
 * build (`buildSky.ts`) all route through here, so a layer whose enable rule
 * changes is changed in one place.
 */

import type { SceneParams } from '../scene';
import type { SkyboxPipeline } from './SkyboxPipeline';

/** One layer's part of a scene: whether it draws, and the parameters it is given. */
export interface SceneLayer {
  id: string;
  enabled: boolean;
  params: Record<string, unknown>;
}

/** Every layer of a scene, in the pipeline's ids, with its enable rule applied. */
export function sceneLayers(scene: SceneParams): SceneLayer[] {
  const {
    backgroundColor,
    starField,
    catalogStars,
    constellations,
    constellationBoundaries,
    milkyWay,
    nebula,
    sun,
  } = scene;
  return [
    { id: 'background', enabled: true, params: { color: backgroundColor } },
    // In 'replace' mode the real catalogue stands in for the procedural stars.
    {
      id: 'point-stars',
      enabled: starField.enabled && !(catalogStars.enabled && catalogStars.blendMode === 'replace'),
      params: { ...starField },
    },
    { id: 'catalog-stars', enabled: catalogStars.enabled, params: { ...catalogStars } },
    {
      id: 'named-star-labels',
      enabled: catalogStars.enabled && catalogStars.showLabels,
      params: {
        enabled: catalogStars.showLabels,
        opacity: catalogStars.labelOpacity,
        color: catalogStars.labelColor,
        scale: catalogStars.labelScale,
        magnitudeLimit: catalogStars.labelMagnitudeLimit,
      },
    },
    { id: 'constellations', enabled: constellations.enabled, params: { ...constellations } },
    {
      id: 'constellation-labels',
      enabled: constellations.enabled && constellations.showLabels,
      params: {
        enabled: constellations.showLabels,
        opacity: constellations.labelOpacity,
        color: constellations.labelColor,
        scale: constellations.labelScale,
        visibleConstellations: constellations.visibleConstellations,
      },
    },
    {
      id: 'constellation-boundaries',
      enabled: constellationBoundaries.enabled,
      params: { ...constellationBoundaries },
    },
    { id: 'milky-way', enabled: milkyWay.enabled, params: { ...milkyWay } },
    { id: 'nebula', enabled: nebula.enabled, params: { ...nebula } },
    { id: 'sun', enabled: sun.enabled, params: { ...sun } },
  ];
}

export function applySceneParams(pipeline: SkyboxPipeline, scene: SceneParams): void {
  pipeline.setFaceSize(scene.faceSize);

  for (const { id, enabled, params } of sceneLayers(scene)) {
    const layer = pipeline.getLayer(id);
    if (!layer) continue;
    layer.updateParams(params);
    layer.enabled = enabled;
  }

  pipeline.setBloomParams(scene.bloom);
  pipeline.setLensFlareParams(scene.lensFlare);
  pipeline.setGodRayParams(scene.godRays);
  pipeline.setSunPosition(scene.sun.position);
}
