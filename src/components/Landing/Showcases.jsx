import { useState } from "react";
import { Box, Button, Stack, Typography } from "@mui/material";
// `motion` is used as <motion.div> below; this ESLint setup does not track JSX usage.
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from "framer-motion";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import CheckRounded from "@mui/icons-material/CheckRounded";
import ReplayRounded from "@mui/icons-material/ReplayRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import LinkOffRounded from "@mui/icons-material/LinkOffRounded";
import ShieldOutlined from "@mui/icons-material/ShieldOutlined";
import { accent, brand, gradients, ink, neu } from "../../design/tokens";
import MiniResume from "./MiniResume";
import { Reveal, Section, SectionHeading, StartButton } from "./primitives";

const gallery = [
  { name: "Modern", group: "Core", layout: "modern", color: "#6442E0" },
  { name: "Minimal", group: "Core", layout: "minimal", color: "#00796B" },
  { name: "Creative", group: "Core", layout: "band", color: "#8E2440" },
  { name: "Professional", group: "Professional", layout: "modern", color: "#37474F" },
  { name: "Classic", group: "Professional", layout: "classic", color: "#1565C0" },
  { name: "Timeline", group: "Professional", layout: "timeline", color: "#6442E0" },
  { name: "Sidebar", group: "Professional", layout: "sidebar", color: "#1565C0" },
  { name: "Europass", group: "Regional", layout: "sidebar", color: "#00796B" },
];

const regions = ["USA", "Canada", "Europe", "Europass", "Australia", "India"];

export function TemplateShowcase() {
  return (
    <Section id="templates" aria-labelledby="templates-title" sx={{ overflow: "hidden" }}>
      <SectionHeading
        id="templates-title"
        eyebrow="Templates"
        title="A layout for every kind of application"
        lead="Clean single-column pages for conservative employers, bolder designs when you want to stand out, and regional formats for applying abroad."
      />
      <Box
        role="list"
        aria-label="Example layouts"
        tabIndex={0}
        sx={{
          display: "flex",
          gap: { xs: 2, md: 2.5 },
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          WebkitOverflowScrolling: "touch",
          // Bleed to the screen edge on phones so the next card peeks in,
          // signalling that the row scrolls.
          mx: { xs: -2, sm: -3, lg: 0 },
          px: { xs: 2, sm: 3, lg: 0 },
          pb: 2,
          scrollPaddingInline: 16,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {gallery.map((item, index) => (
          <Reveal
            role="listitem"
            key={item.name}
            delay={Math.min(index, 4) * 0.05}
            sx={{
              flex: "0 0 auto",
              width: { xs: "62vw", sm: 230, lg: "calc((100% - 7 * 20px) / 8)" },
              maxWidth: 260,
              scrollSnapAlign: "start",
            }}
          >
            <Box
              sx={{
                p: 1,
                borderRadius: 4,
                background: neu.face,
                boxShadow: neu.shadow.raised,
              }}
            >
              <Box aria-hidden sx={{ borderRadius: 2.5, overflow: "hidden", border: `1px solid ${ink[100]}` }}>
                <MiniResume
                  layout={item.layout}
                  color={item.color}
                />
              </Box>
              <Box sx={{ px: 0.75, pt: 1.25, pb: 0.5 }}>
                <Typography sx={{ fontWeight: 700, color: ink[900], fontSize: "0.9375rem" }}>
                  {item.name}
                </Typography>
                <Typography sx={{ color: ink[500], fontSize: "0.8125rem" }}>
                  {item.group}
                </Typography>
              </Box>
            </Box>
          </Reveal>
        ))}
      </Box>

      <Reveal
        sx={{
          mt: { xs: 3, md: 5 },
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 1,
          justifyContent: { md: "center" },
        }}
      >
        <Typography sx={{ color: ink[500], fontWeight: 600, fontSize: "0.9375rem", mr: 0.5 }}>
          Regional formats:
        </Typography>
        {regions.map((region) => (
          <Box
            key={region}
            sx={{
              px: 1.5,
              py: 0.75,
              borderRadius: 99,
              background: neu.face,
              boxShadow: neu.shadow.raised,
              color: ink[700],
              fontWeight: 600,
              fontSize: "0.875rem",
            }}
          >
            {region}
          </Box>
        ))}
        <Typography sx={{ color: ink[500], fontSize: "0.875rem", width: { xs: "100%", md: "auto" }, ml: { md: 1 } }}>
          Illustrations are simplified. See every layout with your own content inside the app.
        </Typography>
      </Reveal>
    </Section>
  );
}

const BEFORE = "Responsible for the customer support inbox and answering questions.";
const AFTER = "Managed the shared customer support inbox, resolving questions and routing complex cases to the right team.";

// A working miniature of the real review step: the visitor experiences the
// "nothing changes until you approve" promise instead of reading about it.
function RewriteDemo() {
  const [stage, setStage] = useState("suggested"); // suggested | applied | discarded
  const text = stage === "discarded" ? BEFORE : AFTER;

  return (
    <Box
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 5,
        bgcolor: neu.base,
        color: ink[900],
        boxShadow: "0 30px 80px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.9)",
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography sx={{ fontWeight: 800, fontSize: "1.0625rem" }}>
          Review your improved bullet
        </Typography>
        <Box
          sx={{
            px: 1,
            py: 0.25,
            borderRadius: 99,
            bgcolor: ink[100],
            color: ink[500],
            fontSize: "0.75rem",
            fontWeight: 700,
          }}
        >
          Example
        </Box>
      </Stack>

      <Typography sx={{ fontSize: "0.75rem", fontWeight: 700, color: ink[500], letterSpacing: "0.06em", textTransform: "uppercase" }}>
        You wrote
      </Typography>
      <Typography
        sx={{
          mt: 0.5,
          color: ink[500],
          lineHeight: 1.55,
          textDecoration: stage === "applied" ? "line-through" : "none",
        }}
      >
        {BEFORE}
      </Typography>

      <Box
        sx={{
          mt: 2,
          p: 2,
          borderRadius: 3.5,
          border: `1.5px solid ${stage === "applied" ? accent.mint : brand[300]}`,
          bgcolor: stage === "applied" ? accent.mintSoft : brand[50],
          transition: "background-color .3s, border-color .3s",
          minHeight: 112,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75 }}>
          {stage === "applied" ? (
            <CheckRounded sx={{ fontSize: 16, color: accent.mint }} />
          ) : (
            <AutoAwesomeRounded sx={{ fontSize: 16, color: brand[600] }} />
          )}
          <Typography
            sx={{
              fontSize: "0.75rem",
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: stage === "applied" ? accent.mint : brand[700],
            }}
          >
            {stage === "applied"
              ? "Applied to your resume"
              : stage === "discarded"
                ? "Kept your original"
                : "Suggested wording"}
          </Typography>
        </Stack>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={text}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Typography sx={{ lineHeight: 1.55, fontWeight: 500 }}>{text}</Typography>
          </motion.div>
        </AnimatePresence>
      </Box>

      <Box aria-live="polite" sx={{ mt: 2 }}>
        {stage === "suggested" ? (
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button onClick={() => setStage("discarded")} sx={{ color: ink[700] }}>
              Discard
            </Button>
            <Button variant="contained" onClick={() => setStage("applied")}>
              Apply suggestion
            </Button>
          </Stack>
        ) : (
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
            <Typography sx={{ fontSize: "0.875rem", color: ink[500] }}>
              {stage === "applied"
                ? "In the app you can undo this at any time."
                : "Nothing was changed."}
            </Typography>
            <Button
              size="small"
              startIcon={<ReplayRounded />}
              onClick={() => setStage("suggested")}
            >
              Try again
            </Button>
          </Stack>
        )}
      </Box>
    </Box>
  );
}

const promises = [
  "Keeps to the facts you wrote, and is told never to invent numbers or results",
  "Every suggestion opens for review and editing before it's applied",
  "Anything you apply can be undone",
];

export function AssistantShowcase({ auth }) {
  return (
    <Box
      component="section"
      id="assistant"
      aria-labelledby="assistant-title"
      sx={{
        background: gradients.night,
        color: "#fff",
        py: { xs: 8, md: 13 },
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(50% 60% at 85% 20%, ${brand[600]}55 0%, transparent 70%)`,
          pointerEvents: "none",
        }}
      />
      <Box sx={{ maxWidth: 1200, mx: "auto", px: { xs: 2, sm: 3 }, position: "relative" }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            gap: { xs: 5, md: 8 },
            alignItems: "center",
          }}
        >
          <Box>
            <SectionHeading
              id="assistant-title"
              eyebrow="Writing assistant"
              title="Help with the words. You keep the final say."
              lead="Stuck on how to phrase it? Ask for a rewrite. You'll see the suggestion next to your original and decide what happens."
              align="left"
              light
            />
            <Stack component="ul" spacing={1.75} sx={{ listStyle: "none", p: 0, m: 0, mt: { xs: -2, md: -3 } }}>
              {promises.map((promise, index) => (
                <Reveal component="li" key={promise} delay={index * 0.08}>
                  <Stack direction="row" spacing={1.5} alignItems="flex-start">
                    <Box
                      aria-hidden
                      sx={{
                        mt: 0.25,
                        width: 24,
                        height: 24,
                        flexShrink: 0,
                        borderRadius: "50%",
                        bgcolor: "rgba(255,255,255,0.14)",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      <CheckRounded sx={{ fontSize: 16, color: brand[300] }} />
                    </Box>
                    <Typography sx={{ color: "rgba(255,255,255,0.88)", lineHeight: 1.55 }}>
                      {promise}
                    </Typography>
                  </Stack>
                </Reveal>
              ))}
            </Stack>
            <Box sx={{ mt: 4, display: { xs: "none", md: "block" } }}>
              <StartButton auth={auth} light />
            </Box>
          </Box>
          <Reveal delay={0.1}>
            <RewriteDemo />
          </Reveal>
        </Box>
      </Box>
    </Box>
  );
}

const trust = [
  {
    icon: <LockOutlined />,
    title: "Private by default",
    text: "Your resumes are stored under your account and only you can open them.",
  },
  {
    icon: <VisibilityOffOutlined />,
    title: "You choose what's public",
    text: "A shared link is a separate copy. Phone number and references are left out unless you switch them on.",
  },
  {
    icon: <LinkOffRounded />,
    title: "Unshare in one tap",
    text: "Disable a public link and it stops loading. Later edits never appear publicly until you republish.",
  },
  {
    icon: <ShieldOutlined />,
    title: "Take your data with you",
    text: "Download a full backup of any resume and restore it whenever you need to.",
  },
];

export function TrustSection() {
  return (
    <Section id="privacy" aria-labelledby="privacy-title">
      <SectionHeading
        id="privacy-title"
        eyebrow="Privacy"
        title="Your career history is yours"
        lead="A resume holds your phone number, your address and other people's contact details. We treat it that way."
      />
      <Box
        sx={{
          display: "grid",
          gap: { xs: 2, md: 2.5 },
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
        }}
      >
        {trust.map((item, index) => (
          <Reveal
            key={item.title}
            delay={index * 0.06}
            sx={{
              p: 3,
              borderRadius: 5,
              background: neu.face,
              boxShadow: neu.shadow.raised,
            }}
          >
            <Box
              aria-hidden
              sx={{
                width: 44,
                height: 44,
                borderRadius: 3,
                bgcolor: accent.mintSoft,
                color: accent.mint,
                display: "grid",
                placeItems: "center",
                mb: 2,
              }}
            >
              {item.icon}
            </Box>
            <Typography component="h3" sx={{ fontWeight: 700, fontSize: "1.0625rem", color: ink[900] }}>
              {item.title}
            </Typography>
            <Typography sx={{ mt: 0.75, color: ink[500], lineHeight: 1.6, fontSize: "0.9375rem" }}>
              {item.text}
            </Typography>
          </Reveal>
        ))}
      </Box>
    </Section>
  );
}
