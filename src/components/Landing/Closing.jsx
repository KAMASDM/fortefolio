import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Container,
  Stack,
  Typography,
} from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import InstallMobileRounded from "@mui/icons-material/InstallMobileRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import AddBoxOutlined from "@mui/icons-material/AddBoxOutlined";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import OfflineBoltOutlined from "@mui/icons-material/OfflineBoltOutlined";
import FullscreenRounded from "@mui/icons-material/FullscreenRounded";
import TouchAppOutlined from "@mui/icons-material/TouchAppOutlined";
import Logo from "../Brand/Logo";
import { accent, brand, gradients, ink, shadow, neu } from "../../design/tokens";
import { usePwa } from "../../hooks/usePwa";
import { Reveal, Section, SectionHeading, StartButton } from "./primitives";
import { Wordmark } from "./LandingNav";

const perks = [
  [<TouchAppOutlined key="i" />, "Opens from your home screen", "One tap, like any other app."],
  [<FullscreenRounded key="i" />, "Full screen, no browser bars", "More room for your resume."],
  [<OfflineBoltOutlined key="i" />, "Starts even on a weak signal", "The app itself is kept on your device."],
];

const PhoneMock = () => (
  <Box
    aria-hidden
    sx={{
      width: { xs: 200, md: 240 },
      aspectRatio: "9 / 18.5",
      borderRadius: "36px",
      p: 1,
      bgcolor: ink[900],
      boxShadow: shadow.lg,
      mx: "auto",
      flexShrink: 0,
    }}
  >
    <Box
      sx={{
        width: "100%",
        height: "100%",
        borderRadius: "28px",
        background: `linear-gradient(170deg, ${brand[200]} 0%, #FFE9E0 100%)`,
        p: 2,
        pt: 4,
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: 1.25,
        alignContent: "start",
      }}
    >
      {Array.from({ length: 11 }).map((_, index) =>
        index === 5 ? (
          <Box key={index} sx={{ display: "grid", justifyItems: "center", gap: 0.5 }}>
            <Box
              sx={{
                width: "100%",
                aspectRatio: "1",
                borderRadius: "28%",
                overflow: "hidden",
                boxShadow: "0 6px 14px rgba(41,26,102,0.35)",
                outline: "2px solid #fff",
                outlineOffset: 2,
              }}
            >
              <Logo size="100%" title="" />
            </Box>
          </Box>
        ) : (
          <Box
            key={index}
            sx={{
              width: "100%",
              aspectRatio: "1",
              borderRadius: "28%",
              bgcolor: "rgba(255,255,255,0.55)",
            }}
          />
        ),
      )}
    </Box>
  </Box>
);

export function InstallSection() {
  const { canPromptInstall, needsManualInstall, isInstalled, promptInstall } = usePwa();
  const [outcome, setOutcome] = useState(null);

  const install = async () => setOutcome(await promptInstall());

  let action;
  if (isInstalled || outcome === "accepted") {
    action = (
      <Stack direction="row" spacing={1} alignItems="center" sx={{ color: accent.mint, fontWeight: 700 }}>
        <CheckCircleRounded />
        <span>Installed. Look for MakeMyForte on your home screen.</span>
      </Stack>
    );
  } else if (canPromptInstall) {
    action = (
      <Button
        variant="contained"
        size="large"
        onClick={install}
        startIcon={<InstallMobileRounded />}
        sx={{ minHeight: 56, px: 3.5, borderRadius: 3.5, fontWeight: 700, alignSelf: "flex-start" }}
      >
        Install the app
      </Button>
    );
  } else if (needsManualInstall) {
    action = (
      <Box
        component="ol"
        sx={{
          listStyle: "none",
          p: 2,
          m: 0,
          borderRadius: 4,
          background: neu.face,
          boxShadow: neu.shadow.raised,
          display: "grid",
          gap: 1.5,
        }}
      >
        {[
          [<IosShareRounded key="i" />, <>Tap <strong>Share</strong> in Safari&rsquo;s toolbar</>],
          [<AddBoxOutlined key="i" />, <>Choose <strong>Add to Home Screen</strong></>],
          [<CheckCircleRounded key="i" />, <>Tap <strong>Add</strong>. That&rsquo;s it.</>],
        ].map(([icon, text], index) => (
          <Stack component="li" key={index} direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ color: brand[600], display: "grid" }}>{icon}</Box>
            <Typography sx={{ color: ink[700] }}>{text}</Typography>
          </Stack>
        ))}
      </Box>
    );
  } else {
    action = (
      <Typography sx={{ color: ink[500], lineHeight: 1.6 }}>
        On your phone, open this page and choose{" "}
        <Box component="strong" sx={{ color: ink[900] }}>
          Install app
        </Box>{" "}
        or{" "}
        <Box component="strong" sx={{ color: ink[900] }}>
          Add to Home Screen
        </Box>{" "}
        from the browser menu. On a computer, look for the install icon in the
        address bar.
      </Typography>
    );
  }

  return (
    <Section
      id="install"
      aria-labelledby="install-title"
      sx={{ bgcolor: neu.sunken, boxShadow: neu.shadow.channel }}
    >
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "auto 1fr" },
          gap: { xs: 5, md: 10 },
          alignItems: "center",
        }}
      >
        <Reveal sx={{ order: { xs: 2, md: 1 } }}>
          <PhoneMock />
        </Reveal>
        <Box sx={{ order: { xs: 1, md: 2 } }}>
          <SectionHeading
            id="install-title"
            eyebrow="Mobile app"
            title="Keep it on your phone"
            lead="Install MakeMyForte and fix a typo on the train, or send your resume the moment a recruiter asks. No app store needed."
            align="left"
          />
          <Stack spacing={2} sx={{ mt: { xs: -2, md: -3 }, mb: 4 }}>
            {perks.map(([icon, title, text]) => (
              <Stack key={title} direction="row" spacing={1.75} alignItems="flex-start">
                <Box
                  aria-hidden
                  sx={{
                    width: 40,
                    height: 40,
                    flexShrink: 0,
                    borderRadius: 3,
                    bgcolor: brand[100],
                    color: brand[600],
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  {icon}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, color: ink[900] }}>{title}</Typography>
                  <Typography sx={{ color: ink[500], fontSize: "0.9375rem" }}>{text}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
          <Box aria-live="polite" sx={{ display: "flex", flexDirection: "column" }}>
            {action}
          </Box>
        </Box>
      </Box>
    </Section>
  );
}

// Answers to the doubts that stop people signing up, in their words.
// Each answer says plainly what the product does not do.
const faqs = [
  {
    q: "Do I need to create an account?",
    a: "You sign in with your Google account, so there's no new password to create or remember. Your resumes are saved to that account and available on any device you sign in from.",
  },
  {
    q: "Can I use the resume I already have?",
    a: "Yes. Paste the text of your existing resume and it's organised into sections for you to review before anything is replaced. Uploading a PDF or Word file directly isn't supported yet, so copy the text out of it first.",
  },
  {
    q: "Will the assistant make things up about me?",
    a: "It's instructed to keep to the facts you wrote and never invent numbers, results or skills. Every suggestion is shown to you for review and editing before it's applied, and you can undo it afterwards. You should still read each suggestion, as with any writing tool.",
  },
  {
    q: "Who can see my resume?",
    a: "Only you, until you choose to publish a link. A public link is a separate read-only copy. You decide whether it includes your email, phone, location and references, and you can switch the link off at any time.",
  },
  {
    q: "Will my resume get through applicant tracking systems?",
    a: "No tool can honestly promise that, and we don't. What we do offer is a Standard PDF with a single column and real, selectable text, plus an editable Word file. The resume coach is a writing checklist, not a score that predicts hiring outcomes.",
  },
  {
    q: "Does it work on my phone, and offline?",
    a: "The whole editor works in a mobile browser and can be installed to your home screen. Once installed, the app opens without a connection, but loading your resumes and saving to the cloud need one. If your connection drops while you're editing, your changes are kept and saved when you're back online.",
  },
];

export function Faq() {
  return (
    <Section id="faq" aria-labelledby="faq-title" maxWidth="md">
      <SectionHeading id="faq-title" eyebrow="Questions" title="Good things to ask first" />
      <Box>
        {faqs.map((item, index) => (
          <Reveal key={item.q} delay={Math.min(index, 3) * 0.04}>
            <Accordion
              disableGutters
              elevation={0}
              sx={{
                mb: 1.25,
                borderRadius: "16px !important",
                background: neu.face,
                boxShadow: neu.shadow.raisedSm,
                "&:before": { display: "none" },
                "&.Mui-expanded": { boxShadow: neu.shadow.raised },
              }}
            >
              <AccordionSummary
                expandIcon={<AddRounded sx={{ color: brand[600] }} />}
                sx={{
                  minHeight: 64,
                  px: { xs: 2, md: 3 },
                  "& .MuiAccordionSummary-expandIconWrapper.Mui-expanded": {
                    transform: "rotate(45deg)",
                  },
                }}
              >
                <Typography component="h3" sx={{ fontWeight: 700, color: ink[900], fontSize: "1.0625rem", pr: 1 }}>
                  {item.q}
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: { xs: 2, md: 3 }, pt: 0, pb: 2.5 }}>
                <Typography sx={{ color: ink[700], lineHeight: 1.65 }}>{item.a}</Typography>
              </AccordionDetails>
            </Accordion>
          </Reveal>
        ))}
      </Box>
    </Section>
  );
}

export function FinalCta({ auth, ctaRef }) {
  return (
    <Box component="section" aria-labelledby="final-title" sx={{ px: { xs: 2, sm: 3 }, pb: { xs: 8, md: 12 } }}>
      <Reveal
        sx={{
          maxWidth: 1152,
          mx: "auto",
          borderRadius: { xs: 6, md: 8 },
          background: gradients.brand,
          color: "#fff",
          textAlign: "center",
          px: { xs: 3, md: 8 },
          py: { xs: 6, md: 10 },
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(40% 60% at 10% 0%, rgba(255,255,255,0.22) 0%, transparent 70%), radial-gradient(40% 60% at 100% 100%, rgba(20,15,46,0.35) 0%, transparent 70%)",
          }}
        />
        <Box sx={{ position: "relative" }}>
          <Typography
            component="h2"
            id="final-title"
            sx={{
              fontSize: "clamp(1.9rem, 1.2rem + 3vw, 3.25rem)",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.08,
              textWrap: "balance",
            }}
          >
            Your next application starts here
          </Typography>
          <Typography
            sx={{
              mt: 2,
              mx: "auto",
              maxWidth: 520,
              fontSize: { xs: "1.0625rem", md: "1.1875rem" },
              color: "rgba(255,255,255,0.9)",
              lineHeight: 1.55,
            }}
          >
            Sign in, and your first resume opens with your name already on it.
          </Typography>
          <Box ref={ctaRef} sx={{ mt: 4, display: "inline-grid", width: { xs: "100%", sm: "auto" } }}>
            <StartButton auth={auth} light />
          </Box>
        </Box>
      </Reveal>
    </Box>
  );
}

const footerGroups = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "#features" },
      { label: "Templates", href: "#templates" },
      { label: "Writing assistant", href: "#assistant" },
      { label: "Install the app", href: "#install" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About us", to: "/about-us" },
      { label: "Our team", to: "/our-team" },
      { label: "Blog", to: "/blogs" },
      { label: "Contact", to: "/contact-us" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy policy", to: "/privacy-policy" },
      { label: "Terms and conditions", to: "/terms-and-conditions" },
      { label: "Copyright", to: "/copyright" },
    ],
  },
];

const footerLinkSx = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 40,
  color: ink[700],
  textDecoration: "none",
  fontSize: "0.9375rem",
  "&:hover": { color: brand[700], textDecoration: "underline" },
};

export function LandingFooter() {
  return (
    <Box
      component="footer"
      sx={{
        bgcolor: neu.sunken,
        boxShadow: neu.shadow.channel,
        pt: { xs: 6, md: 8 },
        // Leave room for the sticky mobile call-to-action.
        pb: { xs: "calc(96px + env(safe-area-inset-bottom))", md: 5 },
      }}
    >
      <Container maxWidth="lg">
        <Box
          sx={{
            display: "grid",
            gap: { xs: 4, md: 6 },
            gridTemplateColumns: { xs: "1fr 1fr", md: "1.6fr 1fr 1fr 1fr" },
          }}
        >
          <Box sx={{ gridColumn: { xs: "1 / -1", md: "auto" } }}>
            <Wordmark />
            <Typography sx={{ mt: 1.5, color: ink[500], maxWidth: 300, lineHeight: 1.6, fontSize: "0.9375rem" }}>
              A resume builder that helps with the words and leaves the
              decisions to you.
            </Typography>
          </Box>
          {footerGroups.map((group) => (
            <Box component="nav" key={group.title} aria-label={group.title}>
              <Typography
                component="h2"
                sx={{
                  fontSize: "0.8125rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: ink[900],
                  mb: 1,
                }}
              >
                {group.title}
              </Typography>
              <Stack component="ul" sx={{ listStyle: "none", p: 0, m: 0 }}>
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.to ? (
                      <Box component={RouterLink} to={link.to} sx={footerLinkSx}>
                        {link.label}
                      </Box>
                    ) : (
                      <Box component="a" href={link.href} sx={footerLinkSx}>
                        {link.label}
                      </Box>
                    )}
                  </li>
                ))}
              </Stack>
            </Box>
          ))}
        </Box>
        <Typography sx={{ mt: { xs: 4, md: 6 }, pt: 3, borderTop: `1px solid ${ink[200]}`, color: ink[500], fontSize: "0.875rem" }}>
          © {new Date().getFullYear()} MakeMyForte. All rights reserved.
        </Typography>
      </Container>
    </Box>
  );
}
