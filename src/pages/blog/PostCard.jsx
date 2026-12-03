import { Link as RouterLink } from "react-router-dom";
import { Box, Typography } from "@mui/material";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { brand, ink, neu, radius } from "../../design/tokens";
import { getCategory } from "../../content/blog/categories";
import { formatDate, postPath } from "../../content/blog/posts-model";
import { CategoryCover } from "./covers";

export const PostMeta = ({ post, sx }) => (
  <Typography component="p" sx={{ fontSize: "0.8125rem", color: ink[500], ...sx }}>
    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
    <Box component="span" aria-hidden sx={{ mx: 0.75 }}>
      ·
    </Box>
    {post.readMinutes} min read
  </Typography>
);

const eyebrowSx = {
  fontSize: "0.75rem",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: brand[700],
};

// The whole card is one link: the title's anchor is stretched over it, so
// there is a single, descriptively named tab stop per post.
const cardSx = {
  position: "relative",
  display: "flex",
  flexDirection: "column",
  height: "100%",
  borderRadius: `${radius.xl}px`,
  background: neu.face,
  boxShadow: neu.shadow.raised,
  overflow: "hidden",
  transition: "box-shadow .2s ease, transform .2s ease",
  "&:hover": { boxShadow: neu.shadow.raisedLg, transform: "translateY(-2px)" },
  "&:focus-within": { outline: `2px solid ${brand[600]}`, outlineOffset: 3 },
  "@media (prefers-reduced-motion: reduce)": {
    transition: "none",
    "&:hover": { transform: "none" },
  },
};

const stretchedLinkSx = {
  color: "inherit",
  textDecoration: "none",
  outline: "none",
  "&::after": { content: '""', position: "absolute", inset: 0, zIndex: 1 },
};

export function PostCard({ post, headingLevel = "h2" }) {
  const category = getCategory(post.category);
  return (
    <Box component="article" sx={cardSx}>
      <CategoryCover categoryId={post.category} />
      <Box sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1, flex: 1 }}>
        <Typography component="p" sx={eyebrowSx}>
          {category.label}
        </Typography>
        <Typography
          component={headingLevel}
          sx={{
            fontSize: "1.125rem",
            lineHeight: 1.3,
            fontWeight: 800,
            letterSpacing: "-0.015em",
            color: ink[900],
            textWrap: "balance",
          }}
        >
          <Box component={RouterLink} to={postPath(post.slug)} sx={stretchedLinkSx}>
            {post.title}
          </Box>
        </Typography>
        <Typography
          sx={{
            fontSize: "0.9375rem",
            lineHeight: 1.55,
            color: ink[700],
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {post.description}
        </Typography>
        <PostMeta post={post} sx={{ mt: "auto", pt: 1 }} />
      </Box>
    </Box>
  );
}

export function FeaturedPost({ post }) {
  const category = getCategory(post.category);
  return (
    <Box
      component="article"
      aria-label="Featured article"
      sx={{
        ...cardSx,
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "minmax(0, 5fr) minmax(0, 7fr)" },
      }}
    >
      <CategoryCover categoryId={post.category} size="lg" />
      <Box
        sx={{
          p: { xs: 2.5, md: 4 },
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 1.25,
          minWidth: 0,
        }}
      >
        <Typography component="p" sx={eyebrowSx}>
          Featured
          <Box component="span" aria-hidden sx={{ mx: 0.75 }}>
            ·
          </Box>
          {category.label}
        </Typography>
        <Typography
          component="h2"
          sx={{
            fontSize: "clamp(1.375rem, 1.1rem + 1.2vw, 1.875rem)",
            lineHeight: 1.2,
            fontWeight: 800,
            letterSpacing: "-0.025em",
            color: ink[900],
            textWrap: "balance",
          }}
        >
          <Box component={RouterLink} to={postPath(post.slug)} sx={stretchedLinkSx}>
            {post.title}
          </Box>
        </Typography>
        <Typography sx={{ fontSize: "1rem", lineHeight: 1.6, color: ink[700] }}>
          {post.description}
        </Typography>
        <PostMeta post={post} />
        <Typography
          component="span"
          aria-hidden
          sx={{
            mt: 0.5,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.5,
            fontWeight: 700,
            fontSize: "0.9375rem",
            color: brand[700],
          }}
        >
          Read the article <ArrowForwardRounded fontSize="small" />
        </Typography>
      </Box>
    </Box>
  );
}
