import { Box, Container, Stack, Typography } from "@mui/material";
import DashboardCustomizeOutlined from "@mui/icons-material/DashboardCustomizeOutlined";
import AutoFixHighOutlined from "@mui/icons-material/AutoFixHighOutlined";
import ContentPasteGoOutlined from "@mui/icons-material/ContentPasteGoOutlined";
import ChecklistRounded from "@mui/icons-material/ChecklistRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import LinkRounded from "@mui/icons-material/LinkRounded";
import HistoryRounded from "@mui/icons-material/HistoryRounded";
import MailOutlineRounded from "@mui/icons-material/MailOutlineRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRounded from "@mui/icons-material/RadioButtonUncheckedRounded";
import PictureAsPdfOutlined from "@mui/icons-material/PictureAsPdfOutlined";
import ArticleOutlined from "@mui/icons-material/ArticleOutlined";
import PrintOutlined from "@mui/icons-material/PrintOutlined";
import { accent, brand, ink, neu } from "../../design/tokens";
import { Reveal, Section, SectionHeading } from "./primitives";

// Specific, checkable facts about the product. No user counts or ratings:
// we only state what a visitor can verify by using it.
const facts = [
  { value: "24", label: "resume layouts" },
  { value: "6", label: "regional formats" },
  { value: "3", label: "export formats" },
  { value: "50", label: "steps of undo" },
];

export function ProofStrip() {
  return (
    <Box sx={{ bgcolor: neu.sunken, boxShadow: neu.shadow.channel }}>
      <Container maxWidth="lg">
        <Box
          component="dl"
          sx={{
            m: 0,
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          }}
        >
          {facts.map((fact, index) => (
            <Box
              key={fact.label}
              sx={{
                py: { xs: 2.5, md: 3.5 },
                px: 2,
                textAlign: "center",
                borderLeft: {
                  xs: index % 2 ? `1px solid ${ink[200]}` : "none",
                  md: index ? `1px solid ${ink[200]}` : "none",
                },
                borderTop: {
                  xs: index > 1 ? `1px solid ${ink[200]}` : "none",
                  md: "none",
                },
                display: "flex",
                flexDirection: "column-reverse",
              }}
            >
              <Typography
                component="dt"
                sx={{ color: ink[500], fontSize: "0.875rem", fontWeight: 600 }}
              >
                {fact.label}
              </Typography>
              <Typography
                component="dd"
                sx={{
                  m: 0,
                  fontSize: { xs: "1.75rem", md: "2.25rem" },
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: ink[900],
                  lineHeight: 1.1,
                }}
              >
                {fact.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

const Card = ({ children, sx, delay = 0 }) => (
  <Reveal
    delay={delay}
    sx={{
      p: { xs: 2.5, md: 3.5 },
      borderRadius: 5,
      background: neu.face,
      boxShadow: neu.shadow.raised,
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      transition: "box-shadow .25s, border-color .25s",
      "@media (hover: hover)": {
        "&:hover": { boxShadow: neu.shadow.raisedLg },
      },
      ...sx,
    }}
  >
    {children}
  </Reveal>
);

const IconTile = ({ children, tone = "brand" }) => (
  <Box
    aria-hidden
    sx={{
      width: 44,
      height: 44,
      borderRadius: 3,
      display: "grid",
      placeItems: "center",
      mb: 2,
      bgcolor: tone === "mint" ? accent.mintSoft : tone === "amber" ? accent.amberSoft : brand[100],
      color: tone === "mint" ? accent.mint : tone === "amber" ? accent.amber : brand[600],
    }}
  >
    {children}
  </Box>
);

const CardTitle = ({ children }) => (
  <Typography
    component="h3"
    sx={{ fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.015em", color: ink[900] }}
  >
    {children}
  </Typography>
);

const CardText = ({ children }) => (
  <Typography sx={{ mt: 1, color: ink[500], lineHeight: 1.6, fontSize: "0.9688rem" }}>
    {children}
  </Typography>
);

const checklist = [
  ["Add your name", true],
  ["Add a valid email", true],
  ["Add a target role", true],
  ["Write a focused summary", true],
  ["Describe your experience", true],
  ["Include three relevant skills", false],
  ["Add education or training", false],
];

const CoachVisual = () => (
  <Box
    aria-hidden
    sx={{
      mt: 3,
      p: 2,
      borderRadius: 4,
      bgcolor: neu.sunken,
      boxShadow: neu.shadow.pressed,
    }}
  >
    <Stack direction="row" justifyContent="space-between" alignItems="center">
      <Typography sx={{ fontWeight: 700, fontSize: "0.875rem", color: ink[900] }}>
        Your next best step
      </Typography>
      <Typography sx={{ fontWeight: 700, fontSize: "0.8125rem", color: brand[600] }}>
        5/7 essentials
      </Typography>
    </Stack>
    <Box sx={{ mt: 1.25, height: 6, borderRadius: 99, bgcolor: ink[200] }}>
      <Box sx={{ width: "71%", height: "100%", borderRadius: 99, bgcolor: brand[600] }} />
    </Box>
    <Stack spacing={0.75} sx={{ mt: 1.75 }}>
      {checklist.map(([label, done]) => (
        <Stack key={label} direction="row" alignItems="center" spacing={1}>
          {done ? (
            <CheckCircleRounded sx={{ fontSize: 18, color: accent.mint }} />
          ) : (
            <RadioButtonUncheckedRounded sx={{ fontSize: 18, color: ink[300] }} />
          )}
          <Typography
            sx={{
              fontSize: "0.8438rem",
              color: done ? ink[500] : ink[900],
              fontWeight: done ? 500 : 700,
            }}
          >
            {label}
          </Typography>
        </Stack>
      ))}
    </Stack>
  </Box>
);

const ExportVisual = () => (
  <Stack aria-hidden spacing={1} sx={{ mt: 3 }}>
    {[
      [<PrintOutlined key="i" fontSize="small" />, "Template-faithful PDF", "Keeps the exact design"],
      [<PictureAsPdfOutlined key="i" fontSize="small" />, "Standard PDF", "Selectable text, one column"],
      [<ArticleOutlined key="i" fontSize="small" />, "Editable Word file", "Open and tweak in DOCX"],
    ].map(([icon, title, sub]) => (
      <Stack
        key={title}
        direction="row"
        alignItems="center"
        spacing={1.5}
        sx={{
          p: 1.25,
          borderRadius: 3,
          bgcolor: neu.sunken,
          boxShadow: neu.shadow.pressed,
        }}
      >
        <Box sx={{ color: brand[600], display: "grid" }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: "0.875rem", color: ink[900] }}>
            {title}
          </Typography>
          <Typography sx={{ fontSize: "0.8125rem", color: ink[500] }}>{sub}</Typography>
        </Box>
      </Stack>
    ))}
  </Stack>
);

export function FeatureBento() {
  return (
    <Section id="features" aria-labelledby="features-title">
      <SectionHeading
        id="features-title"
        eyebrow="Everything in one place"
        title="From a blank page to a finished application"
        lead="Each tool removes one thing that makes resume writing slow: starting, wording, formatting, and sending."
      />
      <Box
        sx={{
          display: "grid",
          gap: { xs: 2, md: 2.5 },
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(6, 1fr)" },
        }}
      >
        <Card sx={{ gridColumn: { md: "span 3" }, gridRow: { md: "span 2" } }}>
          <IconTile>
            <ChecklistRounded />
          </IconTile>
          <CardTitle>A coach that tells you what to do next</CardTitle>
          <CardText>
            A writing review that runs in your browser: weak openings, lines
            with no numbers, spelling slips, date gaps and more, each linked to
            the section that needs work, with one-tap fixes you can undo. Paste
            a job description to see which of its terms you already cover.
            It&rsquo;s honest about what it is: writing conventions, not a
            hiring prediction.
          </CardText>
          <CoachVisual />
        </Card>

        <Card delay={0.05} sx={{ gridColumn: { md: "span 3" } }}>
          <IconTile>
            <ContentPasteGoOutlined />
          </IconTile>
          <CardTitle>Start from the resume you already have</CardTitle>
          <CardText>
            Paste your old resume as text and it&rsquo;s sorted into sections
            for you. Review the result before anything is replaced.
          </CardText>
        </Card>

        <Card delay={0.1} sx={{ gridColumn: { md: "span 3" } }}>
          <IconTile>
            <AutoFixHighOutlined />
          </IconTile>
          <CardTitle>Sharper wording, your facts</CardTitle>
          <CardText>
            Rewrite a bullet or draft a summary in one tap. Suggestions are
            told to keep your facts and never invent numbers, and nothing
            changes until you approve it.
          </CardText>
        </Card>

        <Card delay={0.05} sx={{ gridColumn: { md: "span 2" } }}>
          <IconTile>
            <DashboardCustomizeOutlined />
          </IconTile>
          <CardTitle>24 layouts, restyled in a tap</CardTitle>
          <CardText>
            Switch layout, colour, font and text size at any time. Your
            content stays put.
          </CardText>
        </Card>

        <Card delay={0.1} sx={{ gridColumn: { md: "span 2" } }}>
          <IconTile tone="mint">
            <HistoryRounded />
          </IconTile>
          <CardTitle>You can&rsquo;t lose your work</CardTitle>
          <CardText>
            Saved automatically as you type, with undo and redo. Lose
            connection or refresh mid-edit and your changes are still there.
          </CardText>
        </Card>

        <Card delay={0.15} sx={{ gridColumn: { md: "span 2" } }}>
          <IconTile tone="amber">
            <LinkRounded />
          </IconTile>
          <CardTitle>Share a link, on your terms</CardTitle>
          <CardText>
            Publish a read-only copy and choose whether it shows your email,
            phone, location or references. Switch it off whenever you like.
          </CardText>
        </Card>

        <Card delay={0.05} sx={{ gridColumn: { md: "span 3" } }}>
          <IconTile>
            <IosShareRounded />
          </IconTile>
          <CardTitle>Export the way the employer wants it</CardTitle>
          <CardText>
            Three ways out, so you&rsquo;re covered whether they ask for a
            designed PDF, a plain one, or a Word document.
          </CardText>
          <ExportVisual />
        </Card>

        <Card delay={0.1} sx={{ gridColumn: { md: "span 3" } }}>
          <IconTile>
            <MailOutlineRounded />
          </IconTile>
          <CardTitle>More than the resume</CardTitle>
          <CardText>
            Draft the documents that travel with it, all based on what
            you&rsquo;ve already written.
          </CardText>
          <Stack
            component="ul"
            direction="row"
            flexWrap="wrap"
            useFlexGap
            spacing={1}
            sx={{ listStyle: "none", p: 0, mt: 3, mb: 0 }}
          >
            {[
              "Cover letter",
              "Interview questions",
              "Statement of purpose",
              "Visa interview practice",
              "Job search shortcuts",
              "Backup & restore",
            ].map((label) => (
              <Box
                component="li"
                key={label}
                sx={{
                  px: 1.5,
                  py: 0.9,
                  borderRadius: 99,
                  background: neu.face,
                  boxShadow: neu.shadow.raisedSm,
                  color: brand[800],
                  fontSize: "0.8438rem",
                  fontWeight: 600,
                }}
              >
                {label}
              </Box>
            ))}
          </Stack>
        </Card>
      </Box>
    </Section>
  );
}

const steps = [
  {
    title: "Sign in with Google",
    text: "One tap. Your new resume starts with your name and email already filled in.",
  },
  {
    title: "Add your story",
    text: "Paste an old resume or fill in six short sections. The coach shows what's left.",
  },
  {
    title: "Style it and send",
    text: "Pick a layout, download a PDF or Word file, or share your link.",
  },
];

// Three numbered steps with a visible finish line: people commit more readily
// to a short path they can see the end of.
export function HowItWorks() {
  return (
    <Section
      id="how-it-works"
      aria-labelledby="how-title"
      sx={{ bgcolor: neu.sunken, boxShadow: neu.shadow.channel }}
    >
      <SectionHeading
        id="how-title"
        eyebrow="How it works"
        title="Three steps from sign-in to sent"
      />
      <Box
        component="ol"
        sx={{
          listStyle: "none",
          p: 0,
          m: 0,
          display: "grid",
          gap: { xs: 0, md: 3 },
          gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
          position: "relative",
        }}
      >
        {steps.map((step, index) => (
          <Reveal
            component="li"
            key={step.title}
            delay={index * 0.1}
            sx={{
              position: "relative",
              display: "flex",
              flexDirection: { xs: "row", md: "column" },
              gap: { xs: 2, md: 2.5 },
              pb: { xs: index < steps.length - 1 ? 4 : 0, md: 0 },
            }}
          >
            {index < steps.length - 1 && (
              <Box
                aria-hidden
                sx={{
                  position: "absolute",
                  bgcolor: brand[200],
                  left: { xs: 21, md: 56 },
                  top: { xs: 48, md: 21 },
                  bottom: { xs: 4, md: "auto" },
                  right: { xs: "auto", md: -24 },
                  width: { xs: 2, md: "auto" },
                  height: { md: 2 },
                }}
              />
            )}
            <Box
              sx={{
                width: 44,
                height: 44,
                flexShrink: 0,
                borderRadius: "50%",
                bgcolor: brand[600],
                color: "#fff",
                fontWeight: 800,
                display: "grid",
                placeItems: "center",
                position: "relative",
                zIndex: 1,
              }}
            >
              {index + 1}
            </Box>
            <Box>
              <Typography
                component="h3"
                sx={{ fontSize: "1.25rem", fontWeight: 700, color: ink[900], pt: { xs: 0.75, md: 0 } }}
              >
                {step.title}
              </Typography>
              <Typography sx={{ mt: 0.75, color: ink[500], lineHeight: 1.6, maxWidth: 320 }}>
                {step.text}
              </Typography>
            </Box>
          </Reveal>
        ))}
      </Box>
    </Section>
  );
}
