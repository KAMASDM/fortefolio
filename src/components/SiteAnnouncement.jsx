import { useEffect, useState } from "react";
import { Box, IconButton } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import CampaignRounded from "@mui/icons-material/CampaignRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { ink, neu } from "../design/tokens";
import { nightRaised } from "../design/neumorphic";
import { subscribeAnnouncement } from "../services/announcement";

const DISMISSED_KEY = "announcement.dismissed";

const TONES = {
  light: {
    bar: { background: neu.face, boxShadow: neu.shadow.raisedSm, color: ink[900] },
    icon: "primary.main",
    link: "primary.dark",
    close: ink[500],
    focus: "primary.main",
  },
  night: {
    bar: { ...nightRaised, color: "#fff" },
    icon: "#D9A8FF",
    link: "#DCD2FF",
    close: neu.night.soft,
    focus: "#fff",
  },
};

/** The bar itself. Also used by the admin panel to preview an announcement. */
export const AnnouncementBar = ({ text, href, tone = "light", onDismiss, sx }) => {
  const t = TONES[tone] || TONES.light;
  const linkProps = href
    ? href.startsWith("/")
      ? { component: RouterLink, to: href }
      : { component: "a", href, target: "_blank", rel: "noopener noreferrer" }
    : null;
  return (
    <Box
      component="aside"
      aria-label="Announcement"
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        minHeight: 48,
        pl: 1.75,
        pr: onDismiss ? 0.5 : 1.75,
        py: 0.5,
        borderRadius: "18px",
        fontSize: "0.9375rem",
        fontWeight: 600,
        lineHeight: 1.35,
        ...t.bar,
        ...sx,
      }}
    >
      <CampaignRounded aria-hidden sx={{ color: t.icon, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0, py: 0.5, overflowWrap: "anywhere" }}>
        {text}
        {linkProps && (
          <Box
            {...linkProps}
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.25,
              ml: 1,
              color: t.link,
              fontWeight: 700,
              textDecoration: "underline",
              whiteSpace: "nowrap",
              borderRadius: "6px",
              "&:focus-visible": { outline: "2px solid", outlineColor: t.focus, outlineOffset: 2 },
            }}
          >
            Learn more
            <ArrowForwardRounded aria-hidden sx={{ fontSize: 16 }} />
          </Box>
        )}
      </Box>
      {onDismiss && (
        <IconButton
          aria-label="Dismiss announcement"
          onClick={onDismiss}
          sx={{ color: t.close, width: 44, height: 44, flexShrink: 0 }}
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      )}
    </Box>
  );
};

const readDismissed = () => {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) || "";
  } catch {
    return "";
  }
};

/**
 * The site-wide announcement an admin can switch on. Renders nothing when it
 * is off, missing, unreadable (offline), or already dismissed on this device.
 * A changed announcement shows again.
 */
const SiteAnnouncement = ({ tone = "light", sx, containerSx }) => {
  const [announcement, setAnnouncement] = useState(null);
  const [dismissed, setDismissed] = useState(readDismissed);

  useEffect(() => subscribeAnnouncement(setAnnouncement), []);

  if (!announcement) return null;
  const id = `${announcement.updatedAt}:${announcement.text}`;
  if (dismissed === id) return null;

  const dismiss = () => {
    setDismissed(id);
    try {
      window.localStorage.setItem(DISMISSED_KEY, id);
    } catch {
      // Private browsing: hidden for this visit only.
    }
  };

  const bar = (
    <AnnouncementBar
      text={announcement.text}
      href={announcement.href}
      tone={tone}
      onDismiss={dismiss}
      sx={sx}
    />
  );
  // `containerSx` adds a wrapper that only exists while the bar is showing.
  return containerSx ? <Box sx={containerSx}>{bar}</Box> : bar;
};

export default SiteAnnouncement;
