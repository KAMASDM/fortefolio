import { useEffect, useState, useSyncExternalStore } from "react";
import { Alert, Box, Button, IconButton, Snackbar, Typography } from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";
import CloseRounded from "@mui/icons-material/CloseRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import AddBoxOutlined from "@mui/icons-material/AddBoxOutlined";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import SystemUpdateAltRounded from "@mui/icons-material/SystemUpdateAltRounded";
import Logo from "../Brand/Logo";
import { usePwa } from "../../hooks/usePwa";
import { gradients, neu } from "../../design/tokens";
import bundledNotes from "../../release-notes.json";
import { track } from "../../services/usage";

const INSTALL_DISMISSED_KEY = "pwa.installDismissedAt";
const VERSION_KEY = "app.version";
const INSTALL_QUIET_DAYS = 14;
const INSTALL_DELAY_MS = 4000;

const read = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Private browsing: the choice lasts for this visit only.
  }
};

const validNotes = (value) =>
  value &&
  typeof value.version === "string" &&
  Array.isArray(value.notes) &&
  value.notes.every((note) => note && typeof note.title === "string")
    ? value
    : null;

// While developing, `?pwa=install|install-ios|update|whatsnew` shows a card
// without needing a service worker. It does nothing in a production build.
const preview = import.meta.env.DEV
  ? new URLSearchParams(window.location.search).get("pwa")
  : null;

// The editor and published resumes are for working and reading; the install
// invitation waits for the landing page and dashboard.
const quietRoute = (pathname) =>
  pathname.startsWith("/resume/") || pathname.startsWith("/preview-only/");

function Card({ label, icon, title, children, actions, onClose, closeLabel }) {
  return (
    <Box
      component={motion.section}
      aria-label={label}
      initial={{ opacity: 0, y: 32 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 32 }}
      transition={{ duration: 0.3, ease: [0.2, 0.7, 0.3, 1] }}
      sx={{
        position: "fixed",
        zIndex: 1400,
        left: { xs: 12, sm: "auto" },
        right: { xs: 12, sm: 24 },
        // Clear the bottom dock on phones.
        bottom: {
          xs: "calc(100px + env(safe-area-inset-bottom))",
          md: 24,
        },
        width: { sm: 400 },
        maxHeight: "min(70vh, 600px)",
        display: "flex",
        flexDirection: "column",
        p: 2.5,
        borderRadius: "28px",
        color: "#fff",
        background: neu.night.gradient,
        border: `1px solid ${neu.night.hairline}`,
        boxShadow: `${neu.night.shadow.float}, inset 0 1px 0 rgba(191, 173, 255, 0.35)`,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
        <Box
          aria-hidden
          sx={{
            width: 48,
            height: 48,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: "17px",
            background: neu.night.sunken,
            boxShadow: neu.night.shadow.raisedSm,
            color: "#D9A8FF",
          }}
        >
          {icon}
        </Box>
        <Typography
          component="h2"
          sx={{ flex: 1, minWidth: 0, pt: 0.5, fontWeight: 800, fontSize: "1.125rem", lineHeight: 1.25 }}
        >
          {title}
        </Typography>
        <IconButton
          aria-label={closeLabel}
          onClick={onClose}
          size="small"
          sx={{ color: neu.night.soft, mr: -0.5, mt: -0.5 }}
        >
          <CloseRounded fontSize="small" />
        </IconButton>
      </Box>
      {/* Long release notes scroll; the buttons below always stay in view. */}
      <Box sx={{ minHeight: 0, overflowY: "auto", mx: -0.5, px: 0.5 }}>{children}</Box>
      <Box sx={{ display: "flex", gap: 1, pt: 2, flexShrink: 0 }}>{actions}</Box>
    </Box>
  );
}

const body = { mt: 1.5, color: neu.night.soft, fontSize: "0.9375rem", lineHeight: 1.5 };
const primary = {
  minHeight: 44,
  px: 2.5,
  borderRadius: 999,
  fontWeight: 700,
  color: "#fff",
  background: gradients.glow,
  boxShadow: neu.night.shadow.brand,
  "&:hover": { background: gradients.glow, filter: "brightness(1.08)" },
};
const secondary = {
  minHeight: 44,
  px: 2,
  borderRadius: 999,
  fontWeight: 600,
  color: neu.night.soft,
  "&:hover": { color: "#fff", background: "rgba(255, 255, 255, 0.08)" },
};

const NotesList = ({ notes }) => (
  <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, mt: 2, display: "grid", gap: 1.25 }}>
    {notes.map((note) => (
      <Box component="li" key={note.title} sx={{ display: "flex", gap: 1.25 }}>
        <AutoAwesomeRounded sx={{ fontSize: 16, mt: "3px", color: "#BFADFF", flexShrink: 0 }} />
        <Box>
          <Typography sx={{ fontWeight: 700, fontSize: "0.9375rem", lineHeight: 1.3 }}>
            {note.title}
          </Typography>
          {note.detail && (
            <Typography sx={{ color: neu.night.soft, fontSize: "0.8125rem", lineHeight: 1.45 }}>
              {note.detail}
            </Typography>
          )}
        </Box>
      </Box>
    ))}
  </Box>
);

// App-wide prompts for the installed experience: an invitation to install,
// a card describing each update, and a note once the app works offline.
// Updates are never applied silently: reloading mid-edit would be hostile,
// so the user chooses when (the editor still guards unsaved changes).
export default function PwaNotices({ router }) {
  const {
    canPromptInstall,
    needsManualInstall,
    isInstalled,
    updateReady,
    offlineReady,
    promptInstall,
    applyUpdate,
    dismissNotice,
  } = usePwa();
  const pathname = useSyncExternalStore(
    router.subscribe,
    () => router.state.location.pathname,
  );

  // --- Install invitation
  const [installDue, setInstallDue] = useState(false);
  const [installClosed, setInstallClosed] = useState(() => {
    const at = Number(read(INSTALL_DISMISSED_KEY));
    return Boolean(at) && Date.now() - at < INSTALL_QUIET_DAYS * 86400000;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => setInstallDue(true), INSTALL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const closeInstall = () => {
    write(INSTALL_DISMISSED_KEY, String(Date.now()));
    setInstallClosed(true);
  };
  const install = async () => {
    const outcome = await promptInstall();
    // Declining the browser's own prompt counts as "not now".
    if (outcome !== "accepted") write(INSTALL_DISMISSED_KEY, String(Date.now()));
    else track("app_installed");
    setInstallClosed(true);
  };
  const iosInstall =
    preview === "install-ios" || (needsManualInstall && !canPromptInstall);
  const showInstall =
    preview === "install" ||
    preview === "install-ios" ||
    ((canPromptInstall || needsManualInstall) &&
      !isInstalled &&
      installDue &&
      !quietRoute(pathname));

  // --- Update available: ask the server what the waiting version adds.
  const showUpdate = updateReady || preview === "update";
  const [latest, setLatest] = useState(null);
  const [updateClosed, setUpdateClosed] = useState(false);
  useEffect(() => {
    if (!updateReady) return undefined;
    setUpdateClosed(false);
    let cancelled = false;
    fetch("/release-notes.json", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => !cancelled && setLatest(validNotes(data)))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [updateReady]);
  // Only describe features when the notes really are for a newer version.
  const incoming =
    preview === "update"
      ? bundledNotes
      : latest && latest.version !== bundledNotes.version
        ? latest
        : null;
  const update = () => {
    // They have just read these notes; don't repeat them after the reload.
    if (incoming) write(VERSION_KEY, incoming.version);
    applyUpdate();
  };
  const later = () => {
    setUpdateClosed(true);
    dismissNotice();
  };

  // --- Just updated without seeing the notes (e.g. the app was closed).
  const [whatsNew, setWhatsNew] = useState(() => {
    if (preview === "whatsnew") return true;
    const seen = read(VERSION_KEY);
    if (!seen) write(VERSION_KEY, bundledNotes.version);
    return Boolean(seen) && seen !== bundledNotes.version;
  });
  const closeWhatsNew = () => {
    write(VERSION_KEY, bundledNotes.version);
    setWhatsNew(false);
  };

  // One card at a time, most important first.
  const card =
    showUpdate && !updateClosed
      ? "update"
      : whatsNew
        ? "whatsnew"
        : showInstall && !installClosed
          ? "install"
          : null;

  return (
    <>
      <AnimatePresence>
        {card === "update" && (
          <Card
            key="update"
            label="App update"
            icon={<SystemUpdateAltRounded />}
            title={
              incoming ? `Update available: version ${incoming.version}` : "Update available"
            }
            actions={
              <>
              <Button onClick={update} sx={primary}>
                Update now
              </Button>
              <Button onClick={later} sx={secondary}>
                Later
              </Button>
              </>
            }
            onClose={later}
            closeLabel="Update later"
          >
            <Typography sx={body}>
              {incoming?.title ||
                "A new version of MakeMyForte is ready, with improvements and fixes."}
            </Typography>
            {incoming && <NotesList notes={incoming.notes} />}
            <Typography sx={{ ...body, fontSize: "0.8125rem", color: neu.night.muted }}>
              Updating reloads the app. Your saved resumes are not affected.
            </Typography>
          </Card>
        )}
        {card === "whatsnew" && (
          <Card
            key="whatsnew"
            label="What's new"
            icon={<AutoAwesomeRounded />}
            title={`You're on version ${bundledNotes.version}`}
            actions={
              <>
              <Button onClick={closeWhatsNew} sx={primary}>
                Got it
              </Button>
              </>
            }
            onClose={closeWhatsNew}
            closeLabel="Close what's new"
          >
            <Typography sx={body}>{bundledNotes.title}</Typography>
            <NotesList notes={bundledNotes.notes} />
          </Card>
        )}
        {card === "install" && (
          <Card
            key="install"
            label="Install the app"
            icon={<Logo size={30} title="" aria-hidden />}
            title="Install MakeMyForte"
            actions={
              iosInstall ? (
                <Button onClick={closeInstall} sx={primary}>
                  Got it
                </Button>
              ) : (
                <>
                  <Button onClick={install} sx={primary}>
                    Install
                  </Button>
                  <Button onClick={closeInstall} sx={secondary}>
                    Not now
                  </Button>
                </>
              )
            }
            onClose={closeInstall}
            closeLabel="Close install prompt"
          >
            <Typography sx={body}>
              Open it from your home screen, full screen, and keep working when
              you&rsquo;re offline. It takes a few seconds and no app store.
            </Typography>
            {iosInstall && (
              <Box
                component="ol"
                sx={{ listStyle: "none", p: 0, m: 0, mt: 2, display: "grid", gap: 1.25 }}
              >
                {[
                  [<IosShareRounded key="i" fontSize="small" />, <>Tap <strong>Share</strong> in Safari&rsquo;s toolbar</>],
                  [<AddBoxOutlined key="i" fontSize="small" />, <>Choose <strong>Add to Home Screen</strong></>],
                ].map(([icon, text], index) => (
                  <Box
                    component="li"
                    key={index}
                    sx={{ display: "flex", alignItems: "center", gap: 1.25, fontSize: "0.9375rem" }}
                  >
                    <Box sx={{ color: "#BFADFF", display: "grid" }}>{icon}</Box>
                    <span>{text}</span>
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        )}
      </AnimatePresence>
      <Snackbar
        open={offlineReady && !card}
        autoHideDuration={6000}
        onClose={dismissNotice}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: 100, md: 24 } }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={dismissNotice}
          sx={{ bgcolor: "#0B7A5E" }}
        >
          Ready to open offline.
        </Alert>
      </Snackbar>
    </>
  );
}
