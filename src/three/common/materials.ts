import { Color, MeshBasicMaterial, ShaderMaterial } from "three";
import { resources } from "../../utils/resources";
import { colors } from "./colors";
import shadowVertexShader from "../shaders/shadow-catcher/vertex.glsl";
import shadowFragmentShader from "../shaders/shadow-catcher/fragment.glsl";

import type { Material } from "three";

// The room and contact textures are baked in a warm beige/orange palette.
// Rather than re-bake them, remap colours in the fragment shader: saturated
// oranges become the cyan accent, saturated yellows a pale tint of it, and the
// neutral beiges are dimmed so the props read as lit objects in a dark room.
const palette = {
  pink: colors.accent,
  softPink: colors.accentSoft,
};

// The rug fills a third of the hero, so it gets a darker, quieter version of the
// accent to leave the desk and avatar as the focal point.
const carpetPalette = {
  pink: colors.accent.clone().lerp(colors.beigeLight, 0.55),
  softPink: colors.accent.clone().lerp(colors.beigeLight, 0.75),
};

// Linear-space multiplier for the neutral (non-accent) texels. Paper white
// lands on a mid grey, which keeps the baked shading readable on a dark page.
const NEUTRAL_LEVEL = 0.32;

const applyPalette = (
  material: MeshBasicMaterial,
  accents: { pink: Color; softPink: Color } = palette,
  level: number = NEUTRAL_LEVEL,
) => {
  // Applied in linear space, matching what the shader sees after sampling an
  // sRGB texture.
  const neutralScale = new Color(level, level, level);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNeutralScale = { value: neutralScale };
    shader.uniforms.uPink = { value: accents.pink };
    shader.uniforms.uSoftPink = { value: accents.softPink };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uNeutralScale;
        uniform vec3 uPink;
        uniform vec3 uSoftPink;

        vec3 rgb2hsv(vec3 c) {
          vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
          vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
          vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
          float d = q.x - min(q.w, q.y);
          float e = 1.0e-10;
          return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
        }`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 c = diffuseColor.rgb;
          vec3 hsv = rgb2hsv(pow(c, vec3(1.0 / 2.2)));

          // Warm hues only (orange through yellow); greens, blues and greys are left alone.
          float warm = smoothstep(0.0, 0.02, hsv.x) * (1.0 - smoothstep(0.17, 0.2, hsv.x));
          // Stay within one hue so texture noise only shifts lightness, never hue:
          // deep oranges become hot pink, pale yellows a soft pink tint.
          float pale = smoothstep(0.08, 0.15, hsv.x);
          // Yellows are less saturated than the oranges, so they qualify sooner.
          float vivid = smoothstep(mix(0.3, 0.14, pale), mix(0.55, 0.3, pale), hsv.y) * warm;
          vec3 accent = pow(mix(uPink, uSoftPink, pale), vec3(1.0 / 2.2));
          vec3 recolored = pow(clamp(accent * mix(0.7, 1.05, hsv.z), 0.0, 1.0), vec3(2.2));

          vec3 neutral = min(c * uNeutralScale, vec3(1.0));
          diffuseColor.rgb = mix(neutral, recolored, vivid);
        }`,
      );
  };
};

let roomMaterial: Material | null = null;
let carpetMaterial: Material | null = null;
let contactMaterial: Material | null = null;
let shadowMaterial: ShaderMaterial | null = null;

export const getRoomMaterial = (): Material => {
  if (roomMaterial) return roomMaterial;
  const texture = resources.items["room-texture"];
  texture.flipY = false;

  roomMaterial = new MeshBasicMaterial({ map: texture });
  applyPalette(roomMaterial as MeshBasicMaterial);

  return roomMaterial;
};

export const getCarpetMaterial = (): Material => {
  if (carpetMaterial) return carpetMaterial;
  const texture = resources.items["room-texture"];
  texture.flipY = false;

  carpetMaterial = new MeshBasicMaterial({ map: texture });
  applyPalette(carpetMaterial as MeshBasicMaterial, carpetPalette);

  return carpetMaterial;
};

export const getContactMaterial = (): Material => {
  if (contactMaterial) return contactMaterial;
  const texture = resources.items["contact-texture"];
  texture.flipY = false;

  contactMaterial = new MeshBasicMaterial({ map: texture });
  applyPalette(contactMaterial as MeshBasicMaterial);

  return contactMaterial;
};

export const getShadowMaterial = (): ShaderMaterial => {
  if (shadowMaterial) return shadowMaterial;

  shadowMaterial = new ShaderMaterial({
    vertexShader: shadowVertexShader,
    fragmentShader: shadowFragmentShader,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      uTexture: { value: null },
      uColorBackground: { value: null },
      uColorShadow: { value: null },
    },
  });

  return shadowMaterial;
};
