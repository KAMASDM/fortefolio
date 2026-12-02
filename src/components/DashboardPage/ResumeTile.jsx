import { motion } from "framer-motion";
import { Box, ButtonBase, IconButton, Typography } from "@mui/material";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { accent, neu } from "../../design/tokens";

// Light and deep stops for the glossy document icon, by resume colour scheme.
const GLOSS = {
  purple: ["#C3ADFF", "#6D4AEC"],
  blue: ["#8EC1FF", "#2F6BE0"],
  teal: ["#7FE9D6", "#0E9C86"],
  charcoal: ["#B4BED1", "#4A556B"],
};

const GlossDoc = ({ scheme }) => {
  const key = GLOSS[scheme] ? scheme : "purple";
  const [light, deep] = GLOSS[key];
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 48 60"
      sx={{
        width: "44%",
        overflow: "visible",
        filter: `drop-shadow(0 7px 8px ${deep}73)`,
      }}
    >
      <defs>
        <linearGradient id={`gloss-body-${key}`} x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="0.8" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`gloss-shine-${key}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`gloss-clip-${key}`}>
          <rect width="48" height="60" rx="12" />
        </clipPath>
      </defs>
      <rect width="48" height="60" rx="12" fill={`url(#gloss-body-${key})`} />
      <g clipPath={`url(#gloss-clip-${key})`}>
        {/* The glossy highlight across the top of the icon. */}
        <ellipse cx="20" cy="4" rx="36" ry="22" fill={`url(#gloss-shine-${key})`} />
        <rect y="52" width="48" height="8" fill="#000" opacity="0.12" />
      </g>
      <g fill="#fff" opacity="0.95">
        <rect x="11" y="22" width="26" height="4" rx="2" />
        <rect x="11" y="31" width="26" height="4" rx="2" />
        <rect x="11" y="40" width="16" height="4" rx="2" />
      </g>
    </Box>
  );
};

/**
 * A resume as an icon tile: a raised square with a glossy document icon, the
 * title beneath and a muted line under that. Tapping opens the editor; the
 * corner button opens the same menu as a right-click.
 */
const ResumeTile = ({ resume, onEdit, onContextMenu }) => {
  const complete = resume.completionPercentage === 100;
  return (
    <Box
      component={motion.div}
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      sx={{ position: "relative", minWidth: 0 }}
    >
      <ButtonBase
        onClick={() => onEdit(resume.id)}
        onContextMenu={(event) => onContextMenu(event, resume.id)}
        aria-label={`Open ${resume.title}, ${resume.completionPercentage}% complete`}
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          borderRadius: "26px",
          "&:focus-visible .resume-tile-face": {
            outline: "2px solid",
            outlineColor: "primary.main",
            outlineOffset: 3,
          },
          "&:active .resume-tile-face": { boxShadow: neu.shadow.pressed },
        }}
      >
        <Box
          className="resume-tile-face"
          sx={{
            position: "relative",
            width: "100%",
            aspectRatio: "1",
            display: "grid",
            placeItems: "center",
            borderRadius: "28%",
            background: neu.face,
            boxShadow: neu.shadow.raised,
            transition: "box-shadow 0.15s ease",
          }}
        >
          <GlossDoc scheme={resume.colorScheme} />
          {complete && (
            <Box
              aria-hidden
              sx={{
                position: "absolute",
                left: "12%",
                top: "12%",
                width: 18,
                height: 18,
                display: "grid",
                placeItems: "center",
                borderRadius: "50%",
                bgcolor: accent.mint,
                color: "#fff",
              }}
            >
              <CheckRounded sx={{ fontSize: 13 }} />
            </Box>
          )}
        </Box>
        <Typography
          component="span"
          sx={{
            mt: 1.25,
            px: 0.25,
            width: "100%",
            fontSize: "0.8125rem",
            fontWeight: 700,
            lineHeight: 1.25,
            color: "text.primary",
            textAlign: "center",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            overflowWrap: "anywhere",
          }}
        >
          {resume.title}
        </Typography>
        <Typography
          component="span"
          variant="caption"
          sx={{ mt: 0.25, color: "text.secondary", textAlign: "center" }}
        >
          {complete ? "Complete" : `${resume.completionPercentage}% complete`}
        </Typography>
      </ButtonBase>
      <IconButton
        size="small"
        aria-label={`More options for ${resume.title}`}
        onClick={(event) => onContextMenu(event, resume.id)}
        sx={{
          position: "absolute",
          top: 2,
          right: 2,
          width: 32,
          height: 32,
          color: "text.secondary",
        }}
      >
        <MoreHorizRounded fontSize="small" />
      </IconButton>
    </Box>
  );
};

export default ResumeTile;
