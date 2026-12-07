/**
 * Sky codes are stored on players' accounts and shared as links: a change to what a code means changes every saved sky
 * with nothing else noticing, and a code is untrusted input. Pure logic, so it is pinned here.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENE } from '../scene';
import { decodeSkyCode, encodeSkyCode, extractSkyCode, SKY_CODE_PREFIX } from '../skyCode';

/** Base64url of raw deflate, for hand-made payloads. */
async function codeOf(json: string, prefix = SKY_CODE_PREFIX): Promise<string> {
  const stream = new Blob([new TextEncoder().encode(json)])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('');
  return prefix + btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

describe('sky codes, version 1', () => {
  it('pins version 1 defaults: an omitted value must always mean the same thing', () => {
    // If this fails, a default changed and every saved code that leaves it out now draws differently. Keep the old
    // default for version 1 (a new version, GS2, may change it).
    expect(JSON.stringify(DEFAULT_SCENE)).toMatchInlineSnapshot(
      `"{"seed":42,"faceSize":1024,"backgroundColor":"#000000","starField":{"enabled":true,"count":100000,"minBrightness":0.3,"maxBrightness":1,"minSize":0.4,"maxSize":2,"colorVariation":0.15},"catalogStars":{"enabled":true,"magnitudeLimit":6.5,"brightness":1,"sizeScale":0.8,"blendMode":"overlay","showLabels":false,"labelOpacity":0.6,"labelColor":"#ccddee","labelScale":0.6,"labelMagnitudeLimit":2.5,"spikesEnabled":false,"spikeLength":0.4,"spikeBrightness":0.6,"spikeRotation":45,"spikeThreshold":3,"twinkleEnabled":false,"twinkleAmount":0.4},"constellations":{"enabled":false,"opacity":0.25,"lineColor":"#6688cc","lineWidth":0.8,"visibleConstellations":[],"showLabels":false,"labelOpacity":0.5,"labelColor":"#8899bb","labelScale":0.7},"constellationBoundaries":{"enabled":false,"opacity":0.15,"lineColor":"#445588","lineWidth":1,"dashLength":0.06,"dashRatio":0.5},"milkyWay":{"enabled":false,"coreColor":"#c4b5a0","edgeColor":"#3a3550","brightness":0.5,"density":1.2,"width":4,"scale":1.5,"tilt":62.87,"rotation":0,"octaves":5,"lacunarity":2,"gain":0.5,"offset":[0,0,0],"coreBrightness":0.3,"coreSize":0.8},"nebula":{"enabled":true,"color1":"#1a0533","color2":"#0a1628","color3":"#120a28","density":0.5,"falloff":2,"scale":1,"octaves":6,"lacunarity":2,"gain":0.5,"offset":[0,0,0],"brightness":0.6},"sun":{"enabled":true,"position":[1,0.3,0.5],"color":"#fff5e0","size":0.015,"coronaSize":0.06,"coronaIntensity":0.6,"glowIntensity":0.35,"limbDarkening":0.6},"bloom":{"enabled":false,"threshold":0.8,"softKnee":0.5,"intensity":1,"iterations":3},"lensFlare":{"enabled":false,"intensity":0.3,"ghostCount":4,"ghostSpacing":0.3,"haloRadius":0.4,"haloIntensity":0.2,"chromaticAberration":0.5},"godRays":{"enabled":false,"exposure":0.3,"decay":0.96,"density":0.8,"weight":0.5}}"`,
    );
  });

  it('pins a written code: the same scene always writes the same code', async () => {
    const scene = structuredClone(DEFAULT_SCENE);
    scene.seed = 2718;
    scene.nebula.color3 = '#d08a5a';
    scene.bloom.enabled = true;
    expect(await encodeSkyCode(scene)).toMatchInlineSnapshot(
      `"GS1.q1YqVrIyMje00FHKS1WyqlZKNlayUkoxsEg0TVSq1VFKygEJpipZlRSVptbWAgA"`,
    );
  });

  it('writes only what differs, and reads it back as the same scene', async () => {
    const scene = structuredClone(DEFAULT_SCENE);
    scene.seed = 7;
    scene.sun.enabled = false;
    scene.milkyWay.offset = [1.5, -2, 0];
    scene.constellations.visibleConstellations = ['Ori', 'UMa'];
    const code = await encodeSkyCode(scene);
    expect(code.startsWith('GS1.')).toBe(true);
    const read = await decodeSkyCode(code);
    expect(read).toEqual({ ok: true, version: 1, scene });
    expect(await encodeSkyCode(DEFAULT_SCENE)).toBe(await codeOf('{}'));
  });

  it('finds the code in a link or a pasted message', () => {
    expect(extractSkyCode('https://www.geocore.fun/sky#GS1.abc')).toBe('GS1.abc');
    expect(extractSkyCode('  GS1.ab\n c ')).toBe('GS1.abc');
  });

  it('clamps numbers to the sliders, rounds integers and drops what it does not know', async () => {
    const code = await codeOf(
      '{"s":12.7,"b":"zzzzzz","st":{"n":1e9,"e":0,"b0":"bright"},"ne":{"oc":99.4,"c1":"AABBCC","of":[5000,0,9e15]},' +
        '"bl":{"it":-3},"co":{"v":["Ori","<img>"]},"xx":{"evil":true},"__proto__":{"polluted":true}}',
    );
    const read = await decodeSkyCode(code);
    if (!read.ok) throw new Error(read.problem);
    expect(read.scene.seed).toBe(13);
    expect(read.scene.backgroundColor).toBe('#000000');
    expect(read.scene.starField.count).toBe(500000);
    expect(read.scene.starField.enabled).toBe(false);
    expect(read.scene.starField.minBrightness).toBe(0.3);
    expect(read.scene.nebula.octaves).toBe(8);
    expect(read.scene.nebula.color1).toBe('#aabbcc');
    expect(read.scene.nebula.offset).toEqual([1000, 0, 1000]);
    expect(read.scene.bloom.iterations).toBe(1);
    expect(read.scene.constellations.visibleConstellations).toEqual([]);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('refuses what is not a code, a newer version, a damaged or oversized payload', async () => {
    expect(await decodeSkyCode('')).toEqual({ ok: false, problem: 'not-a-code' });
    expect(await decodeSkyCode('hello')).toEqual({ ok: false, problem: 'not-a-code' });
    expect(await decodeSkyCode('GS1.' + 'A'.repeat(2100))).toEqual({
      ok: false,
      problem: 'too-long',
    });
    expect(await decodeSkyCode(await codeOf('{}', 'GS2.'))).toEqual({
      ok: false,
      problem: 'newer',
    });
    expect(await decodeSkyCode('GS1.AAAA')).toEqual({ ok: false, problem: 'damaged' });
    expect(await decodeSkyCode(await codeOf('[1,2]'))).toEqual({ ok: false, problem: 'damaged' });
    // A zip bomb: 1 MB of spaces deflates to a short code but must not be inflated past the cap.
    const bomb = await codeOf(' '.repeat(1_000_000) + '{}');
    expect(bomb.length).toBeLessThan(2000);
    expect(await decodeSkyCode(bomb)).toEqual({ ok: false, problem: 'damaged' });
  });
});
