#version 300 es
/**
 * constellation-labels.vert.glsl
 *
 * Vertex shader for constellation and named-star labels. Each label is a quad laid flat on the sky sphere at its
 * anchor (the constellation's centroid, or the star), facing the centre, its text running along the local "east" and
 * its top toward the sky's +Y (the north celestial pole): a viewer inside the cube who faces the label with their head
 * up reads it upright and left to right, on every face.
 *
 * Why not a screen-aligned billboard: each cube face is rendered by its own camera, and the standard cube cameras are
 * rolled (the side faces look with up = -Y, +Y/-Y with up = +Z/-Z), so a quad aligned to the face's screen came out
 * upside down on the four side faces and at an arbitrary turn on the top and bottom. A quad placed in world space is
 * drawn the same by all six cameras, so it is also whole across a face seam.
 */

precision highp float;

layout(location = 0) in vec3 aPosition;   // Anchor on the sky sphere (any radius)
layout(location = 1) in vec2 aOffset;     // Quad corner offset in glyph units (x: -1..1 left to right, y: up)
layout(location = 2) in vec2 aTexCoord;   // UV into text atlas
layout(location = 3) in vec2 aGlyphSize;  // Half extent of the glyph, as a fraction of the anchor's distance

uniform mat4 uViewProj;
uniform float uScale;        // Label size multiplier

out vec2 vTexCoord;

void main() {
  float radius = length(aPosition);
  vec3 dir = aPosition / radius;

  // The viewer's right and up when facing `dir` with the head toward +Y. At a pole "right" has no direction from +Y;
  // there +X stands in (no catalogue anchor sits within a hair of a pole, but the quad must never collapse).
  vec3 right = cross(dir, vec3(0.0, 1.0, 0.0));
  float rightLen = length(right);
  right = rightLen > 1e-4 ? right / rightLen : vec3(1.0, 0.0, 0.0);
  vec3 up = cross(right, dir);

  // The same angular size on every face and at every face resolution: the half extent is a fraction of the distance,
  // which at a face's centre equals the clip-space size the screen-aligned billboard had at a 1024 face.
  vec2 offset = aOffset * aGlyphSize * uScale * radius;
  vec3 world = aPosition + right * offset.x + up * offset.y;

  gl_Position = uViewProj * vec4(world, 1.0);
  vTexCoord = aTexCoord;
}
