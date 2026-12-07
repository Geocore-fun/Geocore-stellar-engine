/**
 * Every parameter a sky code may carry: its short key in the code, and what a value must be (`skyCode.ts`). The one
 * table both the engine (which writes codes) and the Geocore site (which reads them, from a link anyone can craft) obey.
 *
 * A number is clamped to its slider's range in the engine's panels and an integer rounded, so a code can never ask the
 * GPU for more work than the engine's own sliders allow (the star count, noise octaves, bloom passes); a colour must be
 * six hex digits; an enum one of its words; a list a bounded list of short codes. Anything else is dropped and the
 * default stands. No string from a code reaches a shader, the page's markup or a URL.
 *
 * SKY CODE VERSION 1. A key here is permanent once a code with it exists: never rename, reuse or re-range one in a way
 * that changes how an existing code looks. A new parameter is added with a default that draws nothing new; a change that
 * would alter existing skies is a new version (`GS2`), with its own table.
 */

import { DEFAULT_SCENE, type SceneParams } from './scene';

export type FieldRule =
  | { kind: 'number'; min: number; max: number }
  | { kind: 'integer'; min: number; max: number }
  | { kind: 'boolean' }
  | { kind: 'color' }
  | { kind: 'enum'; options: readonly string[] }
  | { kind: 'vec3'; min: number; max: number }
  | { kind: 'codes'; pattern: RegExp; maxItems: number };

/** A layer group's fields, by the scene's field name: the code's key, and its rule. */
export type GroupSchema = Readonly<Record<string, readonly [key: string, rule: FieldRule]>>;

const num = (min: number, max: number): FieldRule => ({ kind: 'number', min, max });
const int = (min: number, max: number): FieldRule => ({ kind: 'integer', min, max });
const BOOL: FieldRule = { kind: 'boolean' };
const COLOR: FieldRule = { kind: 'color' };
const UNIT = num(0, 1);
/** A noise field's pan: no slider; wide enough for any hand-edited preset, small enough to keep noise precise. */
const OFFSET: FieldRule = { kind: 'vec3', min: -1000, max: 1000 };

/** The scene's own fields (not in a group): the seed and the background. The face size is never in a code. */
export const TOP_SCHEMA = {
  seed: ['s', int(0, 2147483647)],
  backgroundColor: ['b', COLOR],
} as const satisfies GroupSchema;

/** Each layer group: the code's key for the group, and its fields. */
export const GROUP_SCHEMA = {
  starField: [
    'st',
    {
      enabled: ['e', BOOL],
      count: ['n', int(1000, 500000)],
      minBrightness: ['b0', UNIT],
      maxBrightness: ['b1', UNIT],
      minSize: ['z0', num(0.1, 5)],
      maxSize: ['z1', num(0.5, 10)],
      colorVariation: ['cv', UNIT],
    },
  ],
  catalogStars: [
    'cs',
    {
      enabled: ['e', BOOL],
      magnitudeLimit: ['m', num(1, 7)],
      brightness: ['br', num(0.1, 3)],
      sizeScale: ['sz', num(0.2, 3)],
      blendMode: ['bm', { kind: 'enum', options: ['overlay', 'replace'] }],
      showLabels: ['l', BOOL],
      labelOpacity: ['lo', num(0.1, 1)],
      labelColor: ['lc', COLOR],
      labelScale: ['ls', num(0.3, 2)],
      labelMagnitudeLimit: ['lm', num(0, 5)],
      spikesEnabled: ['k', BOOL],
      spikeLength: ['kl', num(0.1, 0.5)],
      spikeBrightness: ['kb', num(0, 2)],
      spikeRotation: ['kr', num(0, 90)],
      spikeThreshold: ['kt', num(1, 6)],
      twinkleEnabled: ['t', BOOL],
      twinkleAmount: ['ta', UNIT],
    },
  ],
  constellations: [
    'co',
    {
      enabled: ['e', BOOL],
      opacity: ['o', num(0.05, 1)],
      lineColor: ['c', COLOR],
      lineWidth: ['w', num(0.5, 3)],
      visibleConstellations: ['v', { kind: 'codes', pattern: /^[A-Za-z]{2,4}$/, maxItems: 100 }],
      showLabels: ['l', BOOL],
      labelOpacity: ['lo', num(0.1, 1)],
      labelColor: ['lc', COLOR],
      labelScale: ['ls', num(0.3, 3)],
    },
  ],
  constellationBoundaries: [
    'cb',
    {
      enabled: ['e', BOOL],
      opacity: ['o', num(0.05, 1)],
      lineColor: ['c', COLOR],
      lineWidth: ['w', num(0.5, 3)],
      dashLength: ['dl', num(0.02, 0.2)],
      dashRatio: ['dr', num(0.1, 0.9)],
    },
  ],
  milkyWay: [
    'mw',
    {
      enabled: ['e', BOOL],
      coreColor: ['cc', COLOR],
      edgeColor: ['ec', COLOR],
      brightness: ['br', num(0.1, 2)],
      density: ['d', num(0.1, 3)],
      width: ['w', num(1, 10)],
      scale: ['sc', num(0.5, 5)],
      tilt: ['ti', num(0, 90)],
      rotation: ['r', num(-180, 180)],
      octaves: ['oc', int(1, 8)],
      lacunarity: ['la', num(1, 4)],
      gain: ['g', num(0.1, 0.9)],
      offset: ['of', OFFSET],
      coreBrightness: ['cb', num(0, 1)],
      coreSize: ['cz', num(0.1, 2)],
    },
  ],
  nebula: [
    'ne',
    {
      enabled: ['e', BOOL],
      color1: ['c1', COLOR],
      color2: ['c2', COLOR],
      color3: ['c3', COLOR],
      density: ['d', num(0, 2)],
      falloff: ['f', num(0.5, 5)],
      scale: ['sc', num(0.1, 5)],
      octaves: ['oc', int(1, 8)],
      lacunarity: ['la', num(1, 4)],
      gain: ['g', num(0.1, 1)],
      offset: ['of', OFFSET],
      brightness: ['br', num(0, 2)],
    },
  ],
  sun: [
    'su',
    {
      enabled: ['e', BOOL],
      position: ['p', { kind: 'vec3', min: -1, max: 1 }],
      color: ['c', COLOR],
      size: ['sz', num(0.001, 0.1)],
      coronaSize: ['cz', num(0.01, 0.3)],
      coronaIntensity: ['ci', num(0, 2)],
      glowIntensity: ['gi', UNIT],
      limbDarkening: ['ld', UNIT],
    },
  ],
  bloom: [
    'bl',
    {
      enabled: ['e', BOOL],
      threshold: ['th', UNIT],
      softKnee: ['sk', UNIT],
      intensity: ['i', num(0, 5)],
      iterations: ['it', int(1, 8)],
    },
  ],
  lensFlare: [
    'lf',
    {
      enabled: ['e', BOOL],
      intensity: ['i', num(0, 2)],
      ghostCount: ['gc', int(1, 8)],
      ghostSpacing: ['gs', num(0.1, 1)],
      haloRadius: ['hr', num(0.1, 0.8)],
      haloIntensity: ['hi', UNIT],
      chromaticAberration: ['ca', UNIT],
    },
  ],
  godRays: [
    'gr',
    {
      enabled: ['e', BOOL],
      exposure: ['ex', UNIT],
      decay: ['dc', num(0.9, 1)],
      density: ['d', num(0.1, 2)],
      weight: ['w', UNIT],
    },
  ],
} as const satisfies Record<
  Exclude<keyof SceneParams, 'seed' | 'faceSize' | 'backgroundColor'>,
  readonly [string, GroupSchema]
>;

export type GroupName = keyof typeof GROUP_SCHEMA;

/** The groups in the scene's order. */
export const GROUP_NAMES = Object.keys(GROUP_SCHEMA) as GroupName[];

/**
 * A value read through its rule, or undefined when it cannot be one (the default then stands). Numbers outside the
 * range are clamped, not refused: a code made by a newer engine with a wider slider still draws, at this version's edge.
 */
export function readField(rule: FieldRule, value: unknown): unknown {
  switch (rule.kind) {
    case 'number':
    case 'integer': {
      if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
      const clamped = Math.min(rule.max, Math.max(rule.min, value));
      return rule.kind === 'integer' ? Math.round(clamped) : clamped;
    }
    case 'boolean':
      return typeof value === 'boolean'
        ? value
        : value === 1
          ? true
          : value === 0
            ? false
            : undefined;
    case 'color':
      return typeof value === 'string' && /^[0-9a-fA-F]{6}$/.test(value)
        ? `#${value.toLowerCase()}`
        : undefined;
    case 'enum':
      return typeof value === 'string' && rule.options.includes(value) ? value : undefined;
    case 'vec3': {
      if (!Array.isArray(value) || value.length !== 3) return undefined;
      const parts = value.map((part) =>
        typeof part === 'number' && Number.isFinite(part)
          ? Math.min(rule.max, Math.max(rule.min, part))
          : NaN,
      );
      return parts.some(Number.isNaN) ? undefined : parts;
    }
    case 'codes': {
      if (!Array.isArray(value) || value.length > rule.maxItems) return undefined;
      return value.every((item) => typeof item === 'string' && rule.pattern.test(item))
        ? [...(value as string[])]
        : undefined;
    }
  }
}

/** A value as the code writes it: a colour without its `#`, everything else as is. */
export function writeField(rule: FieldRule, value: unknown): unknown {
  return rule.kind === 'color' && typeof value === 'string'
    ? value.replace(/^#/, '').toLowerCase()
    : value;
}

/** Whether two field values are the same (arrays element by element; colours ignoring case). */
export function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => sameValue(item, b[i]));
  if (typeof a === 'string' && typeof b === 'string') return a.toLowerCase() === b.toLowerCase();
  return a === b;
}

/** The defaults the schema reads against (version 1's): the engine's own fresh scene. */
export const SCHEMA_DEFAULTS: SceneParams = DEFAULT_SCENE;
