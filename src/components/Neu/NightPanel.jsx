import { Box } from "@mui/material";
import { neu } from "../../design/tokens";

const CURVE = { xs: 44, sm: 64 };

/**
 * The deep indigo header panel. Follow it with <CurvedSheet> so the light
 * surface sweeps up over it with a rounded shoulder.
 */
export const NightPanel = ({ children, sx, ...rest }) => (
  <Box
    {...rest}
    sx={{
      position: "relative",
      color: neu.night.text,
      background: neu.night.gradient,
      pt: "env(safe-area-inset-top)",
      // Room for the sheet that overlaps the bottom edge.
      pb: { xs: `${CURVE.xs + 20}px`, sm: `${CURVE.sm + 28}px` },
      overflow: "hidden",
      "&::after": {
        // A soft glow, as if lit from the top left.
        content: '""',
        position: "absolute",
        inset: 0,
        background:
          "radial-gradient(60% 70% at 12% 0%, rgba(155, 128, 250, 0.28) 0%, transparent 70%)",
        pointerEvents: "none",
      },
      "& > *": { position: "relative", zIndex: 1 },
      ...sx,
    }}
  >
    {children}
  </Box>
);

/**
 * The light surface that rises over a NightPanel: a rounded shoulder on the
 * right and a matching scooped corner on the left.
 */
export const CurvedSheet = ({ children, surface = neu.base, sx, ...rest }) => (
  <Box
    {...rest}
    sx={{
      position: "relative",
      zIndex: 2,
      bgcolor: surface,
      mt: { xs: `-${CURVE.xs}px`, sm: `-${CURVE.sm}px` },
      borderTopRightRadius: { xs: CURVE.xs, sm: CURVE.sm },
      boxShadow: "0 -14px 30px rgba(10, 8, 36, 0.28)",
      ...sx,
    }}
  >
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 64 64"
      sx={{
        position: "absolute",
        left: 0,
        bottom: "calc(100% - 1px)",
        width: { xs: CURVE.xs, sm: CURVE.sm },
        height: { xs: CURVE.xs, sm: CURVE.sm },
        display: "block",
        fill: surface,
        pointerEvents: "none",
      }}
    >
      <path d="M0 0 C0 40 24 64 64 64 L0 64 Z" />
    </Box>
    {children}
  </Box>
);
