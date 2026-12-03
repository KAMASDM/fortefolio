import { useEffect, useState } from "react";
import { Link as RouterLink, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Container,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Snackbar,
  Tooltip,
  Typography,
} from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import SpaceDashboardRounded from "@mui/icons-material/SpaceDashboardRounded";
import GroupRounded from "@mui/icons-material/GroupRounded";
import TimelineRounded from "@mui/icons-material/TimelineRounded";
import EditNoteRounded from "@mui/icons-material/EditNoteRounded";
import PublicRounded from "@mui/icons-material/PublicRounded";
import SettingsRounded from "@mui/icons-material/SettingsRounded";
import MoreHorizRounded from "@mui/icons-material/MoreHorizRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import { useAuth } from "../context/AuthContext";
import { useAdmin } from "../hooks/useAdmin";
import { getOverview } from "../services/adminService";
import { NightPanel, CurvedSheet } from "../components/Neu/NightPanel";
import NotchBar from "../components/Neu/NotchBar";
import Dock from "../components/Neu/Dock";
import { nightRaised } from "../design/neumorphic";
import { gradients, ink, neu } from "../design/tokens";
import { NightStat, PillNav } from "../components/Admin/ui";
import { Sparkline } from "../components/Admin/charts";
import { SECTIONS, formatNumber, sectionFromPath, useAsync } from "../components/Admin/adminUtils";
import OverviewSection from "../components/Admin/OverviewSection";
import UsersSection from "../components/Admin/UsersSection";
import ActivitySection from "../components/Admin/ActivitySection";
import ContentSection from "../components/Admin/ContentSection";
import PublishedSection from "../components/Admin/PublishedSection";
import SettingsSection from "../components/Admin/SettingsSection";
import UserDrawer from "../components/Admin/UserDrawer";

const ICONS = {
  overview: <SpaceDashboardRounded />,
  users: <GroupRounded />,
  activity: <TimelineRounded />,
  content: <EditNoteRounded />,
  published: <PublicRounded />,
  settings: <SettingsRounded />,
};

const nightButton = {
  color: neu.night.soft,
  width: 40,
  height: 40,
  ...nightRaised,
  "&:hover": { color: "#fff", background: neu.night.face },
  "&:active": { boxShadow: neu.night.shadow.pressed },
  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 },
};

/** A plain full-page message: checking access, refused, or unable to check. */
const GateMessage = ({ icon, title, children, actions, busy }) => (
  <Box
    component="main"
    sx={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      p: 3,
      bgcolor: neu.base,
    }}
  >
    <Box
      sx={{
        width: "100%",
        maxWidth: 460,
        p: { xs: 3, sm: 4 },
        textAlign: "center",
        borderRadius: "28px",
        background: neu.face,
        boxShadow: neu.shadow.raised,
      }}
    >
      {busy ? (
        <CircularProgress aria-hidden sx={{ mb: 2 }} />
      ) : (
        <Box
          aria-hidden
          sx={{
            width: 64,
            height: 64,
            mx: "auto",
            mb: 2,
            display: "grid",
            placeItems: "center",
            borderRadius: "22px",
            background: neu.sunken,
            boxShadow: neu.shadow.pressed,
            color: "primary.main",
          }}
        >
          {icon}
        </Box>
      )}
      <Typography component="h1" role={busy ? "status" : undefined} sx={{ fontWeight: 800, fontSize: "1.375rem", color: ink[900] }}>
        {title}
      </Typography>
      {children && <Typography sx={{ color: ink[700], mt: 1 }}>{children}</Typography>}
      {actions && (
        <Box sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 1.5, mt: 3 }}>
          {actions}
        </Box>
      )}
    </Box>
  </Box>
);

function AdminShell({ section }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const overview = useAsync((force) => getOverview({ force: force === true }), []);
  const [openUser, setOpenUser] = useState(null);
  const [usersChanged, setUsersChanged] = useState(0);
  const [notice, setNotice] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    document.title = `${section.label} · Admin · MakeMyForte`;
  }, [section.label]);

  const totals = overview.data?.totals;
  const statsLoading = !overview.data && overview.loading;
  const number = (value) => (totals ? formatNumber(value) : "–");
  const dockItem = (key) => {
    const item = SECTIONS.find((entry) => entry.key === key);
    return {
      key,
      label: item.label,
      icon: ICONS[key],
      selected: section.key === key,
      onClick: () => navigate(item.path),
    };
  };
  const afterUserChange = (message) => {
    setNotice(message);
    setUsersChanged((value) => value + 1);
    overview.reload(true);
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: neu.base,
        overflowX: "clip",
        // Compact fields still get a full-size touch target on phones.
        "@media (pointer: coarse)": { "& .MuiInputBase-sizeSmall": { minHeight: 44 } },
      }}
    >
      <NightPanel component="header" sx={{ pt: 0 }}>
        <NotchBar
          left={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
              <Tooltip title="Back to the app">
                <IconButton component={RouterLink} to="/dashboard" aria-label="Back to the app" sx={nightButton}>
                  <ArrowBackRounded fontSize="small" />
                </IconButton>
              </Tooltip>
              <Typography noWrap sx={{ fontWeight: 700, color: "#fff", fontSize: { xs: "0.9375rem", sm: "1.125rem" } }}>
                Admin
                <Box component="span" sx={{ display: { xs: "none", sm: "inline" }, color: neu.night.soft, fontWeight: 500 }}>
                  {" "}
                  · {section.label}
                </Box>
              </Typography>
            </Box>
          }
          right={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
              <Typography
                variant="body2"
                noWrap
                sx={{ display: { xs: "none", md: "block" }, color: neu.night.soft, fontWeight: 500, maxWidth: 240 }}
              >
                {currentUser?.email}
              </Typography>
              <Tooltip title="Refresh the numbers">
                <span>
                  <IconButton
                    aria-label="Refresh the numbers"
                    onClick={() => overview.reload(true)}
                    disabled={overview.loading}
                    sx={{ ...nightButton, "&.Mui-disabled": { color: neu.night.muted } }}
                  >
                    <RefreshRounded fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
          }
        >
          <Avatar
            src={currentUser?.photoURL || undefined}
            alt=""
            sx={{
              width: 54,
              height: 54,
              fontWeight: 700,
              color: "#fff",
              background: gradients.glow,
              border: `3px solid ${neu.night.base}`,
              boxShadow: neu.night.shadow.raisedSm,
            }}
          >
            {(currentUser?.displayName || currentUser?.email || "?").trim().charAt(0).toUpperCase()}
          </Avatar>
        </NotchBar>

        <Container maxWidth="lg">
          <Box sx={{ pt: { xs: 6.5, md: 7 }, pb: { xs: 1, md: 2 } }}>
            <Typography
              variant="h4"
              component="h1"
              sx={{ fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}
            >
              {section.label}
            </Typography>
            <Typography sx={{ color: neu.night.soft, mt: 0.5 }}>{section.blurb}</Typography>

            {/* Headline numbers. Phones show them on the overview only, so
                the other sections start near the top of the screen. */}
            <Box
              component="section"
              aria-label="Headline numbers"
              sx={{
                display: { xs: section.key === "overview" ? "grid" : "none", md: "grid" },
                gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(4, minmax(0, 1fr))" },
                gap: { xs: 1.5, sm: 2.5 },
                mt: { xs: 2.5, md: 3.5 },
              }}
            >
              <NightStat
                label="Registered users"
                value={
                  <Box component="span" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                    <span data-testid="stat-users">{number(totals?.users)}</span>
                    <Box component="span" sx={{ display: { xs: "none", sm: "block" } }}>
                      <Sparkline values={overview.data?.signupsPerDay.map((day) => day.count)} />
                    </Box>
                  </Box>
                }
                hint={totals ? `${formatNumber(totals.newUsers7)} new this week` : ""}
                loading={statsLoading}
              />
              <NightStat
                label="Active this week"
                value={number(totals?.active7)}
                hint={totals ? `${formatNumber(totals.active1)} today` : ""}
                loading={statsLoading}
              />
              <NightStat
                label="Resumes"
                value={number(totals?.resumes)}
                hint={totals ? `${formatNumber(totals.usersWithResumes)} people have one` : ""}
                loading={statsLoading}
              />
              <NightStat
                label="Public links"
                value={number(totals?.publishedResumes)}
                hint={totals ? "Resumes shared publicly" : ""}
                loading={statsLoading}
              />
            </Box>
          </Box>
        </Container>
      </NightPanel>

      <CurvedSheet component="main">
        <Container
          maxWidth="lg"
          sx={{
            pt: { xs: 3, sm: 4 },
            pb: {
              xs: "calc(112px + env(safe-area-inset-bottom))",
              md: "calc(64px + env(safe-area-inset-bottom))",
            },
            minHeight: "50vh",
          }}
        >
          <Box sx={{ display: { xs: "none", md: "block" }, mb: 3.5 }}>
            <PillNav
              label="Admin sections"
              current={section.key}
              items={SECTIONS.map((item) => ({ ...item, icon: ICONS[item.key] }))}
            />
          </Box>

          {section.key === "overview" && <OverviewSection overview={overview} />}
          {section.key === "users" && <UsersSection onOpenUser={setOpenUser} refreshKey={usersChanged} />}
          {section.key === "activity" && <ActivitySection onOpenUser={setOpenUser} />}
          {section.key === "content" && <ContentSection onNotice={setNotice} />}
          {section.key === "published" && (
            <PublishedSection
              onOpenUser={setOpenUser}
              onNotice={(message) => {
                setNotice(message);
                overview.reload(true);
              }}
            />
          )}
          {section.key === "settings" && <SettingsSection onNotice={setNotice} />}
        </Container>
      </CurvedSheet>

      {/* Phones and small tablets: sections live in the dock. */}
      <Dock
        label="Admin sections"
        sx={{ display: { xs: "flex", md: "none" } }}
        left={[dockItem("overview"), dockItem("users")]}
        right={[
          dockItem("activity"),
          {
            key: "more",
            label: "More",
            icon: <MoreHorizRounded />,
            selected: ["published", "settings"].includes(section.key),
            ariaLabel: "More sections",
            onClick: () => setMoreOpen(true),
          },
        ]}
        center={{
          label: "Content",
          icon: <EditNoteRounded sx={{ fontSize: 30 }} />,
          selected: section.key === "content",
          onClick: () => navigate("/admin/content"),
        }}
      />
      <Drawer
        anchor="bottom"
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        PaperProps={{
          "aria-label": "More sections",
          sx: {
            borderRadius: "28px 28px 0 0",
            backgroundColor: neu.overlay,
            px: 1.5,
            pt: 1.5,
            pb: "calc(12px + env(safe-area-inset-bottom))",
          },
        }}
      >
        <List component="nav" aria-label="More sections">
          {["published", "settings"].map((key) => {
            const item = SECTIONS.find((entry) => entry.key === key);
            return (
              <ListItemButton
                key={key}
                component={RouterLink}
                to={item.path}
                selected={section.key === key}
                aria-current={section.key === key ? "page" : undefined}
                onClick={() => setMoreOpen(false)}
                sx={{ minHeight: 52 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{ICONS[key]}</ListItemIcon>
                <ListItemText primary={item.label} secondary={item.blurb} />
              </ListItemButton>
            );
          })}
          <ListItemButton component={RouterLink} to="/dashboard" sx={{ minHeight: 52 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <ArrowBackRounded />
            </ListItemIcon>
            <ListItemText primary="Back to the app" />
          </ListItemButton>
        </List>
      </Drawer>

      <UserDrawer uid={openUser} onClose={() => setOpenUser(null)} onChanged={afterUserChange} />

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={5000}
        onClose={(_, reason) => reason !== "clickaway" && setNotice("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 24 } }}
      >
        <Alert severity="success" variant="filled" onClose={() => setNotice("")} sx={{ width: "100%" }}>
          {notice}
        </Alert>
      </Snackbar>
    </Box>
  );
}

const backLink = (
  <Button component={RouterLink} to="/dashboard" variant="contained">
    Back to my resumes
  </Button>
);

export default function AdminPage() {
  const { status, error, retry } = useAdmin({ bootstrap: true });
  const location = useLocation();
  const section = sectionFromPath(location.pathname);

  if (status === "loading")
    return <GateMessage busy title="Checking your access…" />;
  if (status === "error")
    return (
      <GateMessage
        icon={<LockOutlined />}
        title="Couldn't check admin access"
        actions={
          <>
            <Button variant="outlined" onClick={retry}>
              Try again
            </Button>
            {backLink}
          </>
        }
      >
        {error}
      </GateMessage>
    );
  if (status !== "admin")
    return (
      <GateMessage icon={<LockOutlined />} title="You don't have access" actions={backLink}>
        This area is for MakeMyForte administrators. If you think you should have access, ask the
        site owner.
      </GateMessage>
    );
  if (!section) return <Navigate to="/admin" replace />;
  return <AdminShell section={section} />;
}
