import { useEffect, useRef, useState } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import LinkedIn from "@mui/icons-material/LinkedIn";
import XIcon from "@mui/icons-material/X";
import WhatsApp from "@mui/icons-material/WhatsApp";
import FacebookRounded from "@mui/icons-material/FacebookRounded";
import EmailOutlined from "@mui/icons-material/EmailOutlined";
import { accent, brand, ink, neu } from "../../design/tokens";
import { shareTargets } from "./shareTargets";

const ICONS = {
  linkedin: <LinkedIn fontSize="small" />,
  x: <XIcon fontSize="small" />,
  whatsapp: <WhatsApp fontSize="small" />,
  facebook: <FacebookRounded fontSize="small" />,
  email: <EmailOutlined fontSize="small" />,
};

const keySx = {
  width: 44,
  height: 44,
  borderRadius: "14px",
  color: ink[700],
  background: neu.face,
  boxShadow: neu.shadow.raisedSm,
  transition: "box-shadow .2s ease, color .2s ease",
  "&:hover": { color: brand[700], boxShadow: neu.shadow.raised },
  "&:active": { boxShadow: neu.shadow.pressed },
  "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
};

/**
 * Share row: the device's own share sheet where there is one, copy link
 * (confirmed visibly and to screen readers), then the common networks.
 * `url` must be the canonical absolute URL.
 */
export default function ShareButtons({ url, title, label = "Share this article" }) {
  const [status, setStatus] = useState("");
  const [canShare, setCanShare] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    return () => clearTimeout(timer.current);
  }, []);

  const announce = (message) => {
    setStatus(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 4000);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      announce("Link copied");
    } catch {
      announce(`Copy this link: ${url}`);
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title, url });
    } catch (error) {
      if (error?.name !== "AbortError") copy();
    }
  };

  const copied = status === "Link copied";
  return (
    <Box component="section" aria-label={label}>
      <Typography
        component="h2"
        sx={{ fontSize: "0.8125rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: ink[500], mb: 1.5 }}
      >
        {label}
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.25, alignItems: "center" }}>
        {canShare && (
          <ButtonBase onClick={nativeShare} aria-label="Share using this device" sx={keySx}>
            <IosShareRounded fontSize="small" />
          </ButtonBase>
        )}
        <ButtonBase
          onClick={copy}
          sx={{
            ...keySx,
            width: "auto",
            px: 1.75,
            gap: 0.75,
            fontFamily: "inherit",
            fontWeight: 700,
            fontSize: "0.875rem",
            color: copied ? accent.mint : ink[700],
          }}
        >
          {copied ? <CheckRounded fontSize="small" /> : <ContentCopyRounded fontSize="small" />}
          Copy link
        </ButtonBase>
        {shareTargets(url, title).map(({ key, label: name, href, sameTab }) => (
          <ButtonBase
            key={key}
            component="a"
            href={href}
            aria-label={name}
            {...(sameTab ? {} : { target: "_blank", rel: "noopener noreferrer" })}
            sx={keySx}
          >
            {ICONS[key]}
          </ButtonBase>
        ))}
      </Box>
      {/* Always in the DOM so the change is announced. */}
      <Typography
        role="status"
        aria-live="polite"
        sx={{
          mt: 1,
          minHeight: "1.5em",
          fontSize: "0.875rem",
          fontWeight: 600,
          color: copied ? accent.mint : ink[700],
          overflowWrap: "anywhere",
        }}
      >
        {status}
      </Typography>
    </Box>
  );
}
