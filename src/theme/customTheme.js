import { createTheme } from "@mui/material/styles";
import { fontStack, radius } from "../design/tokens";
import { neuComponents, neuPalette, neuSet } from "../design/neumorphic";

// Theme for the resume editor. The look comes from the shared neumorphic
// rules; this file only adds what the editor needs on top.
export const getCustomTheme = () => {
  const mode = "light";
  const n = neuSet(mode);
  const shared = neuComponents(mode);
  return createTheme({
    palette: neuPalette(mode),
    typography: {
      fontFamily: fontStack,
      h1: { fontWeight: 700, fontSize: "2.5rem" },
      h2: { fontWeight: 700, fontSize: "2rem" },
      h3: { fontWeight: 600, fontSize: "1.75rem" },
      h4: { fontWeight: 600, fontSize: "1.5rem" },
      h5: { fontWeight: 600, fontSize: "1.25rem" },
      h6: { fontWeight: 600, fontSize: "1.1rem" },
      button: { fontWeight: 600, textTransform: "none" },
    },
    shape: { borderRadius: radius.md },
    shadows: Array(25)
      .fill("none")
      .map((_, index) =>
        index === 0 ? "none" : index >= 8 ? n.shadow.float : index >= 3 ? n.shadow.raised : n.shadow.raisedSm,
      ),
    components: {
      ...shared,
      MuiPaper: { ...shared.MuiPaper, defaultProps: { elevation: 1 } },
      MuiTextField: { defaultProps: { variant: "outlined", size: "small" } },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            ...shared.MuiListItemButton.styleOverrides.root,
            margin: "4px 10px",
            padding: "8px 16px",
          },
        },
      },
      MuiStepper: {
        styleOverrides: { root: ({ theme }) => ({ padding: theme.spacing(2, 0) }) },
      },
      MuiStepLabel: {
        styleOverrides: {
          label: ({ theme, ownerState }) => ({
            fontWeight: ownerState.active ? 600 : 400,
            color: ownerState.active
              ? theme.palette.primary.main
              : theme.palette.text.secondary,
          }),
        },
      },
    },
  });
};
