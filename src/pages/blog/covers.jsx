import { Box } from "@mui/material";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import ViewAgendaOutlined from "@mui/icons-material/ViewAgendaOutlined";
import FactCheckOutlined from "@mui/icons-material/FactCheckOutlined";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import AltRouteRounded from "@mui/icons-material/AltRouteRounded";
import TravelExploreRounded from "@mui/icons-material/TravelExploreRounded";
import ForumOutlined from "@mui/icons-material/ForumOutlined";
import HubOutlined from "@mui/icons-material/HubOutlined";
import ArticleOutlined from "@mui/icons-material/ArticleOutlined";

// Posts have no photographs. Each category gets its own cover: a deep
// gradient from the app's indigo family with a raised icon tile, so a grid
// of cards reads as one set while categories stay distinguishable.
// Every gradient is dark enough for white text at 4.5:1 or better.
const COVERS = {
  "resume-basics": { Icon: DescriptionOutlined, from: "#3A2F8F", to: "#1C1942", glow: "#9B80FA" },
  "resume-sections": { Icon: ViewAgendaOutlined, from: "#2B3A8C", to: "#151B45", glow: "#7FA2FF" },
  "ats-and-formatting": { Icon: FactCheckOutlined, from: "#16506B", to: "#0F2238", glow: "#62C9E8" },
  "cover-letters": { Icon: MailOutlineRounded, from: "#5A2A86", to: "#22133F", glow: "#D08CFA" },
  "career-situations": { Icon: AltRouteRounded, from: "#7A2E5E", to: "#2A1233", glow: "#F58CC0" },
  "job-search": { Icon: TravelExploreRounded, from: "#0F5A52", to: "#0C2530", glow: "#5EE0B5" },
  interviews: { Icon: ForumOutlined, from: "#7A4418", to: "#2B1830", glow: "#FFC56B" },
  "linkedin-and-branding": { Icon: HubOutlined, from: "#1F4E96", to: "#141A45", glow: "#8FB4FF" },
};
const FALLBACK = { Icon: ArticleOutlined, from: "#2F2B6E", to: "#131030", glow: "#BFADFF" };

const coverFor = (categoryId) => COVERS[categoryId] || FALLBACK;

/** Decorative cover for a post card or the featured post. */
export function CategoryCover({ categoryId, size = "md", sx }) {
  const { Icon, from, to, glow } = coverFor(categoryId);
  const tile = size === "lg" ? 84 : 60;
  return (
    <Box
      aria-hidden
      sx={{
        position: "relative",
        overflow: "hidden",
        display: "grid",
        placeItems: "center",
        minHeight: size === "lg" ? { xs: 168, md: 260 } : 132,
        background: `linear-gradient(150deg, ${from} 0%, ${to} 100%)`,
        "&::before": {
          content: '""',
          position: "absolute",
          inset: 0,
          background: `radial-gradient(55% 80% at 14% 0%, ${glow}55 0%, transparent 70%)`,
        },
        // Faint ruled lines, like the text block of a page.
        "&::after": {
          content: '""',
          position: "absolute",
          right: -24,
          bottom: -18,
          width: "58%",
          height: "70%",
          borderRadius: "18px 0 0 0",
          border: "1px solid rgba(255,255,255,0.14)",
          background:
            "repeating-linear-gradient(180deg, rgba(255,255,255,0.10) 0 3px, transparent 3px 16px)",
          backgroundPosition: "18px 22px",
          backgroundSize: "70% 100%",
          backgroundRepeat: "no-repeat",
          transform: "rotate(-6deg)",
        },
        ...sx,
      }}
    >
      <Box
        sx={{
          position: "relative",
          zIndex: 1,
          width: tile,
          height: tile,
          display: "grid",
          placeItems: "center",
          borderRadius: `${Math.round(tile * 0.34)}px`,
          background: "linear-gradient(145deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.05) 100%)",
          border: "1px solid rgba(255,255,255,0.22)",
          boxShadow: `0 10px 24px rgba(4, 3, 16, 0.45), 0 0 22px ${glow}40`,
          color: "#fff",
        }}
      >
        <Icon sx={{ fontSize: tile * 0.5 }} />
      </Box>
    </Box>
  );
}

/** Small icon for a category, for pills and inline labels. */
export function CategoryIcon({ categoryId, ...rest }) {
  const { Icon } = coverFor(categoryId);
  return <Icon {...rest} />;
}
