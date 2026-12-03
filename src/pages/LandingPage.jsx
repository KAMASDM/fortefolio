import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, Box, Snackbar } from "@mui/material";
import { useAuth } from "../context/AuthContext";
import GridViewRounded from "@mui/icons-material/GridViewRounded";
import DescriptionOutlined from "@mui/icons-material/DescriptionOutlined";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import LandingNav from "../components/Landing/LandingNav";
import Dock from "../components/Neu/Dock";
import { CurvedSheet } from "../components/Neu/NightPanel";
import Hero from "../components/Landing/Hero";
import {
  FeatureBento,
  HowItWorks,
  ProofStrip,
} from "../components/Landing/Features";
import {
  AssistantShowcase,
  TemplateShowcase,
  TrustSection,
} from "../components/Landing/Showcases";
import {
  Faq,
  FinalCta,
  InstallSection,
  LandingFooter,
} from "../components/Landing/Closing";
import { ink, neu } from "../design/tokens";
import SiteAnnouncement from "../components/SiteAnnouncement";

const jump = (id) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

function LandingPage() {
  const { currentUser, handleGoogleLogin } = useAuth();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const start = useCallback(async () => {
    if (currentUser) {
      navigate("/dashboard");
      return;
    }
    setStarting(true);
    setError("");
    try {
      if (await handleGoogleLogin()) {
        navigate("/dashboard");
        return;
      }
      setError(
        "Sign-in didn't finish. If a Google window opened, complete it there, or try again.",
      );
    } catch (signInError) {
      console.error("Sign-in failed", signInError);
      setError("We couldn't sign you in. Check your connection and try again.");
    }
    setStarting(false);
  }, [currentUser, handleGoogleLogin, navigate]);

  const auth = useMemo(
    () => ({ isSignedIn: Boolean(currentUser), starting, start }),
    [currentUser, starting, start],
  );

  return (
    <Box id="top" sx={{ bgcolor: ink[50], minHeight: "100vh", overflowX: "clip" }}>
      <Box
        component="a"
        href="#main"
        sx={{
          position: "absolute",
          left: 8,
          top: -60,
          zIndex: 2000,
          px: 2,
          py: 1,
          borderRadius: 2,
          bgcolor: ink[900],
          color: "#fff",
          fontWeight: 700,
          "&:focus": { top: 8 },
        }}
      >
        Skip to content
      </Box>
      <LandingNav auth={auth} />
      {/* Sits under the navigation bar, clear of its centre bump; renders
          nothing when no announcement is switched on. */}
      <SiteAnnouncement
        tone="night"
        sx={{ width: "100%", maxWidth: 720 }}
        containerSx={{
          display: "flex",
          justifyContent: "center",
          px: 1.5,
          pt: "44px",
          pb: 1.5,
          bgcolor: neu.night.overlay,
        }}
      />
      <Box component="main" id="main">
        <Hero auth={auth} />
        {/* The light sheet curves up over the indigo hero, as on the dashboard. */}
        <CurvedSheet sx={{ pt: { xs: "44px", sm: "64px" } }}>
          <ProofStrip />
          <FeatureBento />
          <HowItWorks />
          <TemplateShowcase />
          <AssistantShowcase auth={auth} />
          <TrustSection />
          <InstallSection />
          <Faq />
          <FinalCta auth={auth} />
        </CurvedSheet>
      </Box>
      <LandingFooter />
      {/* Phones: the dock keeps the one primary action under the thumb. */}
      <Dock
        label="Quick links"
        sx={{ display: { xs: "flex", md: "none" } }}
        left={[
          { key: "features", label: "Features", icon: <GridViewRounded />, onClick: () => jump("features") },
          { key: "templates", label: "Templates", icon: <DescriptionOutlined />, onClick: () => jump("templates") },
        ]}
        right={[
          { key: "assistant", label: "Assistant", icon: <AutoAwesomeRounded />, onClick: () => jump("assistant") },
          { key: "faq", label: "FAQ", icon: <HelpOutlineRounded />, onClick: () => jump("faq") },
        ]}
        center={{
          label: currentUser ? "Open my dashboard" : "Start with Google",
          icon: <ArrowForwardRounded sx={{ fontSize: 28 }} />,
          onClick: start,
        }}
      />
      <Snackbar
        open={Boolean(error)}
        autoHideDuration={8000}
        onClose={(_, reason) => reason !== "clickaway" && setError("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert severity="error" variant="filled" onClose={() => setError("")}>
          {error}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default LandingPage;
