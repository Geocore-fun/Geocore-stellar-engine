/**
 * The handoff to Geocore (Geocore D2.0-6416): a sky leaves this engine as a sky code (`@sky/skyCode`) in a Geocore link,
 * and comes back the same way for editing. The code rides in the link's fragment (after `#`), so it is never sent to a
 * server or written to a log on either side.
 */

import { getAllPresets, resolvePresetData } from '@/presets';
import { selectSceneParams, useAppStore, type SceneParams } from '@/state/appStore';
import { decodeSkyCode, encodeSkyCode, type SkyCodeProblem } from '@sky/skyCode';

/** Geocore's page that opens a sky code (Preferences › Effects › Sky with the sky previewed behind the globe). */
export const GEOCORE_SKY_URL = 'https://www.geocore.fun/sky';

/** The query Geocore adds when it sends a player here, so the engine can point at Open in Geocore. */
export const FROM_GEOCORE_PARAM = 'for';
export const FROM_GEOCORE_VALUE = 'geocore';

/** The link that opens a code in Geocore. */
export function geocoreSkyLink(code: string): string {
  return `${GEOCORE_SKY_URL}#${code}`;
}

/** The code of what the engine shows now. */
export function currentSkyCode(): Promise<string> {
  return encodeSkyCode(selectSceneParams(useAppStore.getState()));
}

/** The built-in or saved preset this scene is, by name, or null for a sky of the player's own. */
export function presetNameOf(scene: SceneParams): string | null {
  const target = { ...scene, faceSize: 0 };
  const same = (preset: SceneParams) => sameValue({ ...preset, faceSize: 0 }, target);
  return getAllPresets().find((preset) => same(resolvePresetData(preset.data)))?.name ?? null;
}

/** Deep equality of plain data, whatever order its keys were written in (a decoded scene's differ from a preset's). */
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left);
  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => sameValue(left[key], right[key]))
  );
}

/** The layers a scene draws, in a few words ("stars, nebula, bloom"). */
export function layersOf(scene: SceneParams): string {
  const on: [boolean, string][] = [
    [scene.starField.enabled || scene.catalogStars.enabled, 'stars'],
    [scene.constellations.enabled, 'constellations'],
    [scene.milkyWay.enabled, 'Milky Way'],
    [scene.nebula.enabled, 'nebula'],
    [scene.sun.enabled, 'sun'],
    [scene.bloom.enabled, 'bloom'],
    [scene.lensFlare.enabled, 'lens flare'],
    [scene.godRays.enabled, 'god rays'],
  ];
  return (
    on
      .filter(([enabled]) => enabled)
      .map(([, word]) => word)
      .join(', ') || 'background only'
  );
}

/** What a player is told when a link's code does not open. */
export const PROBLEM_WORDS: Record<SkyCodeProblem, string> = {
  'not-a-code': "That link's sky code is not one this engine can read.",
  'too-long': "That link's sky code is too long to be a sky.",
  newer: 'That sky was made with a newer engine. Reload the page to open it.',
  damaged: "That link's sky code is incomplete. Copy it again from Geocore.",
};

/**
 * Opens the sky a link carries (`#GS1.…`, from Geocore's Edit in the Stellar Engine), keeping the preview size, as one
 * state change (one undo step). Resolves to what happened, for the caller's toast; null when the link carries no code.
 */
export async function openSkyFromLink(
  hash: string,
): Promise<{ ok: true } | { ok: false; words: string } | null> {
  const code = hash.replace(/^#/, '');
  if (!code.startsWith('GS')) return null;
  const read = await decodeSkyCode(code);
  if (!read.ok) return { ok: false, words: PROBLEM_WORDS[read.problem] };
  const { faceSize } = useAppStore.getState();
  useAppStore.setState({ ...read.scene, faceSize, needsRedraw: true });
  return { ok: true };
}
