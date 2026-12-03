import { useEffect, useMemo, useState } from "react";
import {
  Link as RouterLink,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  IconButton,
  InputAdornment,
  TextField,
  Typography,
} from "@mui/material";
import SearchRounded from "@mui/icons-material/SearchRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import { CurvedSheet, NightPanel } from "../../components/Neu/NightPanel";
import Seo from "../../components/Seo/Seo";
import { nightField } from "../../design/neumorphic";
import { brand, ink, neu } from "../../design/tokens";
import { CATEGORIES, categoryPath, getCategory, isKnownCategory } from "../../content/blog/categories";
import { countByCategory, filterPosts } from "../../content/blog/posts-model";
import { useBlogPosts } from "../../services/contentService";
import { blogIndexMeta } from "../../seo/meta";
import { BLOG_INDEX } from "../../seo/routes";
import NotFoundPage from "../NotFoundPage";
import { Breadcrumbs, PublicPage } from "./PublicChrome";
import { FeaturedPost, PostCard } from "./PostCard";
import { CategoryIcon } from "./covers";

export const PAGE_SIZE = 12;

const pillSx = (selected) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: 0.75,
  flexShrink: 0,
  minHeight: 44,
  px: 1.75,
  borderRadius: 999,
  fontSize: "0.9375rem",
  fontWeight: 700,
  textDecoration: "none",
  whiteSpace: "nowrap",
  color: selected ? "#fff" : ink[700],
  background: selected ? neu.night.gradient : neu.face,
  boxShadow: selected ? neu.shadow.raisedSm : neu.shadow.raisedSm,
  transition: "box-shadow .2s ease, color .2s ease",
  "&:hover": selected ? {} : { color: brand[700], boxShadow: neu.shadow.raised },
  "&:active": { boxShadow: neu.shadow.pressed },
  "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
});

const countSx = (selected) => ({
  minWidth: 24,
  px: 0.75,
  py: 0.125,
  borderRadius: 999,
  fontSize: "0.75rem",
  fontWeight: 700,
  textAlign: "center",
  color: selected ? "#fff" : ink[700],
  bgcolor: selected ? "rgba(255,255,255,0.18)" : neu.sunken,
});

const withParams = (path, params) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) search.set(key, String(value));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
};

export default function BlogIndexPage() {
  const { category: routeCategory } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { posts, remoteLoaded } = useBlogPosts();

  const legacyCategory = searchParams.get("category");
  const query = (searchParams.get("q") || "").slice(0, 80);
  const page = Math.max(1, Math.min(50, Number.parseInt(searchParams.get("page"), 10) || 1));
  const categoryId = routeCategory || "";
  const basePath = categoryId ? categoryPath(categoryId) : BLOG_INDEX.path;

  // The field is local state so typing never waits on the router.
  const [text, setText] = useState(query);
  useEffect(() => setText(query), [query]);

  const counts = useMemo(() => countByCategory(posts), [posts]);
  const inCategory = useMemo(
    () => (categoryId ? posts.filter((post) => post.category === categoryId) : posts),
    [posts, categoryId],
  );
  const results = useMemo(
    () => filterPosts(posts, { category: categoryId, query }),
    [posts, categoryId, query],
  );
  const meta = useMemo(
    () => blogIndexMeta({ categoryId, posts: inCategory }),
    [categoryId, inCategory],
  );

  // Admin posts may introduce categories outside the built-in list.
  const pills = useMemo(() => {
    const extra = Object.keys(counts)
      .filter((id) => !isKnownCategory(id))
      .sort()
      .map(getCategory);
    return [...CATEGORIES, ...extra].filter(
      (category) => counts[category.id] || category.id === categoryId,
    );
  }, [counts, categoryId]);

  // /blogs?category=x is accepted, but each category has one address.
  if (legacyCategory && !routeCategory)
    return (
      <Navigate
        replace
        to={withParams(categoryPath(legacyCategory.toLowerCase()), { q: query })}
      />
    );

  if (categoryId && !isKnownCategory(categoryId) && !inCategory.length) {
    if (!remoteLoaded)
      return (
        <PublicPage>
          <Box role="status" aria-label="Loading" sx={{ display: "grid", placeItems: "center", py: 16 }}>
            <CircularProgress />
          </Box>
        </PublicPage>
      );
    return (
      <NotFoundPage
        title="Topic not found"
        message="There's no blog topic at this address. Browse all the articles instead."
      />
    );
  }

  const category = categoryId ? getCategory(categoryId) : null;
  const filtered = Boolean(query);
  // The featured slot is for the unfiltered first view of a listing.
  const featured = !filtered && results.length > 3 ? results[0] : null;
  const grid = featured ? results.slice(1) : results;
  const visible = grid.slice(0, page * PAGE_SIZE);
  const remaining = grid.length - visible.length;

  const updateQuery = (value) => {
    setText(value);
    navigate(withParams(basePath, { q: value.trim() ? value : "" }), {
      replace: true,
      preventScrollReset: true,
    });
  };
  const moreHref = withParams(basePath, { q: query, page: page + 1 });

  const trail = [{ label: "Home", to: "/" }, { label: BLOG_INDEX.name, to: BLOG_INDEX.path }];
  if (category) trail.push({ label: category.label });

  return (
    <PublicPage>
      <Seo meta={meta} />
      <NightPanel>
        <Container maxWidth="lg" sx={{ pt: { xs: 6, md: 7 }, pb: { xs: 3, md: 4 } }}>
          <Breadcrumbs trail={trail} />
          <Typography
            component="h1"
            sx={{
              mt: 1.5,
              fontSize: "clamp(2rem, 1.3rem + 3vw, 3.25rem)",
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              textWrap: "balance",
            }}
          >
            {category ? category.label : BLOG_INDEX.heading}
          </Typography>
          <Typography
            sx={{
              mt: 1.5,
              maxWidth: "62ch",
              fontSize: { xs: "1.0625rem", md: "1.125rem" },
              lineHeight: 1.6,
              color: neu.night.soft,
            }}
          >
            {category ? category.description : BLOG_INDEX.intro}
          </Typography>
          <Box
            component="form"
            role="search"
            onSubmit={(event) => event.preventDefault()}
            sx={{ mt: 3, maxWidth: 520 }}
          >
            <TextField
              fullWidth
              value={text}
              onChange={(event) => updateQuery(event.target.value)}
              placeholder={category ? `Search ${category.label.toLowerCase()}` : "Search articles"}
              inputProps={{ "aria-label": "Search articles", maxLength: 80, enterKeyHint: "search" }}
              sx={nightField}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded />
                  </InputAdornment>
                ),
                endAdornment: text ? (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label="Clear search"
                      onClick={() => updateQuery("")}
                      edge="end"
                      sx={{ color: neu.night.soft }}
                    >
                      <CloseRounded fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />
          </Box>
        </Container>
      </NightPanel>

      <CurvedSheet>
        <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 6 }, pb: { xs: 8, md: 12 } }}>
          <Box
            component="nav"
            aria-label="Topics"
            sx={{
              // Phones: one swipeable row. Larger screens: wrap.
              mx: { xs: -2, sm: 0 },
              px: { xs: 2, sm: 0 },
              py: 1,
              display: "flex",
              gap: 1.25,
              flexWrap: { xs: "nowrap", sm: "wrap" },
              overflowX: { xs: "auto", sm: "visible" },
              scrollbarWidth: "none",
              "&::-webkit-scrollbar": { display: "none" },
            }}
          >
            <Box
              component={RouterLink}
              to={withParams(BLOG_INDEX.path, { q: query })}
              aria-current={!categoryId ? "page" : undefined}
              sx={pillSx(!categoryId)}
            >
              All topics
              <Box component="span" sx={countSx(!categoryId)}>
                {posts.length}
              </Box>
            </Box>
            {pills.map((item) => {
              const selected = item.id === categoryId;
              return (
                <Box
                  key={item.id}
                  component={RouterLink}
                  to={withParams(categoryPath(item.id), { q: query })}
                  aria-current={selected ? "page" : undefined}
                  sx={pillSx(selected)}
                >
                  <CategoryIcon categoryId={item.id} sx={{ fontSize: 18 }} />
                  {item.label}
                  <Box component="span" sx={countSx(selected)}>
                    <Box component="span" sx={visuallyHidden}>
                      ,{" "}
                    </Box>
                    {counts[item.id] || 0}
                    <Box component="span" sx={visuallyHidden}>
                      {" "}
                      articles
                    </Box>
                  </Box>
                </Box>
              );
            })}
          </Box>

          <Typography
            role="status"
            aria-live="polite"
            sx={{ mt: 2.5, mb: 2.5, fontSize: "0.9375rem", color: ink[500] }}
          >
            {filtered
              ? `${results.length} ${results.length === 1 ? "article" : "articles"} matching “${query}”${category ? ` in ${category.label}` : ""}`
              : `${results.length} ${results.length === 1 ? "article" : "articles"}${category ? ` in ${category.label}` : ""}`}
          </Typography>

          {featured && (
            <Box sx={{ mb: { xs: 3, md: 4 } }}>
              <FeaturedPost post={featured} />
            </Box>
          )}

          {visible.length > 0 && (
            <Box
              component="ul"
              sx={{
                listStyle: "none",
                p: 0,
                m: 0,
                display: "grid",
                gap: { xs: 2.5, md: 3.5 },
                gridTemplateColumns: {
                  xs: "minmax(0, 1fr)",
                  sm: "repeat(2, minmax(0, 1fr))",
                  lg: "repeat(3, minmax(0, 1fr))",
                },
              }}
            >
              {visible.map((post) => (
                <Box component="li" key={post.slug} sx={{ minWidth: 0 }}>
                  <PostCard post={post} headingLevel={featured ? "h3" : "h2"} />
                </Box>
              ))}
            </Box>
          )}

          {results.length === 0 && (
            <Box
              sx={{
                p: { xs: 3, md: 5 },
                borderRadius: 5,
                bgcolor: neu.sunken,
                boxShadow: neu.shadow.pressed,
                textAlign: "center",
              }}
            >
              <Typography component="h2" sx={{ fontWeight: 800, fontSize: "1.25rem", color: ink[900] }}>
                {filtered ? "No articles match that search" : "No articles here yet"}
              </Typography>
              <Typography sx={{ mt: 1, color: ink[700] }}>
                {filtered
                  ? "Try a shorter or different word, or look through every topic."
                  : "New articles are added regularly. Browse the other topics meanwhile."}
              </Typography>
              <Button component={RouterLink} to={BLOG_INDEX.path} variant="outlined" sx={{ mt: 2.5 }}>
                Show all articles
              </Button>
            </Box>
          )}

          {remaining > 0 && (
            <Box sx={{ mt: { xs: 4, md: 5 }, textAlign: "center" }}>
              <Button
                component={RouterLink}
                to={moreHref}
                replace
                preventScrollReset
                variant="outlined"
                size="large"
                sx={{ minHeight: 52, px: 3.5, borderRadius: 3.5, fontWeight: 700 }}
              >
                Show more articles ({remaining} more)
              </Button>
            </Box>
          )}
        </Container>
      </CurvedSheet>
    </PublicPage>
  );
}

const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
};
