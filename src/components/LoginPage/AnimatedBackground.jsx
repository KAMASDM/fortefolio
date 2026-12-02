import { Box } from "@mui/material";
import { neu } from "../../design/tokens";

// A calm, static backdrop in the app's surface colour.
const AnimatedBackground = () => (
  <Box
    aria-hidden
    sx={{ position: "fixed", inset: 0, zIndex: -2, background: neu.base }}
  />
);

export default AnimatedBackground;
