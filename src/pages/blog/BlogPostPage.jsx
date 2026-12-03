import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Container, Skeleton, Typography } from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { CurvedSheet, NightPanel } from "../../components/Neu/NightPanel";
import Seo from "../../components/Seo/Seo";
import { useAuth } from "../../context/AuthContext";
import { brand, ink, neu, radius } from "../../design/tokens";
import { categoryPath, getCategory } from "../../content/blog/categories";
import { renderMarkdown } from "../../content/blog/markdown";
import {
  adjacentPosts,
  formatDate,
  postPath,
  relatedPosts,
} from "../../content/blog/posts-model";
import { getPostBySlug, peekPost, useBlogPosts } from "../../services/contentService";
import { postMeta } from "../../seo/meta";
import { absoluteUrl, BLOG_AUTHOR } from "../../seo/site";
import { BLOG_INDEX } from "../../seo/routes";
import NotFoundPage from "../NotFoundPage";
import { Breadcrumbs, PublicPage } from "./PublicChrome";
import { PostCard } from "./PostCard";
import ShareButtons from "./ShareButtons";
import { CategoryIcon } from "./covers";

// Sticky bar (56px) plus its notch (32px) plus breathing room.
const ANCHOR_OFFSET = 104;

const linkSx = {
  color: brand[700],
  fontWeight: 600,
  textDecoration: "underline",
  textDecorationThickness: "1px",
  textUnderlineOffset: "3px",
  "&:hover": { color: brand[800], textDecorationThickness: "2px" },
  "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2, borderRadius: 4 },
};

// Typography for the rendered Markdown. The measure is capped at 70
// characters; headings carry anchor ids for the table of contents.
const proseSx = {
  maxWidth: "70ch",
  fontSize: { xs: "1.0625rem", md: "1.125rem" },
  lineHeight: 1.75,
  color: ink[700],
  overflowWrap: "break-word",
  "& > :first-of-type": { mt: 0 },
  "& p": { my: "1.15em" },
  "& h2, & h3": {
    color: ink[900],
    fontWeight: 800,
    letterSpacing: "-0.02em",
    lineHeight: 1.25,
    textWrap: "balance",
    scrollMarginTop: `${ANCHOR_OFFSET}px`,
  },
  "& h2": { fontSize: { xs: "1.5rem", md: "1.75rem" }, mt: "2.2em", mb: "0.6em" },
  "& h3": { fontSize: { xs: "1.25rem", md: "1.375rem" }, mt: "1.8em", mb: "0.5em" },
  "& ul, & ol": { my: "1.15em", pl: "1.4em" },
  "& li": { my: "0.45em", pl: "0.25em" },
  "& li::marker": { color: brand[600], fontWeight: 700 },
  "& strong": { color: ink[900], fontWeight: 700 },
  "& a": linkSx,
  "& blockquote": {
    my: "1.6em",
    mx: 0,
    px: { xs: 2.25, md: 3 },
    py: 0.5,
    borderRadius: `${radius.lg}px`,
    borderLeft: `4px solid ${brand[500]}`,
    bgcolor: neu.sunken,
    boxShadow: neu.shadow.pressed,
    color: ink[900],
  },
};

const sectionLabelSx = {
  fontSize: "0.8125rem",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: ink[500],
};

const tocLinkSx = {
  display: "flex",
  alignItems: "center",
  minHeight: { xs: 44, lg: 36 },
  py: 0.5,
  pl: 1.5,
  borderLeft: `2px solid ${ink[200]}`,
  fontSize: "0.9375rem",
  lineHeight: 1.35,
  color: ink[700],
  textDecoration: "none",
  "&:hover": { color: brand[700], borderLeftColor: brand[500] },
  "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
};

const TocList = ({ headings }) => (
  <Box component="ol" sx={{ listStyle: "none", p: 0, m: 0 }}>
    {headings.map((heading) => (
      <li key={heading.id}>
        <Box component="a" href={`#${heading.id}`} sx={tocLinkSx}>
          {heading.text}
        </Box>
      </li>
    ))}
  </Box>
);

// Desktop: a sticky list beside the article.
function TableOfContents({ headings, sx }) {
  if (headings.length < 2) return null;
  return (
    <Box component="nav" aria-label="On this page" sx={sx}>
      <Typography component="h2" sx={{ ...sectionLabelSx, mb: 1 }}>
        On this page
      </Typography>
      <TocList headings={headings} />
    </Box>
  );
}

// Phones and tablets: collapsed above the article, so the text starts on
// the first screen.
function CompactContents({ headings, sx }) {
  if (headings.length < 2) return null;
  return (
    <Box
      component="details"
      sx={{
        "& summary": {
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 52,
          px: 2.25,
          cursor: "pointer",
          listStyle: "none",
          fontWeight: 700,
          color: ink[900],
          borderRadius: "inherit",
          "&::-webkit-details-marker": { display: "none" },
          "&::after": { content: '"+"', fontSize: "1.375rem", fontWeight: 500, color: brand[700] },
          "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
        },
        "&[open] summary::after": { content: '"\u2212"' },
        ...sx,
      }}
    >
      <summary>On this page ({headings.length} sections)</summary>
      <Box component="nav" aria-label="On this page" sx={{ px: 2.25, pb: 2 }}>
        <TocList headings={headings} />
      </Box>
    </Box>
  );
}

const AdjacentLink = ({ post, direction }) => {
  const next = direction === "next";
  return (
    <Box
      component={RouterLink}
      to={postPath(post.slug)}
      rel={next ? "next" : "prev"}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 0.5,
        p: 2.25,
        minHeight: 44,
        borderRadius: `${radius.lg}px`,
        background: neu.face,
        boxShadow: neu.shadow.raisedSm,
        textDecoration: "none",
        textAlign: next ? { sm: "right" } : "left",
        gridColumn: next ? { sm: 2 } : { sm: 1 },
        "&:hover": { boxShadow: neu.shadow.raised },
        "&:hover .adjacent-title": { color: brand[700] },
        "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
      }}
    >
      <Box
        component="span"
        sx={{
          ...sectionLabelSx,
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          justifyContent: next ? { sm: "flex-end" } : "flex-start",
        }}
      >
        {!next && <ArrowBackRounded sx={{ fontSize: 16 }} />}
        {next ? "Next article" : "Previous article"}
        {next && <ArrowForwardRounded sx={{ fontSize: 16 }} />}
      </Box>
      <Box component="span" className="adjacent-title" sx={{ fontWeight: 700, color: ink[900], lineHeight: 1.35 }}>
        {post.title}
      </Box>
    </Box>
  );
};

export default function BlogPostPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { posts, remoteLoaded } = useBlogPosts();
  // Known from the list straight away for built-in posts, so the heading
  // paints before the article body has been fetched.
  const listed = useMemo(() => posts.find((post) => post.slug === slug) || null, [posts, slug]);
  const [loaded, setLoaded] = useState(() => {
    const ready = peekPost(slug);
    return { slug: ready ? slug : "", post: ready, done: Boolean(ready) };
  });

  useEffect(() => {
    let active = true;
    setLoaded((current) => {
      if (current.slug === slug) return current;
      const ready = peekPost(slug);
      return { slug, post: ready, done: Boolean(ready) };
    });
    getPostBySlug(slug)
      .then((post) => active && setLoaded({ slug, post, done: true }))
      .catch(() => active && setLoaded({ slug, post: null, done: true }));
    return () => {
      active = false;
    };
    // Re-resolve once admin content arrives: it can replace or hide a post.
  }, [slug, remoteLoaded]);

  const full = loaded.slug === slug ? loaded.post : null;
  const post = full || listed;
  const rendered = useMemo(() => (full?.body ? renderMarkdown(full.body) : null), [full]);
  const meta = useMemo(() => (post ? postMeta(post) : null), [post]);
  const related = useMemo(() => (post ? relatedPosts(posts, post, 3) : []), [posts, post]);
  const { newer, older } = useMemo(
    () => (post ? adjacentPosts(posts, post) : { newer: null, older: null }),
    [posts, post],
  );

  // Arriving with #section in the URL: scroll once the article exists.
  useEffect(() => {
    if (!rendered || !location.hash) return;
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }, [rendered, location.hash]);

  const resolved = loaded.slug === slug && loaded.done;
  if (!post) {
    if (!resolved || (!remoteLoaded && !listed))
      return (
        <PublicPage>
          <Container maxWidth="md" sx={{ py: 12 }} role="status" aria-label="Loading article">
            <Skeleton variant="text" sx={{ fontSize: "3rem" }} />
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="rounded" height={240} sx={{ mt: 4 }} />
          </Container>
        </PublicPage>
      );
    return (
      <NotFoundPage
        title="Article not found"
        message="There's no article at this address. It may have been renamed or removed. The blog has plenty of others."
      />
    );
  }

  const category = getCategory(post.category);
  const url = absoluteUrl(postPath(post.slug));
  const h2s = rendered ? rendered.headings.filter((heading) => heading.level === 2) : [];
  const updated = post.updatedAt && post.updatedAt !== post.publishedAt;

  // Links inside the article are plain anchors; same-site ones are handed
  // to the router so they don't reload the app.
  const onBodyClick = (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.("a[data-internal]");
    const href = anchor?.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    event.preventDefault();
    navigate(href);
  };

  return (
    <PublicPage>
      <Seo meta={meta} />
      <Box component="article" aria-labelledby="post-title">
        <NightPanel component="header">
          <Container maxWidth="lg" sx={{ pt: { xs: 6, md: 7 }, pb: { xs: 3, md: 4 } }}>
            <Breadcrumbs
              compact
              trail={[
                { label: "Home", to: "/" },
                { label: BLOG_INDEX.name, to: BLOG_INDEX.path },
                { label: category.label, to: categoryPath(category.id) },
                { label: post.title },
              ]}
            />
            <Typography
              component="h1"
              id="post-title"
              sx={{
                mt: 1.5,
                maxWidth: "22ch",
                fontSize: "clamp(1.875rem, 1.25rem + 2.9vw, 3.25rem)",
                lineHeight: 1.1,
                fontWeight: 800,
                letterSpacing: "-0.03em",
                textWrap: "balance",
              }}
            >
              {post.title}
            </Typography>
            <Typography
              sx={{
                mt: 2,
                maxWidth: "62ch",
                fontSize: { xs: "1.0625rem", md: "1.1875rem" },
                lineHeight: 1.6,
                color: neu.night.soft,
              }}
            >
              {post.description}
            </Typography>
            <Box
              sx={{
                mt: 2.5,
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                columnGap: 2,
                rowGap: 0.5,
                fontSize: "0.9375rem",
                color: neu.night.soft,
              }}
            >
              <Box
                component={RouterLink}
                to={categoryPath(category.id)}
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  minHeight: 36,
                  px: 1.5,
                  borderRadius: 999,
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  color: "#fff",
                  textDecoration: "none",
                  background: neu.night.face,
                  border: `1px solid ${neu.night.hairline}`,
                  boxShadow: neu.night.shadow.raisedSm,
                  "&:focus-visible": { outline: "2px solid #fff", outlineOffset: 2 },
                }}
              >
                <CategoryIcon categoryId={category.id} sx={{ fontSize: 16 }} />
                {category.label}
              </Box>
              <span>By {BLOG_AUTHOR}</span>
              <span>
                Published <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
              </span>
              {updated && (
                <span>
                  Updated <time dateTime={post.updatedAt}>{formatDate(post.updatedAt)}</time>
                </span>
              )}
              <span>{post.readMinutes} min read</span>
            </Box>
          </Container>
        </NightPanel>

        <CurvedSheet>
          <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 7 }, pb: { xs: 6, md: 9 } }}>
            <Box
              sx={{
                display: "grid",
                columnGap: 8,
                gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 260px" },
                alignItems: "start",
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                {/* Phones and tablets: contents above the article. */}
                <CompactContents
                  headings={h2s}
                  sx={{
                    display: { xs: "block", lg: "none" },
                    mb: 4,
                    maxWidth: "70ch",
                    borderRadius: `${radius.lg}px`,
                    background: neu.face,
                    boxShadow: neu.shadow.raisedSm,
                  }}
                />
                {rendered ? (
                  <Box
                    className="post-body"
                    sx={proseSx}
                    onClick={onBodyClick}
                    // Safe: renderMarkdown escapes all HTML in the source
                    // and emits only its own small set of tags.
                    dangerouslySetInnerHTML={{ __html: rendered.html }}
                  />
                ) : (
                  <Box sx={{ maxWidth: "70ch" }} role="status" aria-label="Loading article">
                    {[100, 96, 92, 60, 100, 94, 80].map((width, index) => (
                      <Skeleton key={index} variant="text" width={`${width}%`} sx={{ fontSize: "1.25rem" }} />
                    ))}
                  </Box>
                )}

                {post.tags.length > 0 && (
                  <Box sx={{ mt: 5, maxWidth: "70ch" }}>
                    <Typography component="h2" sx={{ ...sectionLabelSx, mb: 1.5 }}>
                      Tags
                    </Typography>
                    <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, display: "flex", flexWrap: "wrap", gap: 1 }}>
                      {post.tags.map((tag) => (
                        <li key={tag}>
                          <Box
                            component={RouterLink}
                            to={`${BLOG_INDEX.path}?q=${encodeURIComponent(tag)}`}
                            rel="nofollow"
                            sx={{
                              display: "inline-flex",
                              alignItems: "center",
                              minHeight: { xs: 44, md: 36 },
                              px: 1.5,
                              borderRadius: `${radius.sm}px`,
                              fontSize: "0.875rem",
                              fontWeight: 600,
                              color: ink[700],
                              textDecoration: "none",
                              bgcolor: neu.sunken,
                              boxShadow: neu.shadow.pressed,
                              "&:hover": { color: brand[700] },
                              "&:focus-visible": { outline: `2px solid ${brand[600]}`, outlineOffset: 2 },
                            }}
                          >
                            {tag}
                          </Box>
                        </li>
                      ))}
                    </Box>
                  </Box>
                )}

                <Box sx={{ mt: 5, maxWidth: "70ch" }}>
                  <ShareButtons url={url} title={post.title} />
                </Box>

                <Box
                  component="aside"
                  aria-labelledby="post-cta"
                  sx={{
                    mt: 4,
                    maxWidth: "70ch",
                    p: { xs: 2.5, md: 3.5 },
                    borderRadius: `${radius.xl}px`,
                    background: neu.face,
                    boxShadow: neu.shadow.raised,
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    alignItems: { sm: "center" },
                    gap: 2.5,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography component="h2" id="post-cta" sx={{ fontWeight: 800, fontSize: "1.25rem", color: ink[900] }}>
                      Put it into practice
                    </Typography>
                    <Typography sx={{ mt: 0.5, color: ink[700], lineHeight: 1.6 }}>
                      Build your resume in MakeMyForte: 24 layouts, writing help
                      you approve line by line, and PDF or Word export.
                    </Typography>
                  </Box>
                  <Button
                    component={RouterLink}
                    to={currentUser ? "/dashboard" : "/"}
                    variant="contained"
                    size="large"
                    endIcon={<ArrowForwardRounded />}
                    sx={{ flexShrink: 0, minHeight: 52, borderRadius: 3.5, fontWeight: 700, whiteSpace: "nowrap" }}
                  >
                    {currentUser ? "Open my resumes" : "Start a resume"}
                  </Button>
                </Box>
              </Box>

              <TableOfContents
                headings={h2s}
                sx={{
                  display: { xs: "none", lg: "block" },
                  position: "sticky",
                  top: ANCHOR_OFFSET,
                  maxHeight: `calc(100vh - ${ANCHOR_OFFSET + 24}px)`,
                  overflowY: "auto",
                }}
              />
            </Box>
          </Container>
        </CurvedSheet>
      </Box>

      {/* Above the sheet's stacking level, so card shadows are not clipped. */}
      <Box sx={{ bgcolor: neu.base, position: "relative", zIndex: 2 }}>
        <Container maxWidth="lg" sx={{ pb: { xs: 8, md: 12 } }}>
          {(older || newer) && (
            <Box
              component="nav"
              aria-label="More articles"
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
              }}
            >
              {older && <AdjacentLink post={older} direction="previous" />}
              {newer && <AdjacentLink post={newer} direction="next" />}
            </Box>
          )}

          {related.length > 0 && (
            <Box component="section" aria-labelledby="related-title" sx={{ mt: { xs: 6, md: 8 } }}>
              <Typography
                component="h2"
                id="related-title"
                sx={{ fontSize: { xs: "1.5rem", md: "1.75rem" }, fontWeight: 800, letterSpacing: "-0.02em", color: ink[900], mb: 3 }}
              >
                Related articles
              </Typography>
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
                {related.map((item) => (
                  <Box component="li" key={item.slug} sx={{ minWidth: 0 }}>
                    <PostCard post={item} headingLevel="h3" />
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </Container>
      </Box>
    </PublicPage>
  );
}
