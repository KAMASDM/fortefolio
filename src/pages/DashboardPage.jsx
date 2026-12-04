import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Container,
  Box,
  Typography,
  Button,
  IconButton,
  Divider,
  Tooltip,
  Grid,
  Avatar,
  Drawer,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
  Chip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Alert,
  Snackbar,
  InputAdornment,
  ToggleButton,
  ToggleButtonGroup,
  LinearProgress,
  Skeleton,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import {
  Add as AddIcon,
  Description as DescriptionIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FileCopy as DuplicateIcon,
  Sort as SortIcon,
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  ExitToApp as LogoutIcon,
  Close as CloseIcon,
  KeyboardArrowDown as KeyboardArrowDownIcon,
  KeyboardArrowUp as KeyboardArrowUpIcon,
  GridView as GridViewIcon,
  ViewList as ListViewIcon,
  PublicOff as PublicOffIcon,
  HomeRounded as HomeRoundedIcon,
  AdminPanelSettingsRounded as AdminIcon,
  WorkRounded as WorkIcon,
} from "@mui/icons-material";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import CreateResumeDialog from "../components/DashboardPage/CreateResumeDialog";
import ForteFolioLogo from "../components/DashboardPage/ForteFolioLogo";
import AnimatedBackground from "../components/DashboardPage/AnimatedBackground";
import { NightPanel, CurvedSheet } from "../components/Neu/NightPanel";
import { nightRaised, nightField } from "../design/neumorphic";
import Tile from "../components/Neu/Tile";
import FloatingElements from "../components/DashboardPage/FloatingElements";
import ResumeListItem from "../components/DashboardPage/ResumeListItem";
import ResumeTile from "../components/DashboardPage/ResumeTile";
import Dock from "../components/Neu/Dock";
import NotchBar from "../components/Neu/NotchBar";
import EmptyState from "../components/DashboardPage/EmptyState";
import { useDashboardResumes } from "../hooks/useDashboardResumes";
import {
  createResume,
  deleteResume,
  duplicateResume,
  unpublishResume,
} from "../services/resumeService";


import { gradients, lavenderPalette, neu } from "../design/tokens";
import { useAdmin } from "../hooks/useAdmin";
import BusinessCenterRounded from "@mui/icons-material/BusinessCenterRounded";
import { track } from "../services/usage";
import SiteAnnouncement from "../components/SiteAnnouncement";
function DashboardPage() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const { isAdmin } = useAdmin();

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("lastModified");
  const [sortDirection, setSortDirection] = useState("desc");
  const [anchorEl, setAnchorEl] = useState(null);
  const [contextMenu, setContextMenu] = useState({
    mouseX: null,
    mouseY: null,
    resumeId: null,
  });
  const [confirmation, setConfirmation] = useState({
    open: false,
    resumeId: null,
    title: "",
  });
  const [createDialog, setCreateDialog] = useState(false);
  const [newResumeName, setNewResumeName] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [selectedColorScheme, setSelectedColorScheme] = useState("purple");
  const [notification, setNotification] = useState({
    open: false,
    message: "",
    type: "success",
  });
  const [isCreating, setIsCreating] = useState(false);
  // Phones open on the icon-tile grid; wider screens on the detailed list.
  const [viewMode, setViewMode] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia?.("(max-width: 599.95px)").matches
      ? "grid"
      : "list",
  );
  const {
    resumes,
    filteredResumes,
    stats,
    isLoading,
    error,
    refresh,
  } = useDashboardResumes(currentUser, {
    searchTerm,
    sortBy,
    sortDirection,
  });

  const handleCreateDialogOpen = () => {
    const defaultName = `Resume - ${format(new Date(), "MMMM d, yyyy")}`;
    setNewResumeName(defaultName);
    setSelectedColorScheme("purple");
    setCreateDialog(true);
  };

  const handleCreateDialogClose = () => {
    setCreateDialog(false);
  };

  const handleCreateNew = async () => {
    if (!currentUser || !newResumeName.trim()) return;

    setIsCreating(true);

    try {
      const newResumeId = await createResume(currentUser.uid, {
        title: newResumeName.trim(),
        template: selectedTemplate,
        colorScheme: selectedColorScheme,
        resumeData: { personalInfo: { fullName: currentUser.displayName || "", email: currentUser.email || "" }, education: [], experience: [], skills: [], projects: [], references: [] },
      });
      setNotification({
        open: true,
        message: "Resume created successfully!",
        type: "success",
      });
      track("resume_created");
      handleCreateDialogClose();
      navigate(`/resume/${newResumeId}`);
    } catch (err) {
      console.error("Error creating new resume:", err);
      setNotification({
        open: true,
        message: "Failed to create resume. Please try again.",
        type: "error",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleEdit = (resumeId) => navigate(`/resume/${resumeId}`);
  const handlePreview = (resumeId) =>
    navigate(`/resume/${resumeId}?view=preview`);

  const handleDelete = async (resumeId) => {
    if (!currentUser || !resumeId) return;
    try {
      await deleteResume(currentUser.uid, resumeId);
      track("resume_deleted");
      setNotification({
        open: true,
        message: "Resume deleted successfully",
        type: "success",
      });
    } catch (err) {
      console.error("Error deleting resume:", err);
      setNotification({
        open: true,
        message: "Failed to delete resume",
        type: "error",
      });
    } finally {
      setConfirmation({ open: false, resumeId: null, title: "" });
    }
  };

  const handleDuplicate = async (resumeId) => {
    if (!currentUser || !resumeId) return;
    try {
      await duplicateResume(currentUser.uid, resumeId);
      track("resume_duplicated");
      setNotification({
        open: true,
        message: "Resume duplicated successfully",
        type: "success",
      });
    } catch (err) {
      console.error("Error duplicating resume:", err);
      setNotification({
        open: true,
        message: "Failed to duplicate resume",
        type: "error",
      });
    }
  };

  const handleSortMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleSortMenuClose = () => setAnchorEl(null);

  const handleSort = (field) => {
    setSortBy((prevSortBy) => {
      if (prevSortBy === field) {
        setSortDirection((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
      } else {
        setSortDirection("desc");
      }
      return field;
    });
    handleSortMenuClose();
  };

  const handleContextMenu = (event, resumeId) => {
    event.preventDefault();
    setContextMenu({
      mouseX: event.clientX - 2,
      mouseY: event.clientY - 4,
      resumeId,
    });
  };

  const handleContextMenuClose = () =>
    setContextMenu({ mouseX: null, mouseY: null, resumeId: null });

  const handleConfirmationOpen = (resumeId, title) => {
    setConfirmation({ open: true, resumeId, title });
    handleContextMenuClose();
  };

  const handleConfirmationClose = () =>
    setConfirmation({ open: false, resumeId: null, title: "" });

  const handleRefresh = () => {
    refresh();
  };

  const handleUnpublish = async (resumeId) => {
    if (!currentUser || !resumeId) return;
    try {
      await unpublishResume(currentUser.uid, resumeId);
      track("resume_unpublished");
      setNotification({
        open: true,
        message: "Public link disabled",
        type: "success",
      });
    } catch (unpublishError) {
      console.error("Error unpublishing resume:", unpublishError);
      setNotification({
        open: true,
        message: "Failed to disable public link",
        type: "error",
      });
    } finally {
      handleContextMenuClose();
    }
  };

  const handleNotificationClose = (event, reason) => {
    if (reason === "clickaway") return;
    setNotification({ ...notification, open: false });
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (err) {
      console.error("Logout error:", err);
      setNotification({
        open: true,
        message: "Logout failed. Please try again.",
        type: "error",
      });
    }
  };

  const renderSkeletonCards = (count = 6) =>
    Array(count)
      .fill(0)
      .map((_, index) => (
        <Grid item xs={12} sm={6} md={4} key={`skeleton-${index}`}>
          <Skeleton
            variant="rounded"
            height={viewMode === "grid" ? 320 : 180}
            sx={{ borderRadius: 3, opacity: 1 - index * 0.1 }}
          />
        </Grid>
      ));

  const renderResumeList = () => {
    if (isLoading && viewMode === "grid") {
      return (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(3, minmax(0, 1fr))",
              sm: "repeat(auto-fill, minmax(124px, 1fr))",
            },
            columnGap: { xs: 2, sm: 3.5 },
            rowGap: { xs: 3, sm: 4 },
          }}
        >
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <Skeleton
              key={index}
              variant="rounded"
              sx={{ aspectRatio: "1", height: "auto", borderRadius: "28%" }}
            />
          ))}
        </Box>
      );
    }

    if (isLoading) {
      return (
        <Grid container spacing={3}>
          {renderSkeletonCards(viewMode === "grid" ? 6 : 3)}
        </Grid>
      );
    }

    if (error) {
      return (
        <Alert
          severity="error"
          sx={{
            m: 2,
            borderRadius: 3,
            border: "1px solid",
            borderColor: "error.light",
          }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleRefresh}
              sx={{ fontWeight: 600 }}
            >
              Retry
            </Button>
          }
        >
          {error}
        </Alert>
      );
    }

    if (filteredResumes.length === 0) {
      if (resumes.length > 0) {
        return (
          <Box
            component={motion.div}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            sx={{
              textAlign: "center",
              py: 6,
              px: 3,
              backgroundColor: "rgba(255, 255, 255, 0.7)",
              backdropFilter: "blur(10px)",
              borderRadius: 4,
              border: `1px solid ${lavenderPalette.soft}`,
            }}
          >
            <Box
              component={motion.div}
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              sx={{ mb: 3, display: "inline-block" }}
            >
              <SearchIcon
                sx={{
                  fontSize: 70,
                  color: lavenderPalette.medium,
                  opacity: 0.7,
                }}
              />
            </Box>
            <Typography
              variant="h5"
              gutterBottom
              sx={{ fontWeight: 700, color: lavenderPalette.darkText }}
            >
              No matching resumes found
            </Typography>
            <Typography
              variant="body1"
              sx={{
                mb: 3,
                color: lavenderPalette.text,
                maxWidth: 500,
                mx: "auto",
              }}
            >
              Try different search terms or clear your search to see all of your
              resumes.
            </Typography>
            <Box
              component={motion.div}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <Button
                variant="outlined"
                onClick={() => setSearchTerm("")}
                startIcon={<CloseIcon />}
                sx={{
                  borderRadius: 8,
                  px: 3,
                  py: 1,
                  textTransform: "none",
                  fontWeight: 600,
                  color: lavenderPalette.deep,
                  borderColor: lavenderPalette.medium,
                  "&:hover": {
                    borderColor: lavenderPalette.deep,
                    backgroundColor: alpha(lavenderPalette.medium, 0.1),
                  },
                }}
              >
                Clear search
              </Button>
            </Box>
          </Box>
        );
      } else {
        return <EmptyState onCreateNew={handleCreateDialogOpen} />;
      }
    }

    return (
      <AnimatePresence mode="wait">
        <motion.div
          key={viewMode}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {viewMode === "grid" ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(3, minmax(0, 1fr))",
                  sm: "repeat(auto-fill, minmax(124px, 1fr))",
                },
                columnGap: { xs: 2, sm: 3.5 },
                rowGap: { xs: 3, sm: 4 },
              }}
            >
              {filteredResumes.map((resume) => (
                <ResumeTile
                  key={resume.id}
                  resume={resume}
                  onEdit={handleEdit}
                  onContextMenu={handleContextMenu}
                />
              ))}
            </Box>
          ) : (
            <Box>
              {filteredResumes.map((resume) => (
                <ResumeListItem
                  key={resume.id}
                  resume={resume}
                  onEdit={handleEdit}
                  onPreview={handlePreview}
                  onContextMenu={handleContextMenu}
                />
              ))}
            </Box>
          )}
        </motion.div>
      </AnimatePresence>
    );
  };


  const firstName = (currentUser?.displayName || "").trim().split(/\s+/)[0];
  const completion = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0;

  return (
    <>
      <AnimatedBackground />
      <FloatingElements />
      <NightPanel component="header" sx={{ pt: 0 }}>
        <NotchBar
          left={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
              <ForteFolioLogo />
              <Typography
                variant="h6"
                component="p"
                noWrap
                sx={{
                  display: { xs: "none", sm: "block" },
                  fontWeight: 700,
                  color: "#fff",
                }}
              >
                MakeMyForte
              </Typography>
            </Box>
          }
          right={
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
              {currentUser && (
                <Typography
                  variant="body2"
                  noWrap
                  sx={{
                    display: { xs: "none", md: "block" },
                    color: neu.night.soft,
                    fontWeight: 500,
                    maxWidth: 240,
                  }}
                >
                  {currentUser.displayName || currentUser.email}
                </Typography>
              )}
              <Button
                component={Link}
                to="/jobs"
                size="small"
                aria-label="Find jobs"
                startIcon={<WorkIcon fontSize="small" />}
                sx={{
                  display: { xs: "none", sm: "inline-flex" },
                  minHeight: 40,
                  px: 1.75,
                  borderRadius: 999,
                  color: "#fff",
                  fontWeight: 700,
                  ...nightRaised,
                  "&:hover": { background: neu.night.face },
                  "&:active": { boxShadow: neu.night.shadow.pressed },
                  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 },
                }}
              >
                Jobs
              </Button>
              <Button
                component={Link}
                to="/employer"
                size="small"
                aria-label="Post a job"
                startIcon={<BusinessCenterRounded fontSize="small" />}
                sx={{
                  minHeight: 40,
                  minWidth: 40,
                  px: { xs: 0, sm: 1.75 },
                  "& .MuiButton-startIcon": { mx: { xs: 0, sm: undefined } },
                  borderRadius: 999,
                  color: "#fff",
                  fontWeight: 700,
                  ...nightRaised,
                  "&:hover": { background: neu.night.face },
                  "&:active": { boxShadow: neu.night.shadow.pressed },
                  "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 },
                }}
              >
                <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                  Hire
                </Box>
              </Button>
              {isAdmin && (
                <Button
                  component={Link}
                  to="/admin"
                  size="small"
                  aria-label="Admin panel"
                  startIcon={<AdminIcon fontSize="small" />}
                  sx={{
                    minHeight: 40,
                    minWidth: 40,
                    px: { xs: 0, sm: 1.75 },
                    "& .MuiButton-startIcon": { mx: { xs: 0, sm: undefined } },
                    borderRadius: 999,
                    color: "#fff",
                    fontWeight: 700,
                    ...nightRaised,
                    "&:hover": { background: neu.night.face },
                    "&:active": { boxShadow: neu.night.shadow.pressed },
                    "&.Mui-focusVisible": { outline: "2px solid #fff", outlineOffset: 2 },
                  }}
                >
                  <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                    Admin
                  </Box>
                </Button>
              )}
              <Tooltip title="Log out">
                <IconButton
                  aria-label="Log out"
                  onClick={handleLogout}
                  sx={{
                    color: neu.night.soft,
                    width: 40,
                    height: 40,
                    ...nightRaised,
                    "&:hover": { color: "#fff", background: neu.night.face },
                    "&:active": { boxShadow: neu.night.shadow.pressed },
                  }}
                >
                  <LogoutIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          }
        >
          {currentUser && (
            <Tooltip title={currentUser.email || ""}>
              <Avatar
                src={currentUser.photoURL || undefined}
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
                {(currentUser.displayName || currentUser.email || "?")
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </Avatar>
            </Tooltip>
          )}
        </NotchBar>
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
              alignItems: "center",
              gap: { xs: 2.5, md: 6 },
              pt: { xs: 6.5, md: 8 },
              pb: { xs: 1, md: 2 },
            }}
          >
            <Box>
              <Typography
                variant="h4"
                component="h1"
                sx={{ fontWeight: 800, color: "#fff", letterSpacing: "-0.02em" }}
              >
                {firstName ? `Hi, ${firstName}` : "Welcome back"}
              </Typography>
              <Typography sx={{ color: neu.night.soft, mt: 0.5, mb: 2.5 }}>
                {stats.total
                  ? "Pick up where you left off, or start something new."
                  : "Create your first resume to get started."}
              </Typography>
              <TextField
                id="search-resumes"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                variant="outlined"
                size="small"
                fullWidth
                inputProps={{ "aria-label": "Search resumes" }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      {searchTerm ? (
                        <IconButton
                          aria-label="clear search"
                          onClick={() => setSearchTerm("")}
                          edge="end"
                          size="small"
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      ) : (
                        <SearchIcon fontSize="small" />
                      )}
                    </InputAdornment>
                  ),
                }}
                sx={{
                  maxWidth: { md: 420 },
                  ...nightField,
                  "& .MuiOutlinedInput-input": { py: 1.4, pl: 2.5 },
                }}
              />
            </Box>

            <Box
              sx={{
                p: { xs: 2.5, sm: 3 },
                borderRadius: { xs: "28px", sm: "32px" },
                ...nightRaised,
                boxShadow: `${neu.night.shadow.raisedLg}, inset 0 1px 0 rgba(191, 173, 255, 0.35)`,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Tile tone="night" size={52} sx={{ background: neu.night.sunken }}>
                  <DescriptionIcon sx={{ color: "#D9A8FF" }} />
                </Tile>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="h5"
                    component="h2"
                    sx={{ fontWeight: 800, color: "#fff", lineHeight: 1.15 }}
                  >
                    My resumes
                  </Typography>
                  <Typography variant="body2" sx={{ color: neu.night.muted }}>
                    {stats.total} {stats.total === 1 ? "resume" : "resumes"},{" "}
                    {stats.recent} updated recently
                  </Typography>
                </Box>
              </Box>
              <LinearProgress
                variant="determinate"
                value={completion}
                aria-label="Share of resumes that are complete"
                sx={{
                  mt: 3,
                  height: 6,
                  backgroundColor: neu.night.sunken,
                  boxShadow: neu.night.shadow.pressed,
                  "& .MuiLinearProgress-bar": { boxShadow: neu.night.shadow.glow },
                }}
              />
              <Typography
                variant="caption"
                sx={{ display: "block", textAlign: "right", mt: 1, color: neu.night.muted }}
              >
                {stats.completed} of {stats.total} complete
              </Typography>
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
              sm: "calc(64px + env(safe-area-inset-bottom))",
            },
            minHeight: "50vh",
          }}
        >
          <SiteAnnouncement sx={{ mb: 3 }} />
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 2,
              mb: 3,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
              <Typography
                variant="h6"
                component="h2"
                sx={{ fontWeight: 700, color: lavenderPalette.darkText }}
              >
                Your Resumes
              </Typography>
              {!isLoading && (
                <Chip label={filteredResumes.length} size="small" />
              )}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Button
                size="small"
                startIcon={<SortIcon />}
                variant="outlined"
                onClick={handleSortMenuOpen}
              >
                Sort
              </Button>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={viewMode}
                onChange={(_, value) => value && setViewMode(value)}
                aria-label="Layout"
              >
                <ToggleButton value="list" aria-label="List View">
                  <Tooltip title="List View">
                    <ListViewIcon fontSize="small" />
                  </Tooltip>
                </ToggleButton>
                <ToggleButton value="grid" aria-label="Grid View">
                  <Tooltip title="Grid View">
                    <GridViewIcon fontSize="small" />
                  </Tooltip>
                </ToggleButton>
              </ToggleButtonGroup>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={handleCreateDialogOpen}
                sx={{ display: { xs: "none", sm: "inline-flex" }, borderRadius: 999, px: 2.5 }}
              >
                Create New
              </Button>
            </Box>
          </Box>
          {renderResumeList()}
        </Container>
      </CurvedSheet>

      {/* Phone: the dock keeps the primary action in the thumb zone. */}
      <Dock
        label="Dashboard"
        sx={{ display: { xs: "flex", sm: "none" } }}
        left={[
          {
            key: "resumes",
            label: "Resumes",
            icon: <HomeRoundedIcon />,
            selected: true,
            onClick: () => window.scrollTo({ top: 0, behavior: "smooth" }),
          },
        ]}
        right={[
          {
            key: "jobs",
            label: "Jobs",
            icon: <WorkIcon />,
            onClick: () => navigate("/jobs"),
          },
          {
            key: "search",
            label: "Search",
            icon: <SearchIcon />,
            onClick: () => {
              window.scrollTo({ top: 0, behavior: "smooth" });
              document.getElementById("search-resumes")?.focus({ preventScroll: true });
            },
          },
        ]}
        center={{
          label: "Create New",
          icon: <AddIcon sx={{ fontSize: 30 }} />,
          onClick: handleCreateDialogOpen,
        }}
      />
      <CreateResumeDialog
        open={createDialog}
        onClose={handleCreateDialogClose}
        onSubmit={handleCreateNew}
        isCreating={isCreating}
        initialName={newResumeName}
        handleNameChange={(e) => setNewResumeName(e.target.value)}
        selectedTemplate={selectedTemplate}
        setSelectedTemplate={setSelectedTemplate}
        selectedColorScheme={selectedColorScheme}
        setSelectedColorScheme={setSelectedColorScheme}
      />
      <Dialog
        open={confirmation.open}
        onClose={handleConfirmationClose}
        PaperProps={{
          elevation: 24,
          sx: {
            borderRadius: 3,
            overflow: "hidden",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          },
        }}
      >
        <DialogTitle
          sx={{
            background: "#ffebee",
            color: "#d32f2f",
            fontWeight: 600,
            pb: 1,
          }}
        >
          Confirm Deletion
        </DialogTitle>
        <DialogContent sx={{ pt: 3, pb: 2 }}>
          <DialogContentText>
            Are you sure you want to delete{" "}
            <span style={{ fontWeight: 600 }}>{confirmation.title}</span>? This
            cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button
            onClick={handleConfirmationClose}
            sx={{
              color: lavenderPalette.text,
              "&:hover": {
                backgroundColor: alpha(lavenderPalette.medium, 0.1),
              },
            }}
          >
            Cancel
          </Button>
          <Box
            component={motion.div}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Button
              onClick={() => handleDelete(confirmation.resumeId)}
              color="error"
              variant="contained"
              startIcon={<DeleteIcon />}
              sx={{ borderRadius: 6 }}
            >
              Delete
            </Button>
          </Box>
        </DialogActions>
      </Dialog>
      <Menu
        open={contextMenu.mouseY !== null}
        onClose={handleContextMenuClose}
        anchorReference="anchorPosition"
        anchorPosition={
          contextMenu.mouseY !== null && contextMenu.mouseX !== null
            ? { top: contextMenu.mouseY, left: contextMenu.mouseX }
            : undefined
        }
        PaperProps={{
          elevation: 3,
          sx: {
            borderRadius: 2,
            minWidth: 180,
            backgroundColor: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(10px)",
            boxShadow: `0 10px 30px ${alpha(lavenderPalette.medium, 0.2)}`,
            border: `1px solid ${lavenderPalette.soft}`,
            overflow: "hidden",
          },
        }}
      >
        <MenuItem
          onClick={() => {
            handleEdit(contextMenu.resumeId);
            handleContextMenuClose();
          }}
          sx={{
            py: 1.5,
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" sx={{ color: lavenderPalette.deep }} />
          </ListItemIcon>
          <ListItemText
            primary="Edit Resume"
            primaryTypographyProps={{
              fontWeight: 500,
              color: lavenderPalette.darkText,
            }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handlePreview(contextMenu.resumeId);
            handleContextMenuClose();
          }}
          sx={{
            py: 1.5,
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            <VisibilityIcon
              fontSize="small"
              sx={{ color: lavenderPalette.deep }}
            />
          </ListItemIcon>
          <ListItemText
            primary="Preview"
            primaryTypographyProps={{
              fontWeight: 500,
              color: lavenderPalette.darkText,
            }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => {
            handleDuplicate(contextMenu.resumeId);
            handleContextMenuClose();
          }}
          sx={{
            py: 1.5,
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            <DuplicateIcon
              fontSize="small"
              sx={{ color: lavenderPalette.deep }}
            />
          </ListItemIcon>
          <ListItemText
            primary="Duplicate"
            primaryTypographyProps={{
              fontWeight: 500,
              color: lavenderPalette.darkText,
            }}
          />
        </MenuItem>
        {resumes.find((resume) => resume.id === contextMenu.resumeId)?.shared && (
          <MenuItem
            onClick={() => handleUnpublish(contextMenu.resumeId)}
            sx={{
              py: 1.5,
              "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
            }}
          >
            <ListItemIcon>
              <PublicOffIcon
                fontSize="small"
                sx={{ color: lavenderPalette.deep }}
              />
            </ListItemIcon>
            <ListItemText
              primary="Disable Public Link"
              primaryTypographyProps={{
                fontWeight: 500,
                color: lavenderPalette.darkText,
              }}
            />
          </MenuItem>
        )}
        <Divider sx={{ my: 1 }} />
        <MenuItem
          onClick={() => {
            const resume = resumes.find((r) => r.id === contextMenu.resumeId);
            if (resume)
              handleConfirmationOpen(contextMenu.resumeId, resume.title);
            else handleContextMenuClose();
          }}
          sx={{
            py: 1.5,
            "&:hover": { backgroundColor: "rgba(255,82,82,0.1)" },
          }}
        >
          <ListItemIcon>
            <DeleteIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText
            primary="Delete"
            primaryTypographyProps={{ color: "error.main", fontWeight: 500 }}
          />
        </MenuItem>
      </Menu>
      <Menu
        id="sort-menu"
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleSortMenuClose}
        PaperProps={{
          elevation: 3,
          sx: {
            borderRadius: 2,
            minWidth: 180,
            backgroundColor: "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(10px)",
            boxShadow: `0 10px 30px ${alpha(lavenderPalette.medium, 0.2)}`,
            border: `1px solid ${lavenderPalette.soft}`,
            overflow: "hidden",
          },
        }}
        transformOrigin={{ horizontal: "right", vertical: "top" }}
        anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
      >
        <MenuItem
          onClick={() => handleSort("lastModified")}
          sx={{
            py: 1.5,
            backgroundColor:
              sortBy === "lastModified"
                ? alpha(lavenderPalette.medium, 0.1)
                : "transparent",
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            {sortBy === "lastModified" &&
              (sortDirection === "desc" ? (
                <KeyboardArrowDownIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ) : (
                <KeyboardArrowUpIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ))}
          </ListItemIcon>
          <ListItemText
            primary="Last Modified"
            primaryTypographyProps={{
              fontWeight: sortBy === "lastModified" ? 600 : 400,

              color:
                sortBy === "lastModified"
                  ? lavenderPalette.darkText
                  : lavenderPalette.text,
            }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => handleSort("title")}
          sx={{
            py: 1.5,

            backgroundColor:
              sortBy === "title"
                ? alpha(lavenderPalette.medium, 0.1)
                : "transparent",
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            {sortBy === "title" &&
              (sortDirection === "desc" ? (
                <KeyboardArrowDownIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ) : (
                <KeyboardArrowUpIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ))}
          </ListItemIcon>
          <ListItemText
            primary="Name"
            primaryTypographyProps={{
              fontWeight: sortBy === "title" ? 600 : 400,
              color:
                sortBy === "title"
                  ? lavenderPalette.darkText
                  : lavenderPalette.text,
            }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => handleSort("completion")}
          sx={{
            py: 1.5,
            backgroundColor:
              sortBy === "completion"
                ? alpha(lavenderPalette.medium, 0.1)
                : "transparent",
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            {sortBy === "completion" &&
              (sortDirection === "desc" ? (
                <KeyboardArrowDownIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ) : (
                <KeyboardArrowUpIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ))}
          </ListItemIcon>
          <ListItemText
            primary="Completion"
            primaryTypographyProps={{
              fontWeight: sortBy === "completion" ? 600 : 400,
              color:
                sortBy === "completion"
                  ? lavenderPalette.darkText
                  : lavenderPalette.text,
            }}
          />
        </MenuItem>
        <MenuItem
          onClick={() => handleSort("createdAt")}
          sx={{
            py: 1.5,
            backgroundColor:
              sortBy === "createdAt"
                ? alpha(lavenderPalette.medium, 0.1)
                : "transparent",
            "&:hover": { backgroundColor: alpha(lavenderPalette.medium, 0.1) },
          }}
        >
          <ListItemIcon>
            {sortBy === "createdAt" &&
              (sortDirection === "desc" ? (
                <KeyboardArrowDownIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ) : (
                <KeyboardArrowUpIcon
                  fontSize="small"
                  sx={{ color: lavenderPalette.deep }}
                />
              ))}
          </ListItemIcon>
          <ListItemText
            primary="Date Created"
            primaryTypographyProps={{
              fontWeight: sortBy === "createdAt" ? 600 : 400,
              color:
                sortBy === "createdAt"
                  ? lavenderPalette.darkText
                  : lavenderPalette.text,
            }}
          />
        </MenuItem>
      </Menu>
      <Snackbar
        open={notification.open}
        autoHideDuration={4000}
        onClose={handleNotificationClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={handleNotificationClose}
          severity={notification.type}
          variant="filled"
          sx={{
            width: "100%",
            borderRadius: 3,
            boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
          }}
        >
          {notification.message}
        </Alert>
      </Snackbar>
    </>
  );
}

export default DashboardPage;
