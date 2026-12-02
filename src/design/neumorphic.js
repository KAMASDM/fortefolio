// Shared neumorphic styling for Material UI, used by both the app theme and
// the editor theme so the two cannot drift apart.

import { accent, brand, gradients, ink, neu, radius, touchTarget } from "./tokens";

const coarse = "@media (pointer: coarse)";

// One shape for both modes, so component rules read the same way.
export const neuSet = (mode = "light") => {
  const dark = mode === "dark";
  const source = dark ? neu.night : neu;
  return {
    dark,
    base: source.base,
    sunken: source.sunken,
    overlay: source.overlay,
    face: source.face,
    border: source.border,
    hairline: source.hairline,
    shadow: source.shadow,
    primary: dark ? brand[400] : brand[600],
    text: dark ? "#F3F2FF" : ink[900],
    textSecondary: dark ? "#B9B6E4" : ink[500],
  };
};

export const neuPalette = (mode = "light") => {
  const n = neuSet(mode);
  return {
    mode,
    primary: {
      light: brand[300],
      main: n.primary,
      dark: brand[700],
      contrastText: "#fff",
    },
    secondary: {
      light: brand[300],
      main: n.dark ? brand[300] : brand[500],
      dark: brand[700],
      contrastText: n.dark ? ink[900] : "#fff",
    },
    background: { default: n.base, paper: n.base },
    success: { main: n.dark ? "#5EE0B5" : accent.mint, contrastText: n.dark ? ink[900] : "#fff" },
    warning: { main: n.dark ? "#FFC56B" : accent.amber, contrastText: n.dark ? ink[900] : "#fff" },
    error: { main: n.dark ? "#FF8A84" : "#C62828", contrastText: n.dark ? ink[900] : "#fff" },
    info: { main: n.dark ? "#8FB4FF" : "#2456C7", contrastText: n.dark ? ink[900] : "#fff" },
    divider: n.hairline,
    text: {
      primary: n.text,
      secondary: n.textSecondary,
      disabled: n.dark ? "#7C79AE" : "#9395BC",
    },
    action: {
      hover: n.dark ? "rgba(155, 128, 250, 0.10)" : "rgba(100, 66, 224, 0.06)",
      selected: n.dark ? "rgba(155, 128, 250, 0.18)" : "rgba(100, 66, 224, 0.10)",
    },
  };
};

export const neuComponents = (mode = "light") => {
  const n = neuSet(mode);
  const focusRing = { outline: `2px solid ${n.primary}`, outlineOffset: 2 };
  return {
    MuiCssBaseline: {
      styleOverrides: { body: { backgroundColor: n.base } },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          padding: "8px 18px",
          boxShadow: "none",
          transition:
            "background-color .2s ease, box-shadow .2s ease, transform .15s ease, color .2s ease",
          "&.Mui-focusVisible": focusRing,
          [coarse]: { minHeight: touchTarget },
        },
        contained: {
          boxShadow: n.shadow.raisedSm,
          "&:hover": { boxShadow: n.shadow.raised },
          "&:active": { boxShadow: n.shadow.pressed },
        },
        containedPrimary: {
          background: gradients.brand,
          boxShadow: n.shadow.brand,
          "&:hover": { background: gradients.brand, boxShadow: n.shadow.brand, filter: "brightness(1.07)" },
          "&:active": {
            boxShadow: "inset 3px 3px 8px rgba(30, 14, 110, 0.55)",
            filter: "none",
          },
          "&.Mui-disabled": { background: n.sunken, boxShadow: n.shadow.pressed },
        },
        // A raised key cut from the surface, rather than an outline.
        outlined: {
          border: "1px solid transparent",
          background: n.face,
          boxShadow: n.shadow.raisedSm,
          "&:hover": {
            border: "1px solid transparent",
            background: n.face,
            boxShadow: n.shadow.raised,
          },
          "&:active": { boxShadow: n.shadow.pressed },
          "&.Mui-disabled": { border: "1px solid transparent", boxShadow: "none" },
        },
        text: {
          "&:active": { boxShadow: n.shadow.pressed },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          "&.Mui-focusVisible": focusRing,
          "&:active": { boxShadow: n.shadow.pressed },
          [coarse]: { minWidth: touchTarget, minHeight: touchTarget },
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: {
          boxShadow: n.shadow.raised,
          "&:hover": { boxShadow: n.shadow.raisedLg },
          "&:active": { boxShadow: n.shadow.pressed },
        },
        primary: { background: gradients.brand, boxShadow: n.shadow.brand },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          background: n.sunken,
          boxShadow: n.shadow.pressed,
          padding: 4,
          gap: 4,
        },
        grouped: {
          border: "0 !important",
          borderRadius: `${radius.sm}px !important`,
          margin: "0 !important",
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 0,
          color: n.textSecondary,
          "&.Mui-selected, &.Mui-selected:hover": {
            background: n.face,
            color: n.primary,
            boxShadow: n.shadow.raisedSm,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: ({ ownerState }) => ({
          backgroundColor: n.base,
          backgroundImage: "none",
          ...(ownerState.square ? {} : { borderRadius: radius.lg }),
          ...(ownerState.variant === "outlined"
            ? { border: "0", boxShadow: n.shadow.raisedSm }
            : {
                boxShadow:
                  !ownerState.elevation
                    ? "none"
                    : ownerState.elevation >= 8
                      ? n.shadow.float
                      : ownerState.elevation >= 3
                        ? n.shadow.raised
                        : n.shadow.raisedSm,
              }),
        }),
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: radius.xl,
          background: n.face,
          boxShadow: n.shadow.raised,
          overflow: "hidden",
        },
      },
    },
    MuiAccordion: {
      styleOverrides: {
        root: {
          background: n.base,
          boxShadow: n.shadow.raisedSm,
          "&::before": { display: "none" },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: n.sunken,
          boxShadow: n.shadow.pressed,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: n.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: n.primary },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: n.primary,
            borderWidth: 2,
          },
          "&.Mui-disabled": { boxShadow: "none" },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        // The floating label sits on the edge of the well; give it the
        // surface colour behind it so the outline does not run through it.
        outlined: {
          "&.MuiInputLabel-shrink": {
            backgroundColor: n.base,
            padding: "0 6px",
            marginLeft: -4,
            borderRadius: 6,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: radius.sm },
        filled: ({ ownerState }) =>
          ownerState.color === "default" || !ownerState.color
            ? { backgroundColor: n.sunken, boxShadow: n.shadow.pressed, color: n.text }
            : {},
        outlined: ({ ownerState }) =>
          ownerState.color === "default" || !ownerState.color
            ? { borderColor: n.border }
            : {},
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          borderRadius: radius.pill,
          backgroundColor: n.sunken,
          boxShadow: n.shadow.pressed,
        },
        bar: {
          borderRadius: radius.pill,
          background: gradients.glow,
          boxShadow: n.shadow.glow,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: radius.xl,
          backgroundColor: n.overlay,
          boxShadow: n.shadow.float,
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          borderRadius: radius.lg,
          backgroundColor: n.overlay,
          boxShadow: n.shadow.float,
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: {
          borderRadius: radius.lg,
          backgroundColor: n.overlay,
          boxShadow: n.shadow.float,
        },
      },
    },
    MuiAutocomplete: {
      styleOverrides: {
        paper: { backgroundColor: n.overlay, boxShadow: n.shadow.float },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          borderRadius: 0,
          border: 0,
          backgroundColor: n.base,
          boxShadow: n.shadow.float,
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: radius.sm,
          margin: "2px 6px",
          "&.Mui-selected": { boxShadow: n.shadow.pressed },
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          "&.Mui-selected, &.Mui-selected:hover": {
            backgroundColor: n.sunken,
            boxShadow: n.shadow.pressed,
            color: n.primary,
            "& .MuiListItemIcon-root": { color: n.primary },
          },
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: radius.md, boxShadow: "none" },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: neu.night.base,
          color: "#fff",
          fontSize: "0.75rem",
          borderRadius: radius.sm,
        },
      },
    },
    MuiAppBar: {
      defaultProps: { elevation: 0, color: "inherit" },
      styleOverrides: {
        root: {
          borderRadius: 0,
          backgroundColor: n.base,
          color: n.text,
          boxShadow: n.dark
            ? "0 8px 18px rgba(6, 5, 22, 0.5)"
            : "0 8px 18px rgba(126, 129, 186, 0.28)",
        },
      },
    },
    // The bottom bar is the deep indigo panel in both modes.
    MuiBottomNavigation: {
      styleOverrides: {
        root: {
          height: 64,
          background: neu.night.gradient,
          borderRadius: `${radius.xl}px ${radius.xl}px 0 0`,
          boxShadow: "0 -10px 28px rgba(28, 25, 66, 0.35)",
        },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        root: {
          color: neu.night.muted,
          "&.Mui-selected": {
            color: "#fff",
            "& .MuiSvgIcon-root": {
              filter: "drop-shadow(0 0 6px rgba(155, 128, 250, 0.9))",
            },
          },
          "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: -4 },
        },
        label: { "&.Mui-selected": { fontWeight: 700 } },
      },
    },
    MuiDivider: {
      styleOverrides: { root: { borderColor: n.hairline } },
    },
  };
};

// Shared shapes for content placed on a NightPanel.
export const nightRaised = {
  background: neu.night.face,
  boxShadow: neu.night.shadow.raised,
  border: `1px solid ${neu.night.hairline}`,
};

export const nightField = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 999,
    color: "#fff",
    backgroundColor: neu.night.sunken,
    boxShadow: neu.night.shadow.pressed,
    "& .MuiOutlinedInput-notchedOutline": { borderColor: neu.night.border },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#BFADFF" },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#BFADFF" },
  },
  "& input::placeholder": { color: neu.night.muted, opacity: 1 },
  "& .MuiSvgIcon-root": { color: neu.night.soft },
};
