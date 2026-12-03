import { useMemo } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { CurvedSheet, NightPanel } from "../components/Neu/NightPanel";
import Seo from "../components/Seo/Seo";
import { useAuth } from "../context/AuthContext";
import { ink, neu } from "../design/tokens";
import { notFoundMeta } from "../seo/meta";
import { PublicPage } from "./blog/PublicChrome";

/**
 * A real "not found" state. The server still answers unknown URLs with the
 * app shell, so this page also marks itself noindex.
 */
export default function NotFoundPage({
  title = "Page not found",
  message = "The page you're looking for doesn't exist or has moved. Check the address, or head to one of these instead.",
}) {
  const { currentUser } = useAuth();
  const meta = useMemo(() => notFoundMeta(), []);
  return (
    <PublicPage>
      <Seo meta={meta} />
      <NightPanel>
        <Container maxWidth="md" sx={{ pt: { xs: 7, md: 9 }, pb: { xs: 3, md: 4 } }}>
          <Typography sx={{ color: neu.night.muted, fontWeight: 700, letterSpacing: "0.08em", fontSize: "0.8125rem" }}>
            ERROR 404
          </Typography>
          <Typography
            component="h1"
            sx={{
              mt: 1,
              fontSize: "clamp(2rem, 1.4rem + 2.8vw, 3.25rem)",
              lineHeight: 1.1,
              fontWeight: 800,
              letterSpacing: "-0.03em",
            }}
          >
            {title}
          </Typography>
        </Container>
      </NightPanel>
      <CurvedSheet>
        <Container maxWidth="md" sx={{ pt: { xs: 5, md: 7 }, pb: { xs: 8, md: 12 } }}>
          <Typography sx={{ fontSize: "1.0625rem", lineHeight: 1.65, color: ink[700], maxWidth: "60ch" }}>
            {message}
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
            <Button component={RouterLink} to="/" variant="contained" size="large">
              Go to the home page
            </Button>
            <Button component={RouterLink} to="/blogs" variant="outlined" size="large">
              Browse the blog
            </Button>
            {currentUser && (
              <Button component={RouterLink} to="/dashboard" variant="outlined" size="large">
                Open my dashboard
              </Button>
            )}
          </Stack>
          <Box sx={{ mt: 4 }}>
            <Typography sx={{ color: ink[500], fontSize: "0.9375rem" }}>
              Followed a link from our site to get here? Please{" "}
              <Box component={RouterLink} to="/contact-us" sx={{ color: "primary.dark", fontWeight: 600 }}>
                tell us about the broken link
              </Box>
              .
            </Typography>
          </Box>
        </Container>
      </CurvedSheet>
    </PublicPage>
  );
}
