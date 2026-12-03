import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  FormControl,
  FormControlLabel,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import ArticleRounded from "@mui/icons-material/ArticleRounded";
import EditRounded from "@mui/icons-material/EditRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { getContent, saveAnnouncement, setBlogOverride } from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import { AnnouncementBar } from "../SiteAnnouncement";
import PostEditor from "./PostEditor";
import { Card, EmptyNotice, ErrorNotice, LoadingRows, StatusChip } from "./ui";
import {
  ANNOUNCEMENT_LIMITS,
  CATEGORIES,
  categoryLabel,
  formatDate,
  formatNumber,
  useAsync,
} from "./adminUtils";

// The posts that ship with the app. Their text lives in the code.
const builtInModules = import.meta.glob("../../content/blog/posts/*.js", {
  eager: true,
  import: "default",
});
const BUILT_IN = Object.values(builtInModules)
  .filter((post) => post && typeof post.slug === "string")
  .map((post) => ({
    slug: post.slug,
    title: post.title || post.slug,
    category: post.category || "",
    date: Date.parse(post.updatedAt || post.publishedAt) || null,
  }));
const BUILT_IN_SLUGS = new Set(BUILT_IN.map((post) => post.slug));

const hrefProblem = (href) => {
  if (!href) return "";
  if (href.length > ANNOUNCEMENT_LIMITS.href) return `Keep the link to ${ANNOUNCEMENT_LIMITS.href} characters.`;
  if (/[\s<>"']/.test(href)) return "The link can't contain spaces or quotes.";
  if ((href.startsWith("/") && !href.startsWith("//")) || href.startsWith("https://")) return "";
  return 'Start the link with "/" for a page on this site, or "https://".';
};

const AnnouncementForm = ({ initial, onSaved }) => {
  const [enabled, setEnabled] = useState(initial?.enabled === true);
  const [text, setText] = useState(initial?.text || "");
  const [href, setHref] = useState(initial?.href || "");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const trimmed = text.trim();
  const link = href.trim();
  const textProblem =
    trimmed.length > ANNOUNCEMENT_LIMITS.text
      ? `Keep it to ${ANNOUNCEMENT_LIMITS.text} characters.`
      : enabled && !trimmed
        ? "Write the announcement before turning it on."
        : "";
  const linkProblem = hrefProblem(link);

  const save = async (event) => {
    event.preventDefault();
    if (textProblem || linkProblem) return;
    setBusy(true);
    setFailure("");
    try {
      await saveAnnouncement({ enabled, text: trimmed, href: link });
      onSaved(enabled ? "Announcement saved. It is now showing on the site." : "Announcement saved. It is switched off.");
    } catch (problem) {
      setFailure(problem?.message || "Couldn't save the announcement. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card
      title="Site announcement"
      subtitle="A short bar shown at the top of the home page and the dashboard"
      headingId="announcement-heading"
    >
      <Box component="form" onSubmit={save} noValidate sx={{ display: "grid", gap: 2 }}>
        <FormControlLabel
          control={<Switch checked={enabled} onChange={(event) => setEnabled(event.target.checked)} />}
          label="Show the announcement"
          sx={{ minHeight: 44, width: "fit-content" }}
        />
        <TextField
          label="Announcement text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          error={Boolean(textProblem)}
          helperText={textProblem || `${trimmed.length} of ${ANNOUNCEMENT_LIMITS.text} characters`}
          multiline
          minRows={2}
          fullWidth
        />
        <TextField
          label="Link (optional)"
          value={href}
          onChange={(event) => setHref(event.target.value)}
          error={Boolean(linkProblem)}
          helperText={linkProblem || 'For example "/blogs" or "https://example.com/news"'}
          fullWidth
          inputProps={{ spellCheck: false, autoCapitalize: "none" }}
        />
        {trimmed && !textProblem && (
          <Box>
            <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: ink[500], mb: 1 }}>
              Preview{enabled ? "" : " (currently switched off)"}
            </Typography>
            <AnnouncementBar text={trimmed} href={linkProblem ? "" : link} />
          </Box>
        )}
        {failure && <Alert severity="error">{failure}</Alert>}
        <Box>
          <Button type="submit" variant="contained" disabled={busy || Boolean(textProblem || linkProblem)}>
            {busy ? "Saving…" : "Save announcement"}
          </Button>
        </Box>
      </Box>
    </Card>
  );
};

const STATUS_FILTERS = [
  { value: "all", label: "All posts" },
  { value: "published", label: "Published by admins" },
  { value: "draft", label: "Drafts" },
  { value: "builtin", label: "Built-in" },
  { value: "hidden", label: "Hidden" },
  { value: "featured", label: "Featured" },
];

const PostRow = ({ post, busy, onEdit, onOverride }) => (
  <Box
    component="li"
    sx={{
      display: "flex",
      alignItems: "center",
      flexWrap: "wrap",
      columnGap: 2,
      rowGap: 1,
      p: { xs: 1.5, sm: 2 },
      mb: 1.5,
      borderRadius: "20px",
      background: neu.face,
      boxShadow: neu.shadow.raisedSm,
    }}
  >
    <Box sx={{ flex: "1 1 260px", minWidth: 0 }}>
      <Typography sx={{ fontWeight: 700, color: ink[900], fontSize: "0.9375rem", overflowWrap: "anywhere" }}>
        {post.title}
      </Typography>
      <Typography sx={{ fontSize: "0.8125rem", color: ink[500] }}>
        {categoryLabel(post.category)} · {post.kind === "builtin" ? "Updated" : "Edited"} {formatDate(post.date)}
      </Typography>
      <Box sx={{ display: "flex", gap: 0.75, flexWrap: "wrap", mt: 0.75 }}>
        {post.kind === "builtin" ? (
          <StatusChip>Built-in</StatusChip>
        ) : post.published ? (
          <StatusChip tone="good">Published</StatusChip>
        ) : (
          <StatusChip tone="warn">Draft</StatusChip>
        )}
        {post.changed && <StatusChip tone="warn">Unpublished changes</StatusChip>}
        {post.hidden && <StatusChip tone="bad">Hidden</StatusChip>}
        {post.featured && <StatusChip tone="brand">Featured</StatusChip>}
      </Box>
    </Box>
    {post.kind === "builtin" ? (
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", columnGap: 1 }}>
        <FormControlLabel
          sx={{ minHeight: 44, mr: 1 }}
          control={
            <Switch
              checked={post.hidden}
              disabled={busy}
              onChange={(event) => onOverride(post, { hidden: event.target.checked, featured: post.featured })}
              inputProps={{ "aria-label": `Hide ${post.title}` }}
            />
          }
          label="Hidden"
        />
        <FormControlLabel
          sx={{ minHeight: 44, mr: 1 }}
          control={
            <Switch
              checked={post.featured}
              disabled={busy}
              onChange={(event) => onOverride(post, { hidden: post.hidden, featured: event.target.checked })}
              inputProps={{ "aria-label": `Feature ${post.title}` }}
            />
          }
          label="Featured"
        />
        <Button
          component="a"
          href={`/blog/${post.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          endIcon={<OpenInNewRounded />}
          aria-label={`View ${post.title} in a new tab`}
        >
          View
        </Button>
      </Box>
    ) : (
      <Button variant="outlined" startIcon={<EditRounded />} onClick={() => onEdit(post.slug)} aria-label={`Edit ${post.title}`}>
        Edit
      </Button>
    )}
  </Box>
);

const ContentSection = ({ onNotice }) => {
  const { data, error, loading, reload } = useAsync(() => getContent(), []);
  const [editing, setEditing] = useState(null); // null | { slug } | { isNew: true }
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("all");
  const [overrideBusy, setOverrideBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const posts = useMemo(() => {
    const drafts = data?.drafts || {};
    const published = data?.published || {};
    const overrides = data?.overrides || {};
    const adminSlugs = [...new Set([...Object.keys(drafts), ...Object.keys(published)])];
    const written = adminSlugs.map((slug) => {
      const draft = drafts[slug];
      const live = published[slug];
      const source = draft || live;
      return {
        kind: "admin",
        slug,
        title: source.title || slug,
        category: source.category || "",
        date: source.updatedAt || null,
        published: Boolean(live),
        changed: Boolean(live && draft && (draft.updatedAt || 0) > (live.updatedAt || 0)),
        hidden: false,
        featured: false,
      };
    });
    const builtIn = BUILT_IN.filter((post) => !adminSlugs.includes(post.slug)).map((post) => ({
      kind: "builtin",
      ...post,
      hidden: overrides[post.slug]?.hidden === true,
      featured: overrides[post.slug]?.featured === true,
    }));
    return [
      ...written.sort((a, b) => (b.date || 0) - (a.date || 0)),
      ...builtIn.sort((a, b) => (b.date || 0) - (a.date || 0)),
    ];
  }, [data]);

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return posts.filter((post) => {
      if (needle && !post.title.toLowerCase().includes(needle) && !post.slug.includes(needle)) return false;
      if (category && post.category !== category) return false;
      if (status === "published") return post.kind === "admin" && post.published;
      if (status === "draft") return post.kind === "admin" && (!post.published || post.changed);
      if (status === "builtin") return post.kind === "builtin";
      if (status === "hidden") return post.hidden;
      if (status === "featured") return post.featured;
      return true;
    });
  }, [posts, search, category, status]);

  if (!data && loading) return <LoadingRows rows={5} height={72} label="Loading content" />;
  if (!data) return <ErrorNotice message={error} onRetry={() => reload()} />;

  if (editing) {
    const slug = editing.slug || "";
    const taken = new Set([...BUILT_IN_SLUGS, ...Object.keys(data.drafts), ...Object.keys(data.published)]);
    return (
      <PostEditor
        key={slug || "new"}
        slug={slug}
        draft={slug ? data.drafts[slug] : null}
        published={slug ? data.published[slug] : null}
        takenSlugs={taken}
        onClose={() => setEditing(null)}
        onChanged={async (message, nextSlug) => {
          onNotice(message);
          // Load the saved copy first, so the editor reopens on real data.
          await reload();
          setEditing(nextSlug ? { slug: nextSlug } : null);
        }}
      />
    );
  }

  const override = async (post, next) => {
    setOverrideBusy(true);
    setFailure("");
    try {
      await setBlogOverride(post.slug, next);
      onNotice(`“${post.title}” updated.`);
      reload();
    } catch (problem) {
      setFailure(problem?.message || "Couldn't update that post. Please try again.");
    } finally {
      setOverrideBusy(false);
    }
  };

  return (
    <Box sx={{ display: "grid", gap: { xs: 2, sm: 3 } }}>
      {error && <ErrorNotice message={error} onRetry={() => reload()} />}
      <AnnouncementForm
        key={data.announcement?.updatedAt || "none"}
        initial={data.announcement}
        onSaved={(message) => {
          onNotice(message);
          reload();
        }}
      />
      <Card
        title="Blog posts"
        subtitle={`${formatNumber(posts.length)} posts. Built-in posts are edited in the code; here you can hide or feature them.`}
        headingId="posts-heading"
        action={
          <Button variant="contained" startIcon={<AddRounded />} onClick={() => setEditing({ isNew: true })}>
            New post
          </Button>
        }
      >
        <Box sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", mb: 2.5 }}>
          <TextField
            size="small"
            label="Search posts"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ flex: "1 1 220px", maxWidth: 360 }}
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <SearchRounded fontSize="small" aria-hidden />
                </InputAdornment>
              ),
            }}
          />
          <FormControl size="small" sx={{ flex: "1 1 180px", maxWidth: 240 }}>
            <InputLabel id="posts-category-label">Category</InputLabel>
            <Select
              labelId="posts-category-label"
              label="Category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <MenuItem value="">All categories</MenuItem>
              {CATEGORIES.map((entry) => (
                <MenuItem key={entry.id} value={entry.id}>
                  {entry.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl size="small" sx={{ flex: "1 1 180px", maxWidth: 240 }}>
            <InputLabel id="posts-status-label">Status</InputLabel>
            <Select
              labelId="posts-status-label"
              label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              {STATUS_FILTERS.map((entry) => (
                <MenuItem key={entry.value} value={entry.value}>
                  {entry.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        {failure && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {failure}
          </Alert>
        )}
        {visible.length ? (
          <Box component="ul" aria-label="Blog posts" sx={{ listStyle: "none", p: 0, m: 0 }}>
            {visible.map((post) => (
              <PostRow
                key={`${post.kind}-${post.slug}`}
                post={post}
                busy={overrideBusy}
                onEdit={(slug) => setEditing({ slug })}
                onOverride={override}
              />
            ))}
          </Box>
        ) : (
          <EmptyNotice icon={<ArticleRounded />} title={posts.length ? "No posts match these filters" : "No posts yet"}>
            {posts.length ? "Clear the search or choose another filter." : "Write the first one with “New post”."}
          </EmptyNotice>
        )}
      </Card>
    </Box>
  );
};

export default ContentSection;
