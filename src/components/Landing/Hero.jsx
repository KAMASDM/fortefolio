import { useState } from "react";
import {
  Box,
  ButtonBase,
  Container,
  InputBase,
  Stack,
  Typography,
} from "@mui/material";
import { AnimatePresence, motion } from "framer-motion";
import CheckRounded from "@mui/icons-material/CheckRounded";
import CloudDoneOutlined from "@mui/icons-material/CloudDoneOutlined";
import AutoAwesomeRounded from "@mui/icons-material/AutoAwesomeRounded";
import LockOutlined from "@mui/icons-material/LockOutlined";
import { brand, ink, accent, neu } from "../../design/tokens";
import { nightRaised } from "../../design/neumorphic";
import { NightPanel } from "../Neu/NightPanel";

// Mint that stays readable on the indigo panel.
const MINT = "#5EE0B5";
import MiniResume from "./MiniResume";
import { DEMO_COLORS, DEMO_LAYOUTS } from "./demoOptions";
import { StartButton } from "./primitives";

const FloatingChip = ({ icon, children, sx, delay = 0 }) => (
  <Box
    component={motion.div}
    initial={{ opacity: 0, scale: 0.9, y: 8 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ delay, duration: 0.5, ease: "easeOut" }}
    aria-hidden
    sx={{
      position: "absolute",
      display: { xs: "none", sm: "flex" },
      alignItems: "center",
      gap: 1,
      px: 1.5,
      py: 1,
      borderRadius: 3,
      background: neu.face,
      boxShadow: neu.night.shadow.float,
      fontSize: "0.8125rem",
      fontWeight: 600,
      color: ink[900],
      whiteSpace: "nowrap",
      zIndex: 2,
      ...sx,
    }}
  >
    {icon}
    {children}
  </Box>
);

// Letting visitors shape a résumé before signing up gives them a small stake
// in the result (the "endowment effect") and shows the product instead of
// describing it.
function ResumeDemo() {
  const [layout, setLayout] = useState("modern");
  const [color, setColor] = useState(DEMO_COLORS[0]);
  const [name, setName] = useState("");

  return (
    <Box sx={{ position: "relative", maxWidth: 440, mx: "auto", width: "100%" }}>
      <FloatingChip
        delay={0.7}
        icon={<CloudDoneOutlined sx={{ fontSize: 18, color: accent.mint }} />}
        sx={{ top: "24%", left: { sm: -44, md: -64 } }}
      >
        All changes saved
      </FloatingChip>
      <FloatingChip
        delay={0.9}
        icon={<AutoAwesomeRounded sx={{ fontSize: 18, color: brand[600] }} />}
        sx={{ bottom: "30%", right: { sm: -40, md: -52 } }}
      >
        Resume coach · 5/7
      </FloatingChip>

      <Box
        sx={{
          p: { xs: 1.5, sm: 2 },
          borderRadius: 5,
          ...nightRaised,
          boxShadow: `${neu.night.shadow.raisedLg}, inset 0 1px 0 rgba(191, 173, 255, 0.35)`,
        }}
      >
        <Box
          sx={{
            borderRadius: 3,
            overflow: "hidden",
            boxShadow: neu.night.shadow.pressed,
            bgcolor: neu.night.sunken,
            p: 0.75,
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={layout}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <MiniResume
                animated
                layout={layout}
                color={color.value}
                name={name || "Your Name"}
              />
            </motion.div>
          </AnimatePresence>
        </Box>

        <Stack spacing={1.5} sx={{ mt: 1.75 }}>
          <Box
            role="radiogroup"
            aria-label="Preview layout"
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 0.5,
              p: 0.5,
              borderRadius: 3,
              bgcolor: neu.night.sunken,
              boxShadow: neu.night.shadow.pressed,
            }}
          >
            {DEMO_LAYOUTS.map((option) => {
              const selected = option.id === layout;
              return (
                <ButtonBase
                  key={option.id}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setLayout(option.id)}
                  sx={{
                    minHeight: 40,
                    borderRadius: 2.5,
                    fontFamily: "inherit",
                    fontSize: "0.8125rem",
                    fontWeight: 700,
                    color: selected ? "#fff" : neu.night.muted,
                    background: selected ? neu.night.face : "transparent",
                    boxShadow: selected ? neu.night.shadow.raisedSm : "none",
                    outline: selected ? `1px solid ${neu.night.border}` : "none",
                    outlineOffset: -1,
                    transition: "background-color .2s, color .2s",
                  }}
                >
                  {option.label}
                </ButtonBase>
              );
            })}
          </Box>

          <Stack direction="row" spacing={1.25} alignItems="center">
            <InputBase
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Try your name"
              inputProps={{
                maxLength: 28,
                "aria-label": "Your name, shown in the preview only",
                autoComplete: "off",
                enterKeyHint: "done",
              }}
              sx={{
                flex: 1,
                minWidth: 0,
                height: 44,
                px: 1.75,
                borderRadius: 3,
                color: "#fff",
                bgcolor: neu.night.sunken,
                boxShadow: neu.night.shadow.pressed,
                border: `1px solid ${neu.night.border}`,
                // 16px keeps iOS from zooming the page on focus.
                fontSize: "1rem",
                "& input::placeholder": { color: neu.night.muted, opacity: 1 },
                "&.Mui-focused": {
                  borderColor: "#fff",
                  outline: "2px solid #fff",
                  outlineOffset: -1,
                },
              }}
            />
            <Stack
              direction="row"
              spacing={0.25}
              role="radiogroup"
              aria-label="Preview colour"
            >
              {DEMO_COLORS.map((option) => {
                const selected = option.id === color.id;
                return (
                  <ButtonBase
                    key={option.id}
                    role="radio"
                    aria-checked={selected}
                    aria-label={option.label}
                    onClick={() => setColor(option)}
                    sx={{
                      width: { xs: 30, sm: 34 },
                      height: 44,
                      borderRadius: 2,
                    }}
                  >
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        bgcolor: option.value,
                        display: "grid",
                        placeItems: "center",
                        outline: selected
                          ? "2px solid #fff"
                          : "2px solid transparent",
                        outlineOffset: 2,
                        transition: "outline-color .2s",
                      }}
                    >
                      {selected && (
                        <CheckRounded sx={{ fontSize: 16, color: "#fff" }} />
                      )}
                    </Box>
                  </ButtonBase>
                );
              })}
            </Stack>
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
}

export default function Hero({ auth, ctaRef }) {
  return (
    <NightPanel
      component="section"
      aria-labelledby="hero-title"
      sx={{
        pt: { xs: 8, md: 12 },
        pb: { xs: "104px", md: "176px" },
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1.05fr 1fr" },
            gap: { xs: 6, md: 8 },
            alignItems: "center",
          }}
        >
          <Box
            component={motion.div}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.21, 0.6, 0.35, 1] }}
          >
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                gap: 1,
                px: 1.5,
                py: 0.75,
                mb: 2.5,
                borderRadius: 99,
                ...nightRaised,
                color: neu.night.soft,
                fontSize: "0.8125rem",
                fontWeight: 700,
              }}
            >
              <AutoAwesomeRounded sx={{ fontSize: 16 }} />
              Resume builder with a writing assistant
            </Box>
            <Typography
              component="h1"
              id="hero-title"
              sx={{
                fontSize: "clamp(2.5rem, 1.4rem + 5.2vw, 4.5rem)",
                lineHeight: 1.02,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: "#fff",
                textWrap: "balance",
              }}
            >
              Build a resume you&rsquo;re{" "}
              <Box
                component="span"
                sx={{
                  background: "linear-gradient(100deg, #C3ADFF 0%, #8FB4FF 100%)",
                  backgroundClip: "text",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                proud to send.
              </Box>
            </Typography>
            <Typography
              sx={{
                mt: 2.5,
                maxWidth: 520,
                fontSize: { xs: "1.0625rem", md: "1.25rem" },
                lineHeight: 1.55,
                color: neu.night.soft,
                textWrap: "pretty",
              }}
            >
              Bring what you already have, pick from 24 layouts, and sharpen
              every line with an assistant that never changes a word without
              your say-so. Export to PDF or Word, or share a link.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              alignItems={{ xs: "stretch", sm: "center" }}
              sx={{ mt: 4 }}
            >
              <Box ref={ctaRef} sx={{ display: "grid" }}>
                <StartButton auth={auth} />
              </Box>
              <ButtonBase
                component="a"
                href="#how-it-works"
                sx={{
                  minHeight: 56,
                  px: 2.5,
                  borderRadius: 3.5,
                  fontFamily: "inherit",
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: "#fff",
                  "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
                  "&:focus-visible": { outline: "2px solid #fff", outlineOffset: -2 },
                }}
              >
                See how it works
              </ButtonBase>
            </Stack>

            <Stack
              component="ul"
              direction="row"
              flexWrap="wrap"
              useFlexGap
              sx={{
                listStyle: "none",
                p: 0,
                mt: 3,
                columnGap: 2.5,
                rowGap: 1,
                color: neu.night.soft,
                fontSize: "0.875rem",
                fontWeight: 500,
              }}
            >
              {[
                [<CheckRounded key="i" sx={{ fontSize: 18, color: MINT }} />, "No password to create"],
                [<CheckRounded key="i" sx={{ fontSize: 18, color: MINT }} />, "No card details asked"],
                [<LockOutlined key="i" sx={{ fontSize: 17, color: MINT }} />, "Private until you share"],
              ].map(([icon, label]) => (
                <Box
                  component="li"
                  key={label}
                  sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
                >
                  {icon}
                  {label}
                </Box>
              ))}
            </Stack>
          </Box>

          <Box
            component={motion.div}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.21, 0.6, 0.35, 1] }}
          >
            <ResumeDemo />
          </Box>
        </Box>
      </Container>
    </NightPanel>
  );
}
