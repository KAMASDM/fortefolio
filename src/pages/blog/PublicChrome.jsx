import { useState } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import {
  Box,
  ButtonBase,
  Container,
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
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import Logo from "../../components/Brand/Logo";
import NotchBar from "../../components/Neu/NotchBar";
import { nightRaised } from "../../design/neumorphic";
import { brand, ink, neu } from "../../design/tokens";
import { useAuth } from "../../context/AuthContext";
import { CATEGORIES, categoryPath } from "../../content/blog/categories";
import { PUBLIC_NAV, STATIC_PAGES } from "../../seo/routes";

const barLinks = [
  { label: "Home", to: "/" },
  { label: "Blog", to: "/blogs" },
  { label: "About", to: "/about-us" },
  { label: "Contact", to: "/contact-us" },
];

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
  '&[aria-current="page"]': { color: "#fff", bgcolor: "rgba(255,255,255,0.10)" },
};

export const SkipLink = () => (
  <Box
    component="a"
    href="#main"
    sx={{
      position: "absolute",
      left: 8,
      top: -60,
      zIndex: 2000,
      px: 2,
      py: 1,
      borderRadius: 2,
      bgcolor: ink[900],
      color: "#fff",
      fontWeight: 700,
      "&:focus": { top: 8 },
    }}
  >
    Skip to content
  </Box>
);

/** The notched top bar used on the public pages outside the landing page. */
export function PublicNav() {
  const [open, setOpen] = useState(false);
  const { currentUser } = useAuth();
  const { pathname } = useLocation();
  const isCurrent = (to) =>
    to === "/blogs" ? pathname.startsWith("/blog") : pathname === to;
  const action = currentUser
    ? { label: "Dashboard", to: "/dashboard" }
    : { label: "Start a resume", to: "/" };

  return (
    <Box component="header" sx={{ position: "sticky", top: 0, zIndex: 1100 }}>
      <NotchBar
        left={
          <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
            <IconButton
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              sx={{
                display: { md: "none" },
                width: 44,
                height: 44,
                color: neu.night.soft,
                ...nightRaised,
                "&:hover": { color: "#fff", background: neu.night.face },
              }}
            >
              <MenuRounded fontSize="small" />
            </IconButton>
            <ButtonBase
              component={RouterLink}
              to="/"
              aria-label="MakeMyForte home"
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
          </Stack>
        }
        right={
          <Stack direction="row" alignItems="center" spacing={0.5} sx={{ minWidth: 0 }}>
            <Stack
              component="nav"
              aria-label="Main"
              direction="row"
              sx={{ display: { xs: "none", md: "flex" } }}
            >
              {barLinks.slice(1).map((item) => (
                <ButtonBase
                  key={item.to}
                  component={RouterLink}
                  to={item.to}
                  aria-current={isCurrent(item.to) ? "page" : undefined}
                  sx={barLink}
                >
                  {item.label}
                </ButtonBase>
              ))}
            </Stack>
            <ButtonBase
              component={RouterLink}
              to={action.to}
              aria-label={action.label}
              sx={{
                height: 44,
                minWidth: 44,
                px: { xs: 0, sm: 2 },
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
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                {action.label}
              </Box>
              <ArrowForwardRounded
                fontSize="small"
                sx={{ display: { xs: "block", sm: "none" } }}
              />
            </ButtonBase>
          </Stack>
        }
      >
        <Box
          component={RouterLink}
          to="/"
          aria-label="MakeMyForte home"
          sx={{
            width: 54,
            height: 54,
            display: "grid",
            placeItems: "center",
            borderRadius: "50%",
            bgcolor: neu.night.sunken,
            border: `3px solid ${neu.night.base}`,
            boxShadow: neu.night.shadow.raisedSm,
            "&:focus-visible": { outline: "2px solid #fff", outlineOffset: 2 },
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
          },
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1.25}>
            <Logo size={34} title="" aria-hidden />
            <Typography component="span" sx={{ fontWeight: 800, fontSize: "1.125rem", color: ink[900] }}>
              MakeMyForte
            </Typography>
          </Stack>
          <IconButton aria-label="Close menu" onClick={() => setOpen(false)}>
            <CloseRounded />
          </IconButton>
        </Stack>
        <List component="nav" aria-label="Main" sx={{ mt: 2 }}>
          {[...barLinks, action].map((item) => (
            <ListItemButton
              key={item.label}
              component={RouterLink}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-current={isCurrent(item.to) ? "page" : undefined}
              sx={{ borderRadius: 3, minHeight: 52 }}
            >
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{ fontWeight: 700, fontSize: "1.0625rem" }}
              />
            </ListItemButton>
          ))}
        </List>
      </Drawer>
    </Box>
  );
}

const footerLinkSx = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 40,
  color: ink[700],
  textDecoration: "none",
  fontSize: "0.9375rem",
  "&:hover": { color: brand[700], textDecoration: "underline" },
  "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2, borderRadius: 4 },
};

const footerGroups = [
  {
    title: "Blog topics",
    links: CATEGORIES.map((category) => ({ label: category.label, to: categoryPath(category.id) })),
    columns: 2,
  },
  {
    title: "MakeMyForte",
    links: PUBLIC_NAV.filter((item) => !STATIC_PAGES.slice(3).some((page) => page.path === item.path)).map(
      (item) => ({ label: item.path === "/" ? "Resume builder" : item.name, to: item.path }),
    ),
  },
  {
    title: "Legal",
    links: STATIC_PAGES.slice(3).map((page) => ({ label: page.name, to: page.path })),
  },
];

export function PublicFooter() {
  return (
    <Box
      component="footer"
      sx={{
        bgcolor: neu.sunken,
        boxShadow: neu.shadow.channel,
        pt: { xs: 6, md: 8 },
        pb: { xs: "calc(32px + env(safe-area-inset-bottom))", md: 5 },
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: "grid",
            gap: { xs: 4, md: 6 },
            gridTemplateColumns: { xs: "1fr 1fr", md: "2fr 1fr 1fr" },
          }}
        >
          {footerGroups.map((group) => (
            <Box
              component="nav"
              key={group.title}
              aria-label={group.title}
              sx={{ gridColumn: group.columns ? { xs: "1 / -1", md: "auto" } : "auto", minWidth: 0 }}
            >
              <Typography
                component="h2"
                sx={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: ink[900],
                  mb: 1,
                }}
              >
                {group.title}
              </Typography>
              <Box
                component="ul"
                sx={{
                  listStyle: "none",
                  p: 0,
                  m: 0,
                  display: "grid",
                  columnGap: 3,
                  gridTemplateColumns: group.columns ? { xs: "1fr 1fr" } : "1fr",
                }}
              >
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Box component={RouterLink} to={link.to} sx={footerLinkSx}>
                      {link.label}
                    </Box>
                  </li>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
        <Typography
          sx={{
            mt: { xs: 4, md: 6 },
            pt: 3,
            borderTop: `1px solid ${ink[200]}`,
            color: ink[500],
            fontSize: "0.875rem",
          }}
        >
          © {new Date().getFullYear()} MakeMyForte. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
}

/** Page frame for public pages: skip link, top bar, main landmark, footer. */
export function PublicPage({ children }) {
  return (
    <Box sx={{ bgcolor: ink[50], minHeight: "100vh", overflowX: "clip", display: "flex", flexDirection: "column" }}>
      <SkipLink />
      <PublicNav />
      <Box component="main" id="main" sx={{ flex: 1 }}>
        {children}
      </Box>
      <PublicFooter />
    </Box>
  );
}

// `compact` drops the current page on phones, where the heading directly
// below already says it.
export const Breadcrumbs = ({ trail, compact = false }) => (
  <Box component="nav" aria-label="Breadcrumb">
    <Box
      component="ol"
      sx={{
        listStyle: "none",
        p: 0,
        m: 0,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        columnGap: 0.75,
        fontSize: "0.875rem",
        color: neu.night.muted,
      }}
    >
      {trail.map((item, index) => {
        const last = index === trail.length - 1;
        return (
          <Box
            component="li"
            key={item.to || item.label}
            sx={{
              display: last && compact ? { xs: "none", sm: "inline-flex" } : "inline-flex",
              alignItems: "center",
              gap: 0.75,
              minWidth: 0,
            }}
          >
            {index > 0 && (
              <Box component="span" aria-hidden sx={{ opacity: 0.7 }}>
                /
              </Box>
            )}
            {last || !item.to ? (
              <Box
                component="span"
                aria-current={last ? "page" : undefined}
                sx={{
                  color: neu.night.soft,
                  py: 1,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: { xs: "56vw", sm: 420 },
                }}
              >
                {item.label}
              </Box>
            ) : (
              <Box
                component={RouterLink}
                to={item.to}
                sx={{
                  color: neu.night.soft,
                  py: 1,
                  textDecoration: "underline",
                  textDecorationColor: "rgba(201,199,238,0.45)",
                  textUnderlineOffset: 3,
                  "&:hover": { color: "#fff" },
                  "&:focus-visible": { outline: "2px solid #fff", outlineOffset: 2, borderRadius: 4 },
                }}
              >
                {item.label}
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  </Box>
);
