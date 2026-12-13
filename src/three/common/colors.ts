import { Color } from "three";

// Mirrors the CSS palette in src/assets/styles/colors.scss so the 3D scenes and
// the page share one set of surfaces and one accent.
export const colors = {
  // Room (hero) background: --surface-1.
  beigeLight: new Color("#181818"),
  // Contact background: --surface-2.
  beigeDark: new Color("#1F1F1F"),
  // Deep space behind the lab and portfolio: --surface-0.
  deep: new Color("#000000"),
  accent: new Color("#31B8DD"),
  // Pale tint of the accent, for large areas that should not compete with it.
  accentSoft: new Color("#31B8DD").lerp(new Color("#FFFFFF"), 0.55),
};
