import { Box, ButtonBase } from "@mui/material";
import { accent, gradients, ink, neu } from "../../design/tokens";

const BAR = 64;
const NOTCH_W = 116;
const NOTCH_H = 46;
const CENTER = 56;

const TONES = {
  light: {
    surface: neu.overlay,
    lift: "drop-shadow(0 -6px 16px rgba(52, 49, 112, 0.2))",
    item: ink[500],
    active: "primary.main",
    dot: "primary.main",
    done: accent.mint,
    centerBg: gradients.brand,
    centerShadow: neu.shadow.brand,
    focus: "primary.main",
  },
  night: {
    surface: neu.night.overlay,
    lift: "drop-shadow(0 -8px 18px rgba(4, 3, 16, 0.45))",
    item: neu.night.muted,
    active: "#FFFFFF",
    dot: "#BFADFF",
    done: "#5EE0B5",
    centerBg: gradients.glow,
    centerShadow: `0 0 0 4px rgba(255, 255, 255, 0.14), ${neu.night.shadow.brand}`,
    focus: "#FFFFFF",
  },
};

const DockItem = ({ item, tone }) => (
  <ButtonBase
    onClick={item.onClick}
    aria-label={item.ariaLabel || item.label}
    aria-current={item.selected ? "page" : undefined}
    sx={{
      flex: "1 1 0",
      minWidth: 0,
      height: BAR,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "3px",
      color: item.selected ? tone.active : tone.item,
      borderRadius: "16px",
      transition: "color 0.2s ease",
      "&:focus-visible": {
        outline: "2px solid",
        outlineColor: tone.focus,
        outlineOffset: -4,
      },
    }}
  >
    <Box sx={{ position: "relative", display: "grid", placeItems: "center" }}>
      {item.icon}
      {item.done && (
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            top: -2,
            right: -5,
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: tone.done,
            boxShadow: `0 0 0 2px ${tone.surface}`,
          }}
        />
      )}
    </Box>
    {item.showLabel !== false && (
      <Box
        component="span"
        sx={{
          fontSize: "0.65625rem",
          lineHeight: 1.1,
          fontWeight: item.selected ? 700 : 500,
          whiteSpace: "nowrap",
        }}
      >
        {item.label}
      </Box>
    )}
    {/* The reference marks the current tab with a dot under the icon. */}
    <Box
      aria-hidden
      sx={{
        width: 5,
        height: 5,
        borderRadius: "50%",
        bgcolor: item.selected ? tone.dot : "transparent",
        boxShadow: item.selected ? `0 0 8px ${"rgba(155, 128, 250, 0.9)"}` : "none",
      }}
    />
  </ButtonBase>
);

/**
 * The bottom dock from the reference design: a bar whose top edge dips in the
 * middle to cradle a floating round button. `left` and `right` are arrays of
 * `{ key, label, icon, onClick, selected, done, ariaLabel, showLabel }`.
 */
const Dock = ({ tone = "light", label, left = [], right = [], center, sx }) => {
  const t = TONES[tone] || TONES.light;
  const side = (items, edge) => (
    <Box
      sx={{
        flex: "1 1 0",
        minWidth: 0,
        display: "flex",
        alignItems: "flex-start",
        bgcolor: t.surface,
        pb: "env(safe-area-inset-bottom)",
        px: 0.5,
        [edge === "left" ? "borderTopLeftRadius" : "borderTopRightRadius"]: 26,
      }}
    >
      {items.map((item) => (
        <DockItem key={item.key || item.label} item={item} tone={t} />
      ))}
    </Box>
  );

  return (
    <Box
      component="nav"
      aria-label={label}
      sx={{
        position: "fixed",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        display: "flex",
        alignItems: "stretch",
        height: `calc(${BAR}px + env(safe-area-inset-bottom))`,
        filter: t.lift,
        ...sx,
      }}
    >
      {side(left, "left")}
      <Box
        sx={{
          position: "relative",
          width: NOTCH_W,
          flexShrink: 0,
          // Overlap the sides by a pixel so no seam shows between the pieces.
          mx: "-1px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Box
          component="svg"
          aria-hidden
          viewBox={`0 0 ${NOTCH_W} ${NOTCH_H}`}
          preserveAspectRatio="none"
          sx={{ display: "block", width: "100%", height: NOTCH_H, fill: t.surface, flexShrink: 0 }}
        >
          <path d="M0 0 C18 0 22 6 27 17 C33 32 44 40 58 40 C72 40 83 32 89 17 C94 6 98 0 116 0 V46 H0 Z" />
        </Box>
        <Box sx={{ flex: 1, bgcolor: t.surface, mt: "-1px" }} />
        {center && (
          <ButtonBase
            onClick={center.onClick}
            aria-label={center.label}
            aria-current={center.selected ? "page" : undefined}
            sx={{
              position: "absolute",
              top: 6 - CENTER / 2,
              left: "50%",
              ml: `-${CENTER / 2}px`,
              width: CENTER,
              height: CENTER,
              borderRadius: "50%",
              color: "#fff",
              background: t.centerBg,
              boxShadow: t.centerShadow,
              transition: "transform 0.15s ease",
              "&:active": { transform: "scale(0.94)" },
              "&:focus-visible": {
                outline: "3px solid",
                outlineColor: t.focus,
                outlineOffset: 3,
              },
            }}
          >
            {center.icon}
          </ButtonBase>
        )}
      </Box>
      {side(right, "right")}
    </Box>
  );
};

export default Dock;
