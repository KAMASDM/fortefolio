import { Box } from "@mui/material";
import { neu } from "../../design/tokens";

/**
 * A soft raised square that holds an icon, like a key cut from the surface.
 * `tone="night"` is for use on the indigo panel.
 */
const Tile = ({ size = 56, tone = "light", color, children, sx, ...rest }) => {
  const night = tone === "night";
  return (
    <Box
      {...rest}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: "grid",
        placeItems: "center",
        borderRadius: `${Math.round(size * 0.36)}px`,
        background: night ? neu.night.face : neu.face,
        boxShadow: night ? neu.night.shadow.raisedSm : neu.shadow.raised,
        color: color || (night ? "#fff" : "primary.main"),
        ...sx,
      }}
    >
      {children}
    </Box>
  );
};

export default Tile;
