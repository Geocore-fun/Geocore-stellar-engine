/**
 * Sky codes: a whole sky in about 200 characters, which the Geocore site rebuilds on the player's own device with this
 * package's generator (Geocore D2.0-6416; design: the vault's `2026-12-07 Stellar Engine sky handoff`).
 *
 *   GS1.<base64url of the deflated JSON of what differs from version 1's defaults, under the schema's short keys>
 *
 * `GS` marks a Geocore sky and `1` the generator version, which picks the schema (`schema.ts`) and the defaults an
 * omitted value means. The face size is never in a code: each device builds what it can show.
 *
 * Reading is for UNTRUSTED input (a link anyone can craft): the text is capped before decoding, the inflated JSON is
 * capped (no zip bomb), JSON.parse is the only parser (nothing is evaluated), and every value goes through the schema,
 * which clamps numbers to the engine's slider ranges and drops anything it does not know. A code from a newer version
 * than this package knows is refused with its own reason, so the page can say "reload".
 *
 * Compression is the platform's `CompressionStream('deflate-raw')` (every browser with WebGL 2, and Node 18+): no
 * dependency, so the package stays dependency-free for the site.
 */

import { DEFAULT_SCENE, type SceneParams } from './scene';
import {
  GROUP_NAMES,
  GROUP_SCHEMA,
  readField,
  sameValue,
  TOP_SCHEMA,
  writeField,
  type FieldRule,
  type GroupSchema,
} from './schema';

/** The version this package writes and the newest it reads. */
export const SKY_CODE_VERSION = 1;

/** The prefix of a version's code. */
export const SKY_CODE_PREFIX = `GS${SKY_CODE_VERSION}.`;

/** The longest code read at all (a sky with every layer changed is under 1,000). */
export const SKY_CODE_MAX_LENGTH = 2000;

/** The most bytes the payload may inflate to. */
const MAX_INFLATED_BYTES = 8192;

const CODE_PATTERN = /^GS(\d{1,3})\.([A-Za-z0-9_-]+)$/;

export type SkyCodeProblem =
  /** Nothing that looks like a sky code. */
  | 'not-a-code'
  /** Longer than any sky code. */
  | 'too-long'
  /** A code from a newer generator than this page knows: reload to read it. */
  | 'newer'
  /** The right shape, but its contents do not read (cut short, mistyped, or tampered with). */
  | 'damaged';

export type SkyCodeRead =
  | { ok: true; scene: SceneParams; version: number }
  | { ok: false; problem: SkyCodeProblem };

/**
 * The code in what a player pasted or a link carried: the code itself, a Geocore link with the code after `#`, or either
 * with spaces and line breaks a chat app added. Empty when there is none.
 */
export function extractSkyCode(text: string): string {
  const flat = text.replace(/\s+/g, '');
  const hash = flat.lastIndexOf('#');
  return hash >= 0 ? flat.slice(hash + 1) : flat;
}

/** Writes a scene as a code (the face size left out). */
export async function encodeSkyCode(scene: SceneParams): Promise<string> {
  const payload: Record<string, unknown> = {};
  writeGroup(
    payload,
    TOP_SCHEMA,
    scene as unknown as Record<string, unknown>,
    DEFAULT_SCENE as unknown as Record<string, unknown>,
  );
  for (const group of GROUP_NAMES) {
    const [key, fields] = GROUP_SCHEMA[group];
    const out: Record<string, unknown> = {};
    writeGroup(
      out,
      fields,
      scene[group] as unknown as Record<string, unknown>,
      DEFAULT_SCENE[group] as unknown as Record<string, unknown>,
    );
    if (Object.keys(out).length) payload[key] = out;
  }
  const bytes = await deflate(new TextEncoder().encode(JSON.stringify(payload)));
  return SKY_CODE_PREFIX + toBase64Url(bytes);
}

/** Reads a code into a complete scene (every value checked; `faceSize` is version 1's default, for the caller to set). */
export async function decodeSkyCode(text: string): Promise<SkyCodeRead> {
  const code = extractSkyCode(text);
  if (code.length > SKY_CODE_MAX_LENGTH) return { ok: false, problem: 'too-long' };
  const match = CODE_PATTERN.exec(code);
  if (!match) return { ok: false, problem: 'not-a-code' };
  const version = Number(match[1]);
  if (version > SKY_CODE_VERSION) return { ok: false, problem: 'newer' };
  if (version < 1) return { ok: false, problem: 'not-a-code' };
  let payload: unknown;
  try {
    const bytes = fromBase64Url(match[2]);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(
      await inflate(bytes, MAX_INFLATED_BYTES),
    );
    payload = JSON.parse(json);
  } catch {
    return { ok: false, problem: 'damaged' };
  }
  if (!isRecord(payload)) return { ok: false, problem: 'damaged' };
  return { ok: true, scene: readScene(payload), version };
}

/** The scene a checked payload describes: version 1's defaults, with each readable value over them. */
function readScene(payload: Record<string, unknown>): SceneParams {
  const scene = structuredClone(DEFAULT_SCENE);
  readGroup(scene as unknown as Record<string, unknown>, TOP_SCHEMA, payload);
  for (const group of GROUP_NAMES) {
    const [key, fields] = GROUP_SCHEMA[group];
    const given = payload[key];
    if (isRecord(given))
      readGroup(scene[group] as unknown as Record<string, unknown>, fields, given);
  }
  return scene;
}

function readGroup(
  into: Record<string, unknown>,
  fields: GroupSchema,
  given: Record<string, unknown>,
): void {
  for (const [name, [key, rule]] of Object.entries(fields) as [
    string,
    readonly [string, FieldRule],
  ][]) {
    if (!Object.hasOwn(given, key)) continue;
    const value = readField(rule, given[key]);
    if (value !== undefined) into[name] = value;
  }
}

function writeGroup(
  out: Record<string, unknown>,
  fields: GroupSchema,
  values: Record<string, unknown>,
  defaults: Record<string, unknown>,
): void {
  for (const [name, [key, rule]] of Object.entries(fields) as [
    string,
    readonly [string, FieldRule],
  ][]) {
    // What a reader would make of the value: the written code always reads back as the scene it was written from.
    const value = readField(rule, writeField(rule, values[name]));
    if (value === undefined || sameValue(value, defaults[name])) continue;
    out[key] = writeField(rule, value);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// ── Bytes ──────────────────────────────────────────────────────

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Inflates, refusing (throwing) as soon as the output passes `limit` bytes: a small code can never balloon. */
async function inflate(bytes: Uint8Array, limit: number): Promise<Uint8Array> {
  const reader = new Blob([bytes as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'))
    .getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw new Error('sky code too large when inflated');
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.length;
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
