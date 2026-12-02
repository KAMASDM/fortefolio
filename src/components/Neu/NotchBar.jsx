import { Box } from "@mui/material";
import { neu } from "../../design/tokens";

const BAR = 56;
const BUMP_W = 124;
const BUMP_H = 88;

/**
 * The top bar from the reference design: a raised strip on the indigo panel
 * that swells downward in the middle to hold the avatar. `left` and `right`
 * sit either side; `children` is the element placed in the bump.
 */
const NotchBar = ({ left, right, children, sx }) => {
  const side = (content, justify) => (
    <Box
      sx={{
        flex: "1 1 0",
        minWidth: 0,
        height: BAR,
        display: "flex",
        alignItems: "center",
        justifyContent: justify,
        px: { xs: 1.25, sm: 3 },
        bgcolor: neu.night.overlay,
      }}
    >
      {content}
    </Box>
  );

  return (
    <Box
      sx={{
        position: "relative",
        zIndex: 3,
        filter: "drop-shadow(0 8px 14px rgba(4, 3, 16, 0.5))",
        ...sx,
      }}
    >
      <Box sx={{ height: "env(safe-area-inset-top)", bgcolor: neu.night.overlay }} />
      <Box sx={{ display: "flex", height: BAR }}>
        {side(left, "flex-start")}
        <Box sx={{ position: "relative", width: BUMP_W, flexShrink: 0, mx: "-1px" }}>
          <Box
            component="svg"
            aria-hidden
            viewBox={`0 0 ${BUMP_W} ${BUMP_H}`}
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              display: "block",
              width: BUMP_W,
              height: BUMP_H,
              fill: neu.night.overlay,
            }}
          >
            <path d="M0 0 H124 V56 C108 56 104 59 99 66 C91 80 78 88 62 88 C46 88 33 80 25 66 C20 59 16 56 0 56 Z" />
          </Box>
          <Box
            sx={{
              position: "absolute",
              top: 22,
              left: 0,
              right: 0,
              display: "grid",
              placeItems: "center",
            }}
          >
            {children}
          </Box>
        </Box>
        {side(right, "flex-end")}
      </Box>
    </Box>
  );
};

export const NOTCH_BUMP = BUMP_H - BAR;
export default NotchBar;
