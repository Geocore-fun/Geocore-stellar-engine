/**
 * Every built-in preset survives a trip through a sky code (Geocore D2.0-6416): a preset the schema would clamp or drop
 * would open in Geocore looking different from the engine, with nothing else noticing.
 */
import { decodeSkyCode, encodeSkyCode } from '@sky/skyCode';
import { describe, expect, it } from 'vitest';
import { BUILT_IN_PRESETS, resolvePresetData } from '../presets';

describe('presets as sky codes', () => {
  it.each(BUILT_IN_PRESETS.map((preset) => [preset.id, preset] as const))(
    '%s reads back unchanged',
    async (_id, preset) => {
      const scene = resolvePresetData(preset.data);
      const code = await encodeSkyCode(scene);
      expect(code.length).toBeLessThan(1000);
      const read = await decodeSkyCode(code);
      expect(read).toEqual({ ok: true, version: 1, scene: { ...scene, faceSize: 1024 } });
    },
  );

  it('writes Nebula Veil in about 200 characters', async () => {
    const preset = BUILT_IN_PRESETS.find((entry) => entry.id === 'nebula-veil')!;
    const code = await encodeSkyCode(resolvePresetData(preset.data));
    expect(code.length).toBeLessThan(260);
  });
});
