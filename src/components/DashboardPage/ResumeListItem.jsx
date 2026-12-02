import { Box, IconButton, LinearProgress, Tooltip, Typography } from "@mui/material";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import {
  Description as DescriptionIcon,
  Edit as EditIcon,
  MoreVert as MoreVertIcon,
  Visibility as VisibilityIcon,
  CalendarToday as CalendarIcon,
} from "@mui/icons-material";
import Tile from "../Neu/Tile";
import { neu } from "../../design/tokens";

const actionButton = {
  width: 40,
  height: 40,
  background: neu.face,
  boxShadow: neu.shadow.raisedSm,
  color: "primary.main",
  "&:hover": { background: neu.face, boxShadow: neu.shadow.raised },
  "&:active": { boxShadow: neu.shadow.pressed },
};

const ResumeListItem = ({ resume, onEdit, onPreview, onContextMenu }) => {
  const lastModifiedDate = resume.lastModified
    ? new Date(resume.lastModified)
    : null;
  const lastModifiedText = lastModifiedDate
    ? formatDistanceToNow(lastModifiedDate, { addSuffix: true })
    : "Never modified";

  return (
    <Box
      component={motion.div}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
    >
      <Box
        onContextMenu={(e) => onContextMenu(e, resume.id)}
        sx={{
          p: { xs: 1.5, sm: 2 },
          mb: { xs: 2, sm: 2.5 },
          display: "flex",
          alignItems: "center",
          gap: { xs: 1.5, sm: 2 },
          borderRadius: { xs: "24px", sm: "28px" },
          background: neu.face,
          boxShadow: neu.shadow.raised,
          transition: "box-shadow .2s ease",
          "&:hover": { boxShadow: neu.shadow.raisedLg },
        }}
      >
        <Tile size={52} sx={{ boxShadow: neu.shadow.pressed, background: neu.sunken }}>
          <DescriptionIcon />
        </Tile>
        <Box
          onClick={() => onEdit(resume.id)}
          sx={{ flexGrow: 1, minWidth: 0, cursor: "pointer" }}
        >
          <Typography
            variant="h6"
            component="div"
            noWrap
            title={resume.title}
            sx={{ fontWeight: 700, fontSize: { xs: "1rem", sm: "1.15rem" } }}
          >
            {resume.title}
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              columnGap: 2,
              rowGap: 0.5,
              mt: 0.25,
              color: "text.secondary",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", minWidth: 0 }}>
              <CalendarIcon sx={{ mr: 0.5, fontSize: 15 }} />
              <Typography variant="body2" noWrap>
                {lastModifiedText}
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <LinearProgress
                variant="determinate"
                value={resume.completionPercentage}
                aria-label="Completion"
                sx={{ width: { xs: 72, sm: 110 }, height: 6 }}
              />
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {resume.completionPercentage}%
              </Typography>
            </Box>
          </Box>
        </Box>
        <Box sx={{ display: "flex", gap: { xs: 1, sm: 1.25 }, flexShrink: 0 }}>
          <Tooltip title="Preview">
            <IconButton
              aria-label="Preview"
              onClick={() => onPreview(resume.id)}
              sx={{ ...actionButton, display: { xs: "none", sm: "inline-flex" } }}
            >
              <VisibilityIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Edit">
            <IconButton
              aria-label="Edit"
              onClick={() => onEdit(resume.id)}
              sx={actionButton}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="More Options">
            <IconButton
              aria-label="More options"
              onClick={(e) => onContextMenu(e, resume.id)}
              sx={{ ...actionButton, color: "text.secondary" }}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    </Box>
  );
};

export default ResumeListItem;
