/**
 * Main application state store using Zustand.
 *
 * Manages all skybox generation parameters, camera state,
 * layer visibility, and export settings.
 */

import {
  DEFAULT_BLOOM,
  DEFAULT_CATALOG_STARS,
  DEFAULT_CONSTELLATION_BOUNDARIES,
  DEFAULT_CONSTELLATIONS,
  DEFAULT_GOD_RAYS,
  DEFAULT_LENS_FLARE,
  DEFAULT_MILKY_WAY,
  DEFAULT_NEBULA,
  DEFAULT_STAR_FIELD,
  DEFAULT_SUN,
  SCENE_PARAM_KEYS,
  type BloomParams,
  type CatalogStarParams,
  type ConstellationBoundaryParams,
  type ConstellationParams,
  type GodRayParams,
  type LensFlareParams,
  type MilkyWayParams,
  type NebulaParams,
  type SceneParams,
  type StarFieldParams,
  type SunParams,
} from '@sky/scene';
import type { CameraState, ExportFormat, HexColor } from '@/types';
import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';

// The scene's parameters live in the shared generator package (`packages/stellar-sky/src/scene.ts`), which the
// Geocore site builds skies from too; re-exported here so the app's panels and presets read them where they always did.
export * from '@sky/scene';

/** Application state: the scene's parameters, then the camera, export and UI state around them. */
export interface AppState extends SceneParams {
  // ── Global ──
  seed: number;
  faceSize: number;
  backgroundColor: HexColor;

  // ── Camera ──
  camera: CameraState;

  // ── Layer params ──
  starField: StarFieldParams;
  catalogStars: CatalogStarParams;
  constellations: ConstellationParams;
  constellationBoundaries: ConstellationBoundaryParams;
  milkyWay: MilkyWayParams;
  nebula: NebulaParams;
  sun: SunParams;
  bloom: BloomParams;
  lensFlare: LensFlareParams;
  godRays: GodRayParams;

  // ── Export ──
  exportFormat: ExportFormat;
  exportResolution: number;
  isExporting: boolean;
  exportProgress: number;

  // ── UI state ──
  activePanel: string;
  showPreview: boolean;
  needsRedraw: boolean;

  // ── Actions ──
  setSeed: (seed: number) => void;
  setFaceSize: (size: number) => void;
  setBackgroundColor: (color: HexColor) => void;
  setCamera: (camera: Partial<CameraState>) => void;
  setStarField: (params: Partial<StarFieldParams>) => void;
  setCatalogStars: (params: Partial<CatalogStarParams>) => void;
  setConstellations: (params: Partial<ConstellationParams>) => void;
  setConstellationBoundaries: (params: Partial<ConstellationBoundaryParams>) => void;
  setMilkyWay: (params: Partial<MilkyWayParams>) => void;
  setNebula: (params: Partial<NebulaParams>) => void;
  setSun: (params: Partial<SunParams>) => void;
  setBloom: (params: Partial<BloomParams>) => void;
  setLensFlare: (params: Partial<LensFlareParams>) => void;
  setGodRays: (params: Partial<GodRayParams>) => void;
  setExportFormat: (format: ExportFormat) => void;
  setExportResolution: (resolution: number) => void;
  setIsExporting: (exporting: boolean) => void;
  setExportProgress: (progress: number) => void;
  setActivePanel: (panel: string) => void;
  setShowPreview: (show: boolean) => void;
  requestRedraw: () => void;
  clearRedraw: () => void;
  randomizeSeed: () => void;
  resetToDefaults: () => void;
}

/** Copy the scene parameters out of the full app state. */
export function selectSceneParams(state: AppState): SceneParams {
  return {
    seed: state.seed,
    faceSize: state.faceSize,
    backgroundColor: state.backgroundColor,
    starField: state.starField,
    catalogStars: state.catalogStars,
    constellations: state.constellations,
    constellationBoundaries: state.constellationBoundaries,
    milkyWay: state.milkyWay,
    nebula: state.nebula,
    sun: state.sun,
    bloom: state.bloom,
    lensFlare: state.lensFlare,
    godRays: state.godRays,
  };
}

/** True when any scene parameter changed identity between two states. */
export function sceneParamsChanged(next: AppState, prev: AppState): boolean {
  return SCENE_PARAM_KEYS.some((key) => next[key] !== prev[key]);
}

export const useAppStore = create<AppState>()(
  subscribeWithSelector(
    persist(
      (set) => ({
        // ── Global defaults ──
        seed: 42,
        faceSize: 1024,
        backgroundColor: '#000000',

        // ── Camera defaults ──
        camera: {
          yaw: 0,
          pitch: 0,
          fov: 75,
        },

        // ── Layer defaults ──
        starField: DEFAULT_STAR_FIELD,
        catalogStars: DEFAULT_CATALOG_STARS,
        constellations: DEFAULT_CONSTELLATIONS,
        constellationBoundaries: DEFAULT_CONSTELLATION_BOUNDARIES,
        milkyWay: DEFAULT_MILKY_WAY,
        nebula: DEFAULT_NEBULA,
        sun: DEFAULT_SUN,
        bloom: DEFAULT_BLOOM,
        lensFlare: DEFAULT_LENS_FLARE,
        godRays: DEFAULT_GOD_RAYS,

        // ── Export defaults ──
        exportFormat: 'png-individual',
        exportResolution: 2048,
        isExporting: false,
        exportProgress: 0,

        // ── UI defaults ──
        activePanel: 'stars',
        showPreview: true,
        needsRedraw: true,

        // ── Actions ──
        setSeed: (seed) => set({ seed, needsRedraw: true }),
        setFaceSize: (faceSize) => set({ faceSize, needsRedraw: true }),
        setBackgroundColor: (backgroundColor) => set({ backgroundColor, needsRedraw: true }),
        setCamera: (camera) => set((state) => ({ camera: { ...state.camera, ...camera } })),
        setStarField: (params) =>
          set((state) => ({
            starField: { ...state.starField, ...params },
            needsRedraw: true,
          })),
        setCatalogStars: (params) =>
          set((state) => ({
            catalogStars: { ...state.catalogStars, ...params },
            needsRedraw: true,
          })),
        setConstellations: (params) =>
          set((state) => ({
            constellations: { ...state.constellations, ...params },
            needsRedraw: true,
          })),
        setConstellationBoundaries: (params) =>
          set((state) => ({
            constellationBoundaries: { ...state.constellationBoundaries, ...params },
            needsRedraw: true,
          })),
        setMilkyWay: (params) =>
          set((state) => ({
            milkyWay: { ...state.milkyWay, ...params },
            needsRedraw: true,
          })),
        setNebula: (params) =>
          set((state) => ({
            nebula: { ...state.nebula, ...params },
            needsRedraw: true,
          })),
        setSun: (params) =>
          set((state) => ({
            sun: { ...state.sun, ...params },
            needsRedraw: true,
          })),
        setBloom: (params) =>
          set((state) => ({
            bloom: { ...state.bloom, ...params },
            needsRedraw: true,
          })),
        setLensFlare: (params) =>
          set((state) => ({
            lensFlare: { ...state.lensFlare, ...params },
            needsRedraw: true,
          })),
        setGodRays: (params) =>
          set((state) => ({
            godRays: { ...state.godRays, ...params },
            needsRedraw: true,
          })),
        setExportFormat: (exportFormat) => set({ exportFormat }),
        setExportResolution: (exportResolution) => set({ exportResolution }),
        setIsExporting: (isExporting) => set({ isExporting }),
        setExportProgress: (exportProgress) => set({ exportProgress }),
        setActivePanel: (activePanel) => set({ activePanel }),
        setShowPreview: (showPreview) => set({ showPreview }),
        requestRedraw: () => set({ needsRedraw: true }),
        clearRedraw: () => set({ needsRedraw: false }),
        randomizeSeed: () =>
          set({ seed: Math.floor(Math.random() * 2147483647), needsRedraw: true }),
        resetToDefaults: () =>
          set({
            seed: 42,
            faceSize: 1024,
            backgroundColor: '#000000',
            camera: { yaw: 0, pitch: 0, fov: 75 },
            starField: { ...DEFAULT_STAR_FIELD },
            catalogStars: { ...DEFAULT_CATALOG_STARS },
            constellations: { ...DEFAULT_CONSTELLATIONS },
            constellationBoundaries: { ...DEFAULT_CONSTELLATION_BOUNDARIES },
            milkyWay: { ...DEFAULT_MILKY_WAY },
            nebula: { ...DEFAULT_NEBULA },
            sun: { ...DEFAULT_SUN },
            bloom: { ...DEFAULT_BLOOM },
            lensFlare: { ...DEFAULT_LENS_FLARE },
            godRays: { ...DEFAULT_GOD_RAYS },
            needsRedraw: true,
          }),
      }),
      {
        name: 'geocore-stellar-engine-session',
        // Only persist generator parameters, not transient UI/export state
        partialize: (state) => ({
          seed: state.seed,
          faceSize: state.faceSize,
          backgroundColor: state.backgroundColor,
          starField: state.starField,
          catalogStars: state.catalogStars,
          constellations: state.constellations,
          constellationBoundaries: state.constellationBoundaries,
          milkyWay: state.milkyWay,
          nebula: state.nebula,
          sun: state.sun,
          bloom: state.bloom,
          lensFlare: state.lensFlare,
          godRays: state.godRays,
          exportFormat: state.exportFormat,
          exportResolution: state.exportResolution,
        }),
      },
    ),
  ),
);
