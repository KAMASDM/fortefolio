import { Component, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  IconButton,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import {
  Description,
  Article,
  Brush,
  Work,
  BusinessCenter,
  AccountBalance,
  Timeline,
  Palette as ElegantIcon,
  CheckCircleRounded,
  ChevronLeftRounded,
  ChevronRightRounded,
  CloseRounded,
  GridViewRounded,
  SearchRounded,
} from "@mui/icons-material";
import { neuSet } from "../../../design/neumorphic";

// Order matches constants.TEMPLATES, which is how a card maps to a template.
const templateOptions = [
  {
    label: "Modern",
    subtitle: "Clean and balanced",
    icon: <Description fontSize="small" />,
    category: "Core",
  },
  {
    label: "Modern Neo",
    subtitle: "Bold gradient header",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Slate",
    subtitle: "Corporate dark accents",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Aurora",
    subtitle: "Vibrant high-contrast",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Metro",
    subtitle: "Sharp tech style",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Zen",
    subtitle: "Calm clean layout",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Nova",
    subtitle: "Warm energetic tone",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Edge",
    subtitle: "Angular premium style",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Prism",
    subtitle: "Fresh cyan palette",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Summit",
    subtitle: "Executive blue tone",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Modern Flow",
    subtitle: "Smooth rounded layout",
    icon: <Description fontSize="small" />,
    category: "Modern+",
  },
  {
    label: "Minimal",
    subtitle: "Simple and ATS-friendly",
    icon: <Article fontSize="small" />,
    category: "Core",
  },
  {
    label: "Creative",
    subtitle: "Bold visual style",
    icon: <Brush fontSize="small" />,
    category: "Core",
  },
  {
    label: "Professional",
    subtitle: "Traditional recruiter format",
    icon: <Work fontSize="small" />,
    category: "Professional",
  },
  {
    label: "Executive",
    subtitle: "Leadership-focused",
    icon: <BusinessCenter fontSize="small" />,
    category: "Professional",
  },
  {
    label: "Classic",
    subtitle: "Elegant and formal",
    icon: <AccountBalance fontSize="small" />,
    category: "Professional",
  },
  {
    label: "Timeline",
    subtitle: "Career progression emphasis",
    icon: <Timeline fontSize="small" />,
    category: "Professional",
  },
  {
    label: "Sidebar",
    subtitle: "Split layout",
    icon: <ElegantIcon fontSize="small" />,
    category: "Professional",
  },
  {
    label: "Canada",
    subtitle: "Regional standard",
    icon: (
      <img
        src="https://flagcdn.com/ca.svg"
        alt="Canada Flag"
        width="22"
        height="15"
        style={{ borderRadius: "2px" }}
      />
    ),
    category: "Regional",
  },
  {
    label: "Europass",
    subtitle: "EU CV format",
    icon: <ElegantIcon fontSize="small" />,
    category: "Regional",
  },
  {
    label: "Europe",
    subtitle: "European market",
    icon: (
      <img
        src="https://flagcdn.com/eu.svg"
        alt="Europe Flag"
        width="22"
        height="15"
        style={{ borderRadius: "2px" }}
      />
    ),
    category: "Regional",
  },
  {
    label: "Australia",
    subtitle: "ANZ style",
    icon: (
      <img
        src="https://flagcdn.com/au.svg"
        alt="Australia Flag"
        width="22"
        height="15"
        style={{ borderRadius: "2px" }}
      />
    ),
    category: "Regional",
  },
  {
    label: "USA",
    subtitle: "US hiring preference",
    icon: (
      <img
        src="https://flagcdn.com/us.svg"
        alt="USA Flag"
        width="22"
        height="15"
        style={{ borderRadius: "2px" }}
      />
    ),
    category: "Regional",
  },
  {
    label: "India",
    subtitle: "Indian job market",
    icon: (
      <img
        src="https://flagcdn.com/in.svg"
        alt="India Flag"
        width="22"
        height="15"
        style={{ borderRadius: "2px" }}
      />
    ),
    category: "Regional",
  },
];

const CATEGORIES = ["All", "Core", "Modern+", "Professional", "Regional"];
// Templates are laid out for an A4 page at 96 dpi.
const PAGE_WIDTH = 794;

class ThumbnailBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * A live, scaled-down render of the user's own resume in one template.
 * It mounts only once scrolled into view, so opening the gallery stays fast.
 */
function TemplateThumbnail({ render, fallback }) {
  const frame = useRef(null);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(
    typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const node = frame.current;
    if (!node) return undefined;
    setWidth(node.clientWidth);
    const resize =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    resize?.observe(node);
    const seen =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              if (entries.some((entry) => entry.isIntersecting)) {
                setVisible(true);
                seen.disconnect();
              }
            },
            { rootMargin: "300px" },
          );
    seen?.observe(node);
    return () => {
      resize?.disconnect();
      seen?.disconnect();
    };
  }, []);

  const centred = (
    <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#6B6485" }}>
      {fallback}
    </Box>
  );

  return (
    <Box
      ref={frame}
      sx={{
        position: "relative",
        width: "100%",
        aspectRatio: "4 / 5",
        overflow: "hidden",
        borderRadius: "12px",
        bgcolor: "#fff",
        boxShadow: "0 1px 3px rgba(20, 15, 46, 0.18)",
      }}
    >
      {visible && width > 0 && render ? (
        <ThumbnailBoundary fallback={centred}>
          <Box
            aria-hidden
            inert=""
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              width: PAGE_WIDTH,
              transform: `scale(${width / PAGE_WIDTH})`,
              transformOrigin: "top left",
              pointerEvents: "none",
              userSelect: "none",
            }}
          >
            {render()}
          </Box>
        </ThumbnailBoundary>
      ) : render ? (
        <Skeleton variant="rectangular" width="100%" height="100%" />
      ) : (
        centred
      )}
      {/* Fades the cut-off edge so the crop reads as intentional. */}
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 28,
          background: "linear-gradient(to bottom, rgba(255,255,255,0), #fff)",
        }}
      />
    </Box>
  );
}

function TemplateCard({ option, selected, onSelect, render, n }) {
  return (
    <ButtonBase
      // A div with a button role: the live preview inside contains the
      // template's own (hidden) buttons, which cannot nest in a <button>.
      component="div"
      aria-pressed={selected}
      aria-label={`Use ${option.label} template`}
      onClick={onSelect}
      sx={{
        display: "block",
        textAlign: "left",
        p: 1.25,
        borderRadius: "22px",
        bgcolor: selected ? n.sunken : "background.paper",
        boxShadow: selected ? n.shadow.pressed : n.shadow.raisedSm,
        // The outline carries the selection, not shadow alone.
        outline: selected ? `2px solid ${n.primary}` : "2px solid transparent",
        outlineOffset: -2,
        transition: "box-shadow .2s ease, transform .2s ease",
        "@media (hover: hover)": {
          "&:hover": selected
            ? {}
            : { boxShadow: n.shadow.raised, transform: "translateY(-3px)" },
        },
        "&.Mui-focusVisible": { outline: `3px solid ${n.primary}` },
      }}
    >
      <Box sx={{ position: "relative" }}>
        <TemplateThumbnail render={render} fallback={option.icon} />
        {selected && (
          <Box
            sx={{
              position: "absolute",
              top: 8,
              right: 8,
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              pl: 0.5,
              pr: 1,
              py: 0.25,
              borderRadius: 999,
              bgcolor: n.primary,
              color: "#fff",
              fontSize: "0.72rem",
              fontWeight: 700,
              boxShadow: "0 4px 10px rgba(20, 15, 46, 0.3)",
            }}
          >
            <CheckCircleRounded sx={{ fontSize: 16 }} />
            In use
          </Box>
        )}
      </Box>
      <Stack direction="row" alignItems="center" gap={1} sx={{ mt: 1.25, px: 0.5 }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography noWrap sx={{ fontWeight: 700, fontSize: "0.95rem", lineHeight: 1.25 }}>
            {option.label}
          </Typography>
          <Typography noWrap variant="body2" color="text.secondary" sx={{ fontSize: "0.8rem" }}>
            {option.subtitle}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", color: "text.secondary", flexShrink: 0 }}>
          {option.icon}
        </Box>
      </Stack>
    </ButtonBase>
  );
}

export const TemplateSelector = ({
  activeTab,
  handleTemplateChange,
  isMobile,
  renderThumbnail,
}) => {
  const theme = useTheme();
  const n = neuSet(theme.palette.mode);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const current = templateOptions[activeTab] || templateOptions[0];
  const total = templateOptions.length;

  const counts = useMemo(
    () =>
      Object.fromEntries(
        CATEGORIES.map((name) => [
          name,
          name === "All"
            ? total
            : templateOptions.filter((option) => option.category === name).length,
        ]),
      ),
    [total],
  );
  const query = search.trim().toLowerCase();
  const results = templateOptions
    .map((option, index) => ({ option, index }))
    .filter(
      ({ option }) =>
        (category === "All" || option.category === category) &&
        (!query ||
          `${option.label} ${option.subtitle} ${option.category}`
            .toLowerCase()
            .includes(query)),
    );

  const select = (event, index) => handleTemplateChange(event, index);
  const step = (event, direction) =>
    select(event, (activeTab + direction + total) % total);
  const close = () => {
    setOpen(false);
    setSearch("");
    setCategory("All");
  };

  const pill = (selected) => ({
    px: 1.75,
    py: 0.9,
    borderRadius: 999,
    fontFamily: "inherit",
    fontSize: "0.85rem",
    fontWeight: 700,
    whiteSpace: "nowrap",
    color: selected ? n.primary : "text.secondary",
    bgcolor: selected ? "background.paper" : "transparent",
    boxShadow: selected ? n.shadow.raisedSm : "none",
  });

  return (
    <Box sx={{ mb: 2 }}>
      <Typography
        variant="caption"
        sx={{ fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "text.secondary" }}
      >
        Template
      </Typography>
      <Stack
        direction="row"
        alignItems="center"
        gap={1.25}
        sx={{
          mt: 1,
          p: 1.25,
          borderRadius: "20px",
          bgcolor: n.sunken,
          boxShadow: n.shadow.pressed,
        }}
      >
        <Box
          sx={{
            width: 44,
            height: 44,
            flexShrink: 0,
            display: "grid",
            placeItems: "center",
            borderRadius: "14px",
            bgcolor: "background.paper",
            boxShadow: n.shadow.raisedSm,
            color: n.primary,
          }}
        >
          {current.icon}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }} aria-live="polite">
          <Typography noWrap sx={{ fontWeight: 700, lineHeight: 1.25 }}>
            {current.label}
          </Typography>
          <Typography noWrap variant="body2" color="text.secondary" sx={{ fontSize: "0.8rem" }}>
            {activeTab + 1} of {total}
          </Typography>
        </Box>
        <Tooltip title="Previous template">
          <IconButton size="small" aria-label="Previous template" onClick={(e) => step(e, -1)}>
            <ChevronLeftRounded />
          </IconButton>
        </Tooltip>
        <Tooltip title="Next template">
          <IconButton size="small" aria-label="Next template" onClick={(e) => step(e, 1)}>
            <ChevronRightRounded />
          </IconButton>
        </Tooltip>
      </Stack>
      <Button
        fullWidth
        variant="contained"
        startIcon={<GridViewRounded />}
        onClick={() => setOpen(true)}
        sx={{ mt: 1.5 }}
      >
        Browse all {total} templates
      </Button>

      <Dialog
        open={open}
        onClose={close}
        fullScreen={isMobile}
        fullWidth
        maxWidth="lg"
        aria-labelledby="template-gallery-title"
        PaperProps={{
          sx: {
            display: "flex",
            flexDirection: "column",
            height: isMobile ? "100%" : "min(880px, calc(100% - 48px))",
            borderRadius: isMobile ? 0 : undefined,
            overflow: "hidden",
          },
        }}
      >
        <Box sx={{ px: { xs: 2, sm: 3 }, pt: { xs: "calc(16px + env(safe-area-inset-top))", sm: 3 }, pb: 2 }}>
          <Stack direction="row" alignItems="flex-start" justifyContent="space-between" gap={2}>
            <Box>
              <Typography id="template-gallery-title" variant="h5" component="h2" sx={{ fontWeight: 800 }}>
                Choose a template
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {renderThumbnail
                  ? "Each preview shows your own resume. Pick one to apply it; your content stays the same."
                  : "Pick a layout to apply it; your content stays the same."}
              </Typography>
            </Box>
            <IconButton aria-label="Close template gallery" onClick={close} sx={{ mt: -0.5, mr: -1 }}>
              <CloseRounded />
            </IconButton>
          </Stack>

          <Stack direction={{ xs: "column", md: "row" }} gap={1.5} sx={{ mt: 2 }} alignItems={{ md: "center" }}>
            <TextField
              size="small"
              label="Find a template"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ width: { xs: "100%", md: 280 }, flexShrink: 0 }}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    {search ? (
                      <IconButton size="small" edge="end" aria-label="Clear search" onClick={() => setSearch("")}>
                        <CloseRounded fontSize="small" />
                      </IconButton>
                    ) : (
                      <SearchRounded fontSize="small" />
                    )}
                  </InputAdornment>
                ),
              }}
            />
            <Box
              role="group"
              aria-label="Filter by type"
              sx={{
                display: "flex",
                gap: 0.5,
                p: 0.5,
                borderRadius: 999,
                bgcolor: n.sunken,
                boxShadow: n.shadow.pressed,
                overflowX: "auto",
                scrollbarWidth: "none",
                "&::-webkit-scrollbar": { display: "none" },
              }}
            >
              {CATEGORIES.map((name) => (
                <ButtonBase
                  key={name}
                  aria-pressed={category === name}
                  onClick={() => setCategory(name)}
                  sx={pill(category === name)}
                >
                  {name}
                  <Box component="span" sx={{ ml: 0.75, opacity: 0.7, fontWeight: 600 }}>
                    {counts[name]}
                  </Box>
                </ButtonBase>
              ))}
            </Box>
          </Stack>
        </Box>

        <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", px: { xs: 2, sm: 3 }, pt: 1, pb: 3 }}>
          {results.length === 0 ? (
            <Box sx={{ textAlign: "center", py: 8 }}>
              <Typography sx={{ fontWeight: 700 }}>No templates match “{search.trim()}”</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Try a different word, or look through every layout.
              </Typography>
              <Button
                variant="outlined"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
              >
                Show all templates
              </Button>
            </Box>
          ) : (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, minmax(0, 1fr))",
                  sm: "repeat(3, minmax(0, 1fr))",
                  md: "repeat(4, minmax(0, 1fr))",
                  lg: "repeat(5, minmax(0, 1fr))",
                },
                gap: { xs: 1.75, sm: 2.5 },
              }}
            >
              {results.map(({ option, index }) => (
                <TemplateCard
                  key={option.label}
                  option={option}
                  selected={activeTab === index}
                  onSelect={(event) => select(event, index)}
                  render={renderThumbnail ? () => renderThumbnail(index) : null}
                  n={n}
                />
              ))}
            </Box>
          )}
        </Box>

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={2}
          sx={{
            px: { xs: 2, sm: 3 },
            pt: 1.5,
            pb: { xs: "calc(12px + env(safe-area-inset-bottom))", sm: 2 },
            borderTop: `1px solid ${n.hairline}`,
          }}
        >
          <Typography variant="body2" color="text.secondary" noWrap role="status">
            In use: <Box component="span" sx={{ fontWeight: 700, color: "text.primary" }}>{current.label}</Box>
          </Typography>
          <Button variant="contained" onClick={close} sx={{ px: 4, flexShrink: 0 }}>
            Done
          </Button>
        </Stack>
      </Dialog>
    </Box>
  );
};
