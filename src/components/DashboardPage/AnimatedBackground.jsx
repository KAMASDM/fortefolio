import { Box } from "@mui/material";
import { neu } from "../../design/tokens";

// A calm, static backdrop. The previous animated blobs repainted large
// blurred layers continuously, which costs battery on phones and competes
// with the content for attention.
const AnimatedBackground = () => (
  <Box
    aria-hidden
    sx={{
      position: "fixed",
      inset: 0,
      zIndex: -2,
      background: neu.base,
    }}
  />
);

export default AnimatedBackground;
