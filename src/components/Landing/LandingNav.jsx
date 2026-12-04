import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  ButtonBase,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Stack,
  Typography,
} from "@mui/material";
import MenuRounded from "@mui/icons-material/MenuRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Logo from "../Brand/Logo";
import { ink, neu } from "../../design/tokens";
import { nightRaised } from "../../design/neumorphic";
import NotchBar from "../Neu/NotchBar";
import { StartButton } from "./primitives";

const anchors = [
  { label: "Features", href: "#features" },
  { label: "Templates", href: "#templates" },
  { label: "Writing assistant", href: "#assistant" },
  { label: "Privacy", href: "#privacy" },
  { label: "FAQ", href: "#faq" },
];

const pages = [
  { label: "About", to: "/about-us" },
  { label: "Blog", to: "/blogs" },
  { label: "Contact", to: "/contact-us" },
  { label: "For employers", to: "/employer" },
];

export const Wordmark = ({ light = false, size = 34 }) => (
  <Stack direction="row" alignItems="center" spacing={1.25}>
    <Logo size={size} title="" aria-hidden />
    <Typography
      component="span"
      sx={{
        fontWeight: 800,
        fontSize: "1.125rem",
        letterSpacing: "-0.02em",
        color: light ? "#fff" : ink[900],
      }}
    >
      MakeMyForte
    </Typography>
  </Stack>
);

const barLink = {
  px: 1.5,
  height: 40,
  borderRadius: 2.5,
  fontFamily: "inherit",
  fontSize: "0.9375rem",
  fontWeight: 600,
  color: neu.night.soft,
  whiteSpace: "nowrap",
  "&:hover": { bgcolor: "rgba(255,255,255,0.08)", color: "#fff" },
  "&:focus-visible": { outline: "2px solid #fff", outlineOffset: -2 },
};

export default function LandingNav({ auth }) {
  const [open, setOpen] = useState(false);
  const links = (items) =>
    items.map((item) => (
      <ButtonBase key={item.href} component="a" href={item.href} sx={barLink}>
        {item.label}
      </ButtonBase>
    ));

  return (
    <Box component="header" sx={{ position: "sticky", top: 0, zIndex: 1100 }}>
      <NotchBar
        left={
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
            <IconButton
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              sx={{
                display: { lg: "none" },
                width: 40,
                height: 40,
                color: neu.night.soft,
                ...nightRaised,
                "&:hover": { color: "#fff", background: neu.night.face },
              }}
            >
              <MenuRounded fontSize="small" />
            </IconButton>
            <ButtonBase
              component="a"
              href="#top"
              aria-label="MakeMyForte, back to top"
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                px: 1,
                height: 40,
                borderRadius: 2,
                fontFamily: "inherit",
                fontWeight: 800,
                fontSize: "1.125rem",
                letterSpacing: "-0.02em",
                color: "#fff",
                "&:focus-visible": { outline: "2px solid #fff", outlineOffset: -2 },
              }}
            >
              MakeMyForte
            </ButtonBase>
            <Stack
              component="nav"
              aria-label="Page sections"
              direction="row"
              sx={{ display: { xs: "none", lg: "flex" } }}
            >
              {links(anchors.slice(0, 3))}
            </Stack>
          </Stack>
        }
        right={
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
            <Stack
              component="nav"
              aria-label="More page sections"
              direction="row"
              sx={{ display: { xs: "none", lg: "flex" } }}
            >
              {links(anchors.slice(3))}
            </Stack>
            <ButtonBase
              onClick={auth.start}
              disabled={auth.starting}
              sx={{
                height: 40,
                px: 2,
                borderRadius: 999,
                fontFamily: "inherit",
                fontSize: "0.9375rem",
                fontWeight: 700,
                color: "#fff",
                whiteSpace: "nowrap",
                ...nightRaised,
                "&:hover": { background: neu.night.face },
                "&:active": { boxShadow: neu.night.shadow.pressed },
                "&:focus-visible": { outline: "2px solid #fff", outlineOffset: 2 },
              }}
            >
              {auth.isSignedIn ? "Dashboard" : "Sign in"}
            </ButtonBase>
          </Stack>
        }
      >
        <Box
          sx={{
            width: 54,
            height: 54,
            display: "grid",
            placeItems: "center",
            borderRadius: "50%",
            bgcolor: neu.night.sunken,
            border: `3px solid ${neu.night.base}`,
            boxShadow: neu.night.shadow.raisedSm,
          }}
        >
          <Logo size={32} title="" aria-hidden />
        </Box>
      </NotchBar>

      <Drawer
        anchor="left"
        open={open}
        onClose={() => setOpen(false)}
        PaperProps={{
          sx: {
            width: "min(86vw, 340px)",
            borderRadius: "0 24px 24px 0",
            p: 2,
            pt: "calc(16px + env(safe-area-inset-top))",
            pb: "calc(16px + env(safe-area-inset-bottom))",
            display: "flex",
            flexDirection: "column",
          },
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Wordmark />
          <IconButton aria-label="Close menu" onClick={() => setOpen(false)}>
            <CloseRounded />
          </IconButton>
        </Stack>
        <List component="nav" aria-label="Page sections" sx={{ mt: 2 }}>
          {anchors.map((item) => (
            <ListItemButton
              key={item.href}
              component="a"
              href={item.href}
              onClick={() => setOpen(false)}
              sx={{ borderRadius: 3, minHeight: 52 }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: 700, fontSize: "1.0625rem" }}
              />
            </ListItemButton>
          ))}
        </List>
        <Divider sx={{ my: 1 }} />
        <List component="nav" aria-label="More pages">
          {pages.map((item) => (
            <ListItemButton
              key={item.to}
              component={RouterLink}
              to={item.to}
              sx={{ borderRadius: 3, minHeight: 48 }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: 600, color: ink[700] }}
              />
            </ListItemButton>
          ))}
        </List>
        <Box sx={{ mt: "auto", pt: 2 }}>
          <StartButton auth={auth} fullWidth />
        </Box>
      </Drawer>
    </Box>
  );
}
