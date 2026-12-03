import { useMemo, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Chip,
  CircularProgress,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import AutoFixHighRounded from "@mui/icons-material/AutoFixHighRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import {
  analyzeResume,
  applyFix,
  applyQuickFixes,
} from "../../services/resumeCoach";
import { accent, brand, ink } from "../../design/tokens";
import { track } from "../../services/usage";

const STORAGE_KEY = "resumeCoach.ignored";
const PAGE_SIZE = 6;

const SEVERITY = {
  high: { label: "Important", color: accent.coral, text: "#B4232A" },
  medium: { label: "Recommended", color: accent.amber, text: accent.amber },
  low: { label: "Polish", color: brand[400], text: brand[700] },
};

const readIgnored = () => {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
};
const writeIgnored = (ids) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-300)));
  } catch {
    // Private browsing or a full quota: ignoring still works for this visit.
  }
};

const scoreColor = (score) =>
  score >= 72 ? accent.mint : score >= 50 ? accent.amber : "#B4232A";

function Finding({ finding, onApply, onEdit, onIgnore }) {
  const severity = SEVERITY[finding.severity];
  const fix = finding.fix;
  return (
    <Box
      component="li"
      sx={{
        listStyle: "none",
        p: { xs: 1.5, sm: 2 },
        borderRadius: 2,
        border: "1px solid",
        borderColor: "divider",
        borderLeft: `4px solid ${severity.color}`,
        bgcolor: "background.paper",
      }}
    >
      <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 0.5 }}>
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, color: severity.text, letterSpacing: 0.3 }}
        >
          {severity.label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {finding.where}
        </Typography>
      </Stack>
      <Typography sx={{ fontWeight: 600, lineHeight: 1.35 }}>{finding.title}</Typography>
      {finding.excerpt && (
        <Typography
          variant="body2"
          sx={{
            mt: 1,
            px: 1.25,
            py: 0.75,
            borderRadius: 1,
            bgcolor: "action.hover",
            fontStyle: "italic",
            overflowWrap: "anywhere",
          }}
        >
          {finding.excerpt}
        </Typography>
      )}
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {finding.detail}
      </Typography>
      {finding.tips?.length > 0 && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            {finding.tipsLabel}
          </Typography>
          <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 0.5 }}>
            {finding.tips.map((tip) => (
              <Chip key={tip} size="small" variant="outlined" label={tip} />
            ))}
          </Stack>
        </Box>
      )}
      {fix?.after !== undefined && (
        <Box
          sx={{
            mt: 1.25,
            px: 1.25,
            py: 0.75,
            borderRadius: 1,
            border: "1px dashed",
            borderColor: accent.mint,
            bgcolor: accent.mintSoft,
            color: ink[900],
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 700, color: accent.mint }}>
            Suggested
          </Typography>
          <Typography variant="body2" sx={{ overflowWrap: "anywhere" }}>
            {fix.after}
          </Typography>
        </Box>
      )}
      <Stack direction="row" flexWrap="wrap" gap={0.5} sx={{ mt: 1.25, ml: -0.5 }}>
        {fix && (
          <Button
            size="small"
            variant="contained"
            onClick={() => onApply(finding)}
            sx={{ ml: 0.5 }}
          >
            {fix.label}
          </Button>
        )}
        <Button size="small" onClick={() => onEdit(finding.section)}>
          Go to section
        </Button>
        <Button
          size="small"
          color="inherit"
          onClick={() => onIgnore(finding.id)}
          sx={{ color: "text.secondary" }}
          aria-label={`Ignore: ${finding.title}`}
        >
          Ignore
        </Button>
      </Stack>
    </Box>
  );
}

export default function ResumeCoachPanel({ resumeData, onUpdate, onSection }) {
  const [ignored, setIgnored] = useState(readIgnored);
  const [category, setCategory] = useState("all");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [notice, setNotice] = useState("");
  const review = useMemo(
    () => analyzeResume(resumeData, { ignored }),
    [resumeData, ignored],
  );
  const visible =
    category === "all"
      ? review.findings
      : review.findings.filter((finding) => finding.category === category);
  const { stats } = review;

  const changeIgnored = (next) => {
    setIgnored(next);
    writeIgnored(next);
  };
  const apply = (finding) => {
    const result = applyFix(resumeData, finding);
    if (!result) {
      setNotice("That text has changed, so the suggestion no longer applies.");
      return;
    }
    track("coach_fix_applied");
    onUpdate(result.section, result.value, `coach-${Date.now()}`);
    setNotice("Change applied. Use Undo if you want the original back.");
  };
  const applyAll = () => {
    const result = applyQuickFixes(resumeData, { ignored });
    // One group, so a single Undo reverts the whole batch.
    const group = `coach-${Date.now()}`;
    if (result.applied) track("coach_fix_applied");
    result.sections.forEach((section) =>
      onUpdate(section, result.data[section], group),
    );
    setNotice(
      `${result.applied} quick ${result.applied === 1 ? "fix" : "fixes"} applied. Use Undo to step back.`,
    );
  };
  const selectCategory = (id) => {
    setCategory((current) => (current === id ? "all" : id));
    setLimit(PAGE_SIZE);
  };

  return (
    <Box sx={{ mt: 3 }} data-testid="resume-coach-review">
      <Typography variant="h6" gutterBottom>
        Writing review
      </Typography>
      <Stack direction="row" alignItems="center" gap={2} sx={{ mb: 2 }}>
        <Box sx={{ position: "relative", display: "inline-flex", flexShrink: 0 }}>
          <CircularProgress
            variant="determinate"
            value={100}
            size={72}
            thickness={4}
            sx={{ color: "action.hover", position: "absolute" }}
          />
          <CircularProgress
            variant="determinate"
            value={review.score}
            size={72}
            thickness={4}
            sx={{ color: scoreColor(review.score) }}
            aria-label={`Writing score ${review.score} out of 100`}
          />
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              display: "grid",
              placeItems: "center",
              fontWeight: 800,
              fontSize: "1.25rem",
            }}
            aria-hidden
          >
            {review.score}
          </Box>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700 }}>{review.grade}</Typography>
          <Typography variant="body2" color="text.secondary">
            {review.findings.length === 0
              ? "No suggestions from these checks."
              : `${review.findings.length} ${review.findings.length === 1 ? "suggestion" : "suggestions"}, most important first.`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Checked in your browser against common resume-writing conventions.
            Not an ATS score or a hiring prediction.
          </Typography>
        </Box>
      </Stack>

      {stats.bullets > 0 && (
        <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 2 }}>
          <Chip
            size="small"
            variant="outlined"
            label={`${stats.quantified} of ${stats.bullets} lines include a number`}
          />
          <Chip
            size="small"
            variant="outlined"
            label={`${stats.actionOpeners} of ${stats.bullets} open with an action verb`}
          />
          <Chip size="small" variant="outlined" label={`About ${stats.words} words`} />
        </Stack>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", sm: "1fr 1fr 1fr" },
          gap: 1,
          mb: 2,
        }}
        role="group"
        aria-label="Filter suggestions by area"
      >
        {review.categories.map((item) => {
          const selected = category === item.id;
          return (
            <ButtonBase
              key={item.id}
              onClick={() => selectCategory(item.id)}
              aria-pressed={selected}
              sx={{
                display: "block",
                textAlign: "left",
                p: 1,
                borderRadius: 1.5,
                border: "1px solid",
                borderColor: selected ? "primary.main" : "divider",
                bgcolor: selected ? "action.selected" : "transparent",
              }}
            >
              <Stack direction="row" justifyContent="space-between" gap={1}>
                <Typography variant="caption" sx={{ fontWeight: 600 }} noWrap>
                  {item.label}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {item.count || <CheckCircleRounded sx={{ fontSize: 14, color: accent.mint, verticalAlign: "middle" }} />}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={item.score}
                aria-label={`${item.label} ${item.score} out of 100`}
                sx={{
                  mt: 0.75,
                  height: 4,
                  borderRadius: 2,
                  bgcolor: "action.hover",
                  "& .MuiLinearProgress-bar": { bgcolor: scoreColor(item.score) },
                }}
              />
            </ButtonBase>
          );
        })}
      </Box>

      {stats.quickFixes > 0 && (
        <Button
          fullWidth
          variant="outlined"
          startIcon={<AutoFixHighRounded />}
          onClick={applyAll}
          sx={{ mb: 2 }}
        >
          Apply {stats.quickFixes} quick {stats.quickFixes === 1 ? "fix" : "fixes"} (spelling,
          spacing, capitals)
        </Button>
      )}

      <Typography
        role="status"
        aria-live="polite"
        variant="body2"
        sx={{ color: accent.mint, fontWeight: 600, minHeight: notice ? "auto" : 0, mb: notice ? 1.5 : 0 }}
      >
        {notice}
      </Typography>

      {visible.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {review.findings.length === 0
            ? "Nothing to flag. Read it aloud once and ask someone you trust to proofread before you send it."
            : "No suggestions in this area."}
        </Typography>
      ) : (
        <Stack component="ul" gap={1.25} sx={{ p: 0, m: 0 }}>
          {visible.slice(0, limit).map((finding) => (
            <Finding
              key={finding.id}
              finding={finding}
              onApply={apply}
              onEdit={onSection}
              onIgnore={(id) => changeIgnored([...ignored, id])}
            />
          ))}
        </Stack>
      )}

      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
        {visible.length > limit && (
          <Button size="small" onClick={() => setLimit(visible.length)}>
            Show all {visible.length} suggestions
          </Button>
        )}
        {limit > PAGE_SIZE && visible.length > PAGE_SIZE && (
          <Button size="small" onClick={() => setLimit(PAGE_SIZE)}>
            Show fewer
          </Button>
        )}
        {review.ignoredCount > 0 && (
          <Button
            size="small"
            color="inherit"
            onClick={() =>
              changeIgnored(ignored.filter((id) => !review.ignoredIds.includes(id)))
            }
          >
            Restore {review.ignoredCount} ignored
          </Button>
        )}
      </Stack>
    </Box>
  );
}
