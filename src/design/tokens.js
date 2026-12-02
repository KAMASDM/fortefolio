// Single source of truth for the app's look. Every colour pair used for text
// here has been checked against WCAG AA (4.5:1) on its intended surface.

export const brand = {
  50: "#F6F3FF",
  100: "#EDE8FF",
  200: "#DCD2FF",
  300: "#BFADFF",
  400: "#9B80FA",
  500: "#6D4AEC", // white text: 5.5:1
  600: "#6442E0", // white text: 6.2:1 — primary
  700: "#5233C2", // white text: 8.0:1
  800: "#3E2796",
  900: "#291A66",
  950: "#140F2E",
};

export const ink = {
  900: "#140F2E", // headings
  700: "#3A3357", // body
  500: "#575176", // secondary text, 5.9:1 on the app surface
  300: "#B9B4CC", // borders on dark, disabled
  200: "#C9CBE6", // hairlines
  100: "#DCDDEF",
  50: "#E4E5F4", // app background (the neumorphic surface)
};

export const accent = {
  mint: "#076450", // success text, 5.7:1 on the app surface
  mintSoft: "#DDF5EC",
  amber: "#98450A", // 5.3:1 on the app surface
  amberSoft: "#FDF0D9",
  coral: "#E5484D",
};

export const gradients = {
  brand: `linear-gradient(135deg, ${brand[500]} 0%, ${brand[700]} 100%)`,
  brandSoft: `linear-gradient(180deg, #ECEDF9 0%, ${ink[50]} 100%)`,
  ink: `linear-gradient(160deg, #1D1640 0%, ${brand[950]} 60%)`,
  mesh: `radial-gradient(70% 55% at 10% 0%, #EDEEFA 0%, transparent 70%), radial-gradient(60% 50% at 100% 100%, #D9DAF0 0%, transparent 70%), ${ink[50]}`,
  night: "linear-gradient(165deg, #2F2B6E 0%, #1C1942 52%, #131030 100%)",
  glow: `linear-gradient(90deg, ${brand[500]} 0%, #4F7CFF 100%)`,
};

export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

// Neumorphic ("soft UI") surfaces. Raised and pressed shapes are the same
// colour as the page and are defined only by a light edge and a shaded edge,
// so every surface must use `neu.base` or `neu.face` for the effect to hold.
// `night` is the deep indigo panel used for headers and the bottom bar.
const LIGHT_EDGE = "rgba(255, 255, 255, 0.92)";
const SHADE_EDGE = "rgba(126, 129, 186, 0.42)";
const NIGHT_LIGHT = "rgba(78, 73, 150, 0.38)";
const NIGHT_SHADE = "rgba(6, 5, 22, 0.62)";

export const neu = {
  base: "#E4E5F4",
  sunken: "#DCDDEF",
  overlay: "#EEEFF9", // menus and dialogs, which float above the surface
  face: "linear-gradient(145deg, #EEEFFA 0%, #DFE0F1 100%)",
  // Control outlines keep a 3:1 boundary (WCAG 1.4.11), which pure
  // shadow-only neumorphism does not provide.
  border: "#7B7DAD",
  hairline: "rgba(126, 129, 186, 0.3)",
  shadow: {
    raisedSm: `-3px -3px 7px ${LIGHT_EDGE}, 3px 3px 8px ${SHADE_EDGE}`,
    raised: `-6px -6px 14px ${LIGHT_EDGE}, 6px 6px 16px ${SHADE_EDGE}`,
    raisedLg: `-10px -10px 24px ${LIGHT_EDGE}, 12px 12px 28px ${SHADE_EDGE}`,
    pressed: `inset 3px 3px 7px rgba(126, 129, 186, 0.5), inset -3px -3px 7px ${LIGHT_EDGE}`,
    float: "0 18px 44px rgba(52, 49, 112, 0.28), 0 2px 6px rgba(52, 49, 112, 0.12)",
    brand: `-4px -4px 10px ${LIGHT_EDGE}, 6px 8px 16px rgba(82, 51, 194, 0.38)`,
    glow: "0 0 12px rgba(109, 74, 236, 0.6)",
    // A full-width recessed band between sections.
    channel:
      "inset 0 12px 18px -14px rgba(126, 129, 186, 0.7), inset 0 -12px 18px -14px rgba(255, 255, 255, 0.95)",
  },
  night: {
    base: "#1C1942",
    sunken: "#151234",
    overlay: "#27235F",
    face: "linear-gradient(145deg, #2E2A6B 0%, #1D1A47 100%)",
    gradient: "linear-gradient(165deg, #2F2B6E 0%, #1C1942 52%, #131030 100%)",
    text: "#FFFFFF",
    soft: "#C9C7EE", // 10:1 on night.base
    muted: "#A5A2D6", // 6.9:1 on night.base
    border: "#7B77BE",
    hairline: "rgba(155, 128, 250, 0.22)",
    shadow: {
      raisedSm: `-3px -3px 7px ${NIGHT_LIGHT}, 3px 3px 8px ${NIGHT_SHADE}`,
      raised: `-5px -5px 12px ${NIGHT_LIGHT}, 6px 6px 14px ${NIGHT_SHADE}`,
      raisedLg: `-8px -8px 20px ${NIGHT_LIGHT}, 12px 12px 26px ${NIGHT_SHADE}`,
      pressed: `inset 3px 3px 7px ${NIGHT_SHADE}, inset -3px -3px 7px ${NIGHT_LIGHT}`,
      float: "0 18px 44px rgba(4, 3, 16, 0.6)",
      brand: `-3px -3px 8px ${NIGHT_LIGHT}, 6px 8px 16px rgba(4, 3, 16, 0.6)`,
      glow: "0 0 14px rgba(155, 128, 250, 0.7)",
    },
  },
};

export const shadow = {
  xs: "0 1px 2px rgba(20, 15, 46, 0.06)",
  sm: "0 2px 8px rgba(20, 15, 46, 0.06)",
  md: "0 8px 24px rgba(20, 15, 46, 0.08)",
  lg: "0 20px 48px rgba(41, 26, 102, 0.14)",
  brand: "0 10px 24px rgba(100, 66, 224, 0.28)",
};

export const fontStack =
  '"Plus Jakarta Sans Variable", "Poppins", system-ui, -apple-system, "Segoe UI", sans-serif';

// Minimum comfortable touch target (WCAG 2.5.5 / platform guidelines).
export const touchTarget = 44;

// Legacy shape still used across the dashboard, editor and static pages.
// Keys are unchanged; values now come from the accessible scale above.
export const lavenderPalette = {
  light: brand[100],
  soft: brand[200],
  medium: brand[400],
  primary: brand[600],
  deep: brand[700],
  text: ink[700],
  darkText: ink[900],
  gradient: gradients.brand,
  accentGradient: `linear-gradient(45deg, ${brand[500]} 30%, ${brand[700]} 90%)`,
};
