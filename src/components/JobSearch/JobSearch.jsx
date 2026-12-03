import { Link as RouterLink, useParams } from "react-router-dom";
import { Box, Button, Typography } from "@mui/material";
import WorkRounded from "@mui/icons-material/WorkRounded";

/** Points from the tailoring tools to the jobs page for this resume. */
export default function JobSearch() {
  const { resumeId } = useParams();
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="subtitle1" fontWeight={600}>
        Find an opportunity to tailor for
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        See openings ranked by how well they match this resume, then paste a
        description above to tailor it.
      </Typography>
      <Button
        component={RouterLink}
        to={resumeId ? `/jobs?resume=${encodeURIComponent(resumeId)}` : "/jobs"}
        variant="outlined"
        startIcon={<WorkRounded />}
      >
        See matching jobs
      </Button>
    </Box>
  );
}
