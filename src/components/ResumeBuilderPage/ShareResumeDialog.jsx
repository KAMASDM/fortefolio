import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";
import { ContentCopy, IosShare, OpenInNew } from "@mui/icons-material";
import {
  isSlugAvailable,
  publishResume,
  unpublishResume,
} from "../../services/resumeService";
import {
  isShareSlug,
  joinSlug,
  sharePath,
  SLUG_BASE_MAX,
  slugify,
  splitSlug,
  suggestSlugBase,
  validateSlugBase,
} from "../../services/shareSlug";

const DEFAULT_SHARING = {
  email: true,
  phone: false,
  location: true,
  references: false,
  // Public resumes hold personal data, so search listing is opt-in.
  indexable: false,
};

const shareUrl = (slug) => `${window.location.origin}${sharePath(slug)}`;

export default function ShareResumeDialog({
  open,
  onClose,
  userId,
  resumeId,
  metadata,
  personalInfo,
  onSave,
}) {
  const [sharing, setSharing] = useState(DEFAULT_SHARING);
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  // The link is "<name>-<suffix>": the owner edits the name; the random
  // suffix is assigned on first publish and then never changes.
  const [slug, setSlug] = useState("");
  const [linkName, setLinkName] = useState("");
  const [availability, setAvailability] = useState("");
  const wasOpen = useRef(false);

  // Initialise from the saved record each time the dialog opens, but not
  // while it is open: autosaves must not reset what the owner is typing.
  useEffect(() => {
    if (open && !wasOpen.current) {
      const { slug: savedSlug, ...savedChoices } = metadata?.sharing || {};
      const existing = isShareSlug(savedSlug) ? savedSlug : "";
      setSharing({ ...DEFAULT_SHARING, ...savedChoices });
      setSlug(existing);
      setLinkName(existing ? splitSlug(existing).base : suggestSlugBase(personalInfo));
      setPublished(Boolean(metadata?.shared));
      setAvailability("");
      setMessage(null);
    }
    wasOpen.current = open;
  }, [open, metadata?.shared, metadata?.sharing, personalInfo]);

  const suffix = slug ? splitSlug(slug).suffix : "";
  const nameError = validateSlugBase(linkName);
  const nameChanged = Boolean(slug) && linkName !== splitSlug(slug).base;
  const liveUrl = published && slug ? shareUrl(slug) : "";

  // Check a changed name against existing links once typing pauses. A
  // first-time link gets a fresh random suffix, so it cannot clash.
  useEffect(() => {
    if (!open || !suffix || !nameChanged || nameError) {
      setAvailability("");
      return undefined;
    }
    let active = true;
    setAvailability("checking");
    const timer = setTimeout(async () => {
      try {
        const free = await isSlugAvailable(joinSlug(linkName, suffix), userId, resumeId);
        if (active) setAvailability(free ? "available" : "taken");
      } catch {
        if (active) setAvailability("");
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [open, linkName, suffix, nameChanged, nameError, userId, resumeId]);

  const publish = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (!(await onSave()))
        throw new Error("Save your resume successfully before publishing.");
      const snapshot = await publishResume(userId, resumeId, sharing, {
        slugBase: linkName,
      });
      setSlug(snapshot.slug);
      setLinkName(splitSlug(snapshot.slug).base);
      setPublished(true);
      setMessage({
        severity: "success",
        text: "Your public copy is ready. Copy the link below to share it.",
      });
    } catch (e) {
      setMessage({
        severity: "error",
        text: e.message || "Could not publish. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };
  const disable = async () => {
    setBusy(true);
    try {
      await unpublishResume(userId, resumeId);
      setPublished(false);
      setMessage({
        severity: "success",
        text: "Public link disabled. Your private resume is saved.",
      });
    } catch {
      setMessage({
        severity: "error",
        text: "Could not disable the link. Please try again.",
      });
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      setMessage({ severity: "success", text: "Link copied" });
    } catch {
      setMessage({ severity: "info", text: "Select and copy the link above." });
    }
  };
  const nativeShare = async () => {
    try {
      await navigator.share({
        title: [personalInfo?.fullName, "Resume"].filter(Boolean).join(" | "),
        url: liveUrl,
      });
    } catch (e) {
      if (e?.name !== "AbortError") copy();
    }
  };
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const nameHelp = nameError
    ? nameError
    : availability === "taken"
      ? "That name is already taken. Try a different one."
      : availability === "checking"
        ? "Checking availability…"
        : availability === "available"
          ? "Available. Update the public copy to switch to this link; the old link will stop working."
          : `Your link will be ${window.location.host}${sharePath(joinSlug(linkName || "your-name", suffix || "······"))}`;

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="share-title"
    >
      <DialogTitle id="share-title">Share your resume</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Publish a copy that anyone with the link can view. Future edits stay
          private until you update the public copy.
        </Typography>
        <Typography fontWeight={600}>Include in your public copy</Typography>
        <Stack>
          {[
            ["email", "Email address"],
            ["phone", "Phone number"],
            ["location", "Location"],
            ["references", "References and their contact details"],
          ].map(([key, label]) => (
            <FormControlLabel
              key={key}
              control={
                <Checkbox
                  checked={Boolean(sharing[key])}
                  disabled={busy}
                  onChange={(e) =>
                    setSharing((value) => ({
                      ...value,
                      [key]: e.target.checked,
                    }))
                  }
                />
              }
              label={label}
            />
          ))}
        </Stack>
        <Typography variant="caption" color="text.secondary">
          These controls hide dedicated fields. Check your summary and
          descriptions for any contact details you also wrote there.
        </Typography>

        <TextField
          fullWidth
          label="Link name"
          value={linkName}
          disabled={busy}
          onChange={(e) =>
            // Typing is normalised as you go; a trailing hyphen is allowed
            // mid-word and reported by validation if left there.
            setLinkName(
              e.target.value
                .toLowerCase()
                .replace(/[\s_]+/g, "-")
                .replace(/[^a-z0-9-]/g, "")
                .slice(0, SLUG_BASE_MAX),
            )
          }
          onBlur={() => setLinkName((value) => slugify(value) || value)}
          error={Boolean(nameError) || availability === "taken"}
          helperText={nameHelp}
          FormHelperTextProps={{ role: "status", sx: { overflowWrap: "anywhere" } }}
          inputProps={{
            maxLength: SLUG_BASE_MAX,
            autoCapitalize: "none",
            autoCorrect: "off",
            spellCheck: false,
          }}
          sx={{ mt: 2.5 }}
        />

        <FormControlLabel
          sx={{ mt: 1.5, alignItems: "flex-start", ml: 0 }}
          control={
            <Switch
              checked={Boolean(sharing.indexable)}
              disabled={busy}
              onChange={(e) =>
                setSharing((value) => ({ ...value, indexable: e.target.checked }))
              }
              sx={{ mr: 1 }}
            />
          }
          label={
            <Box sx={{ pt: 0.75 }}>
              <Typography fontWeight={600}>
                Let search engines list this page
              </Typography>
              <Typography variant="caption" color="text.secondary" component="span" sx={{ display: "block" }}>
                Off by default: only people with the link can find it. Turn on
                to allow Google and others to show it in results for your name.
              </Typography>
            </Box>
          }
        />

        {message && (
          <Alert severity={message.severity} sx={{ mt: 2 }}>
            {message.text}
          </Alert>
        )}
        {liveUrl && (
          <Box sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Public resume link"
              value={liveUrl}
              InputProps={{ readOnly: true }}
              onFocus={(e) => e.target.select()}
            />
            <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }}>
              <Button startIcon={<ContentCopy />} onClick={copy}>
                Copy link
              </Button>
              {canNativeShare && (
                <Button startIcon={<IosShare />} onClick={nativeShare}>
                  Share
                </Button>
              )}
              <Button
                component="a"
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                endIcon={<OpenInNew />}
              >
                Open public copy
              </Button>
            </Stack>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2, flexWrap: "wrap", gap: 1 }}>
        {published && (
          <Button color="error" onClick={disable} disabled={busy}>
            Disable link
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose} disabled={busy}>
          Close
        </Button>
        <Button
          variant="contained"
          onClick={publish}
          disabled={busy || Boolean(nameError) || availability === "taken"}
          startIcon={
            busy ? <CircularProgress size={16} color="inherit" /> : undefined
          }
        >
          {published ? "Update public copy" : "Publish resume"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
