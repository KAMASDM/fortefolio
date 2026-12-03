import { useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import {
  deletePost,
  publishPost,
  saveDraft,
  unpublishPost,
} from "../../services/adminService";
import { ink, neu } from "../../design/tokens";
import Markdown from "./Markdown";
import { Card, StatusChip } from "./ui";
import { CATEGORIES, POST_LIMITS, categoryLabel, slugify } from "./adminUtils";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const counter = (length, max) => `${length.toLocaleString()} of ${max.toLocaleString()} characters`;

/**
 * Write or edit an admin post. `slug` is empty for a new post. Saving always
 * writes the draft; publishing copies the saved draft to the public blog.
 */
const PostEditor = ({ slug: savedSlug, draft, published, takenSlugs, onClose, onChanged }) => {
  const source = draft || published || {};
  const isNew = !savedSlug;
  // The address is part of the public link, so it is fixed once published.
  const slugLocked = Boolean(published || draft?.publishedAt);

  const [title, setTitle] = useState(source.title || "");
  const [slug, setSlug] = useState(savedSlug || "");
  const [slugEdited, setSlugEdited] = useState(!isNew);
  const [description, setDescription] = useState(source.description || "");
  const [category, setCategory] = useState(source.category || "");
  const [tags, setTags] = useState(Array.isArray(source.tags) ? source.tags : []);
  const [body, setBody] = useState(source.body || "");
  const [dirty, setDirty] = useState(false);
  const [pane, setPane] = useState("write");
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const [confirm, setConfirm] = useState(""); // "" | "delete" | "leave"

  const edit = (setter) => (value) => {
    setter(value);
    setDirty(true);
  };
  const changeTitle = (value) => {
    setTitle(value);
    setDirty(true);
    if (!slugEdited && !slugLocked) setSlug(slugify(value));
  };

  const problems = {
    title: !title.trim()
      ? "Add a title."
      : title.trim().length > POST_LIMITS.title
        ? `Keep the title to ${POST_LIMITS.title} characters.`
        : "",
    slug: !slug
      ? "Add a web address."
      : !SLUG_PATTERN.test(slug) || slug.length > POST_LIMITS.slug
        ? "Use lowercase letters, numbers and hyphens only."
        : slug !== savedSlug && takenSlugs.has(slug)
          ? "Another post already uses this address."
          : "",
    description:
      description.trim().length > POST_LIMITS.description
        ? `Keep the description to ${POST_LIMITS.description} characters.`
        : "",
    body: body.length > POST_LIMITS.body ? `Keep the article under ${POST_LIMITS.body.toLocaleString()} characters.` : "",
  };
  const canSave = !problems.title && !problems.slug && !problems.description && !problems.body;
  const missingForPublish = [
    !description.trim() && "a description",
    !category && "a category",
    !body.trim() && "the article text",
  ].filter(Boolean);
  const canPublish = canSave && missingForPublish.length === 0;

  const post = () => ({
    title: title.trim(),
    description: description.trim(),
    category,
    tags,
    body,
  });

  const run = async (name, work) => {
    setBusy(name);
    setFailure("");
    try {
      await work();
    } catch (problem) {
      setFailure(problem?.message || "That didn't work. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const store = () =>
    saveDraft({
      slug,
      previousSlug: savedSlug && savedSlug !== slug ? savedSlug : undefined,
      isNew,
      post: post(),
    });

  const save = () =>
    run("save", async () => {
      await store();
      setDirty(false);
      onChanged("Draft saved.", slug);
    });
  const publish = () =>
    run("publish", async () => {
      await store();
      await publishPost(slug);
      setDirty(false);
      onChanged(published ? "Published post updated." : "Post published.", slug);
    });
  const unpublish = () =>
    run("unpublish", async () => {
      await unpublishPost(savedSlug);
      onChanged("Post unpublished. The draft is kept.", savedSlug);
    });
  const remove = () =>
    run("delete", async () => {
      await deletePost(savedSlug);
      setConfirm("");
      onChanged("Post deleted.", null);
    });

  const leave = () => (dirty ? setConfirm("leave") : onClose());
  const working = Boolean(busy);

  const preview = (
    <Box
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: "20px",
        background: neu.sunken,
        boxShadow: neu.shadow.pressed,
        minHeight: 240,
      }}
    >
      <Typography sx={{ fontSize: "0.8125rem", fontWeight: 700, color: ink[500], mb: 0.5 }}>
        {category ? categoryLabel(category) : "No category yet"}
      </Typography>
      <Typography component="p" sx={{ fontSize: "1.625rem", fontWeight: 800, color: ink[900], lineHeight: 1.25, mb: 1, overflowWrap: "anywhere" }}>
        {title.trim() || "Untitled post"}
      </Typography>
      {description.trim() && (
        <Typography sx={{ color: ink[500], mb: 2, overflowWrap: "anywhere" }}>{description.trim()}</Typography>
      )}
      {body.trim() ? (
        <Markdown source={body} />
      ) : (
        <Typography sx={{ color: ink[500] }}>The article preview appears here as you write.</Typography>
      )}
    </Box>
  );

  return (
    <Card sx={{ display: "grid", gap: 2.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.5 }}>
        <Button startIcon={<ArrowBackRounded />} onClick={leave} disabled={working}>
          All posts
        </Button>
        <Typography component="h3" sx={{ flex: 1, minWidth: 0, fontWeight: 800, fontSize: "1.25rem", color: ink[900] }}>
          {isNew ? "New post" : "Edit post"}
        </Typography>
        {published ? (
          <StatusChip tone="good">Published</StatusChip>
        ) : (
          <StatusChip tone="warn">{isNew ? "Not saved yet" : "Draft"}</StatusChip>
        )}
        {dirty && <StatusChip>Unsaved changes</StatusChip>}
      </Box>

      <ToggleButtonGroup
        exclusive
        size="small"
        value={pane}
        onChange={(_, value) => value && setPane(value)}
        aria-label="Editor view"
        sx={{ display: { xs: "inline-flex", lg: "none" }, width: "fit-content" }}
      >
        <ToggleButton value="write" sx={{ px: 2.5, minHeight: 44 }}>
          Write
        </ToggleButton>
        <ToggleButton value="preview" sx={{ px: 2.5, minHeight: 44 }}>
          Preview
        </ToggleButton>
      </ToggleButtonGroup>

      <Box
        sx={{
          display: "grid",
          gap: 3,
          gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" },
          alignItems: "start",
        }}
      >
        <Box sx={{ display: { xs: pane === "write" ? "grid" : "none", lg: "grid" }, gap: 2, minWidth: 0 }}>
          <TextField
            label="Title"
            value={title}
            onChange={(event) => changeTitle(event.target.value)}
            error={dirty && Boolean(problems.title)}
            helperText={(dirty && problems.title) || counter(title.trim().length, POST_LIMITS.title)}
            fullWidth
            required
          />
          <TextField
            label="Web address"
            value={slug}
            onChange={(event) => {
              setSlug(event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              setSlugEdited(true);
              setDirty(true);
            }}
            disabled={slugLocked}
            error={Boolean(slug) && Boolean(problems.slug)}
            helperText={
              slugLocked
                ? "The address can't change after a post has been published."
                : (slug && problems.slug) || `The post will be at /blog/${slug || "…"}`
            }
            fullWidth
            required
            inputProps={{ spellCheck: false, autoCapitalize: "none" }}
          />
          <TextField
            label="Description"
            value={description}
            onChange={(event) => edit(setDescription)(event.target.value)}
            error={Boolean(problems.description)}
            helperText={problems.description || `${counter(description.trim().length, POST_LIMITS.description)}. Shown in search results and post lists.`}
            multiline
            minRows={2}
            fullWidth
          />
          <FormControl fullWidth>
            <InputLabel id="post-category-label">Category</InputLabel>
            <Select
              labelId="post-category-label"
              label="Category"
              value={category}
              onChange={(event) => edit(setCategory)(event.target.value)}
            >
              {CATEGORIES.map((entry) => (
                <MenuItem key={entry.id} value={entry.id}>
                  {entry.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Autocomplete
            multiple
            freeSolo
            options={[]}
            value={tags}
            onChange={(_, value) =>
              edit(setTags)(
                [...new Set(value.map((tag) => String(tag).trim().slice(0, 40)).filter(Boolean))].slice(0, 12),
              )
            }
            renderTags={(value, getTagProps) =>
              value.map((tag, index) => {
                const { key, ...tagProps } = getTagProps({ index });
                return <Chip key={key} label={tag} size="small" {...tagProps} />;
              })
            }
            renderInput={(params) => (
              <TextField {...params} label="Tags" helperText="Type a tag and press Enter. Up to 12." />
            )}
          />
          <TextField
            label="Article (Markdown)"
            value={body}
            onChange={(event) => edit(setBody)(event.target.value)}
            error={Boolean(problems.body)}
            helperText={
              problems.body ||
              `${counter(body.length, POST_LIMITS.body)}. Use ## for headings, - for lists, **bold**, *italic*, [link text](https://…) and > for quotes.`
            }
            multiline
            minRows={14}
            maxRows={32}
            fullWidth
            inputProps={{ style: { fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace', fontSize: "0.9375rem", lineHeight: 1.6 } }}
          />
        </Box>
        <Box
          aria-label="Preview"
          role="region"
          sx={{ display: { xs: pane === "preview" ? "block" : "none", lg: "block" }, minWidth: 0, position: { lg: "sticky" }, top: { lg: 16 } }}
        >
          <Typography sx={{ display: { xs: "none", lg: "block" }, fontSize: "0.8125rem", fontWeight: 700, color: ink[500], mb: 1 }}>
            Preview
          </Typography>
          {preview}
        </Box>
      </Box>

      {failure && <Alert severity="error">{failure}</Alert>}
      {!canPublish && canSave && (
        <Typography role="status" sx={{ fontSize: "0.875rem", color: ink[500] }}>
          To publish, add {missingForPublish.join(", ").replace(/, ([^,]*)$/, " and $1")}.
        </Typography>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
        <Button variant="outlined" onClick={save} disabled={!canSave || working}>
          {busy === "save" ? "Saving…" : "Save draft"}
        </Button>
        <Button variant="contained" onClick={publish} disabled={!canPublish || working}>
          {busy === "publish" ? "Publishing…" : published ? "Update published post" : "Publish"}
        </Button>
        <Box sx={{ flex: 1 }} />
        {published && (
          <Button onClick={unpublish} disabled={working}>
            {busy === "unpublish" ? "Unpublishing…" : "Unpublish"}
          </Button>
        )}
        {!isNew && (
          <Button color="error" onClick={() => setConfirm("delete")} disabled={working}>
            Delete
          </Button>
        )}
      </Box>

      <Dialog
        open={Boolean(confirm)}
        onClose={working ? undefined : () => setConfirm("")}
        aria-labelledby="post-confirm-title"
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle id="post-confirm-title">
          {confirm === "delete" ? "Delete this post?" : "Leave without saving?"}
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ color: ink[700] }}>
            {confirm === "delete"
              ? published
                ? "The post is removed from the blog and its draft is deleted. This cannot be undone."
                : "The draft is deleted. This cannot be undone."
              : "Your changes to this post have not been saved."}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setConfirm("")} disabled={working}>
            {confirm === "delete" ? "Cancel" : "Keep editing"}
          </Button>
          <Button variant="contained" color="error" onClick={confirm === "delete" ? remove : onClose} disabled={working}>
            {confirm === "delete" ? (busy === "delete" ? "Deleting…" : "Delete") : "Discard changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};

export default PostEditor;
