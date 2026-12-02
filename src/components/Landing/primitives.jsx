import { Box, Button, CircularProgress, Container, Typography } from "@mui/material";
import { motion } from "framer-motion";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import GoogleIcon from "@mui/icons-material/Google";
import { brand, ink, shadow } from "../../design/tokens";

// Fade-and-rise once when scrolled into view. MotionConfig at the app root
// turns the movement off for people who ask for reduced motion.
export const Reveal = ({
  children,
  delay = 0,
  y = 24,
  component = "div",
  ...rest
}) => (
  <Box
    component={motion[component]}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-80px" }}
    transition={{ duration: 0.55, delay, ease: [0.21, 0.6, 0.35, 1] }}
    {...rest}
  >
    {children}
  </Box>
);

export const Section = ({ id, children, sx, maxWidth = "lg", ...rest }) => (
  <Box
    component="section"
    id={id}
    sx={{ py: { xs: 8, md: 13 }, position: "relative", ...sx }}
    {...rest}
  >
    <Container maxWidth={maxWidth}>{children}</Container>
  </Box>
);

export const Eyebrow = ({ children, light = false }) => (
  <Typography
    component="p"
    sx={{
      display: "inline-flex",
      alignItems: "center",
      gap: 1,
      fontSize: "0.8125rem",
      fontWeight: 700,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: light ? brand[300] : brand[600],
      mb: 1.5,
    }}
  >
    {children}
  </Typography>
);

export const SectionHeading = ({
  eyebrow,
  title,
  lead,
  align = "center",
  light = false,
  id,
}) => (
  <Reveal
    sx={{
      textAlign: { xs: "left", md: align },
      maxWidth: 720,
      mx: align === "center" ? { md: "auto" } : 0,
      mb: { xs: 5, md: 7 },
    }}
  >
    {eyebrow && <Eyebrow light={light}>{eyebrow}</Eyebrow>}
    <Typography
      component="h2"
      id={id}
      sx={{
        fontSize: "clamp(1.85rem, 1.2rem + 2.6vw, 3rem)",
        lineHeight: 1.1,
        fontWeight: 800,
        letterSpacing: "-0.03em",
        color: light ? "#fff" : ink[900],
        textWrap: "balance",
      }}
    >
      {title}
    </Typography>
    {lead && (
      <Typography
        sx={{
          mt: 2,
          fontSize: { xs: "1.0625rem", md: "1.1875rem" },
          lineHeight: 1.6,
          color: light ? "rgba(255,255,255,0.78)" : ink[500],
          textWrap: "pretty",
        }}
      >
        {lead}
      </Typography>
    )}
  </Reveal>
);

// The one primary action on the page. It is repeated, never varied, so the
// visitor always knows what the next step is.
export const StartButton = ({
  auth,
  size = "large",
  fullWidth = false,
  light = false,
  sx,
  ...rest
}) => {
  const { isSignedIn, starting, start } = auth;
  return (
    <Button
      onClick={start}
      disabled={starting}
      variant="contained"
      size={size}
      fullWidth={fullWidth}
      startIcon={
        starting ? (
          <CircularProgress size={20} color="inherit" />
        ) : isSignedIn ? null : (
          <GoogleIcon />
        )
      }
      endIcon={isSignedIn && !starting ? <ArrowForwardRounded /> : null}
      sx={{
        minHeight: size === "large" ? 56 : 44,
        px: size === "large" ? 3.5 : 2.25,
        borderRadius: 3.5,
        fontSize: size === "large" ? "1.0625rem" : "0.9375rem",
        fontWeight: 700,
        whiteSpace: "nowrap",
        boxShadow: shadow.brand,
        ...(light && {
          background: "#fff",
          color: brand[700],
          boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
          "&:hover": { background: brand[50] },
        }),
        "&.Mui-disabled": { color: light ? brand[700] : "#fff", opacity: 0.8 },
        ...sx,
      }}
      {...rest}
    >
      {starting
        ? "Signing in…"
        : isSignedIn
          ? "Open my dashboard"
          : "Start with Google"}
    </Button>
  );
};
