import { Alert, Avatar, Box, Button, Skeleton, Typography } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { gradients, ink, neu } from "../../design/tokens";
import { nightRaised } from "../../design/neumorphic";
import { initialOf } from "./adminUtils";

/** A raised panel on the light sheet, with an optional heading row. */
export const Card = ({ title, subtitle, action, children, sx, headingId, ...rest }) => (
  <Box
    component="section"
    aria-labelledby={title && headingId ? headingId : undefined}
    {...rest}
    sx={{
      minWidth: 0,
      p: { xs: 2, sm: 3 },
      borderRadius: { xs: "24px", sm: "28px" },
      background: neu.face,
      boxShadow: neu.shadow.raised,
      ...sx,
    }}
  >
    {(title || action) && (
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1.5,
          mb: 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography id={headingId} component="h3" sx={{ fontWeight: 700, fontSize: "1.0625rem", color: ink[900] }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ color: ink[500], mt: 0.25 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {action}
      </Box>
    )}
    {children}
  </Box>
);

/** A number with a label, cut into the light surface. */
export const StatCard = ({ label, value, hint, icon }) => (
  <Box
    sx={{
      minWidth: 0,
      p: 2,
      display: "flex",
      alignItems: "center",
      gap: 1.5,
      borderRadius: "22px",
      background: neu.face,
      boxShadow: neu.shadow.raisedSm,
    }}
  >
    {icon && (
      <Box
        aria-hidden
        sx={{
          width: 44,
          height: 44,
          flexShrink: 0,
          display: "grid",
          placeItems: "center",
          borderRadius: "15px",
          background: neu.sunken,
          boxShadow: neu.shadow.pressed,
          color: "primary.main",
        }}
      >
        {icon}
      </Box>
    )}
    <Box sx={{ minWidth: 0 }}>
      <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: ink[500], lineHeight: 1.3 }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: "1.5rem", fontWeight: 800, color: ink[900], lineHeight: 1.2 }}>
        {value}
      </Typography>
      {hint && (
        <Typography sx={{ fontSize: "0.75rem", color: ink[500], lineHeight: 1.3 }}>{hint}</Typography>
      )}
    </Box>
  </Box>
);

/** A headline number on the indigo panel. */
export const NightStat = ({ label, value, hint, loading }) => (
  <Box
    sx={{
      minWidth: 0,
      p: { xs: 1.75, sm: 2.25 },
      borderRadius: { xs: "22px", sm: "26px" },
      ...nightRaised,
      boxShadow: `${neu.night.shadow.raised}, inset 0 1px 0 rgba(191, 173, 255, 0.3)`,
    }}
  >
    <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, color: neu.night.soft, lineHeight: 1.3 }}>
      {label}
    </Typography>
    <Typography
      sx={{ fontSize: { xs: "1.625rem", sm: "2rem" }, fontWeight: 800, color: "#fff", lineHeight: 1.15, mt: 0.25 }}
    >
      {loading ? <Skeleton width={56} sx={{ bgcolor: "rgba(255,255,255,0.14)" }} /> : value}
    </Typography>
    <Typography sx={{ fontSize: "0.75rem", color: neu.night.muted, lineHeight: 1.3, minHeight: "1.3em" }}>
      {loading ? "" : hint}
    </Typography>
  </Box>
);

export const ErrorNotice = ({ message, onRetry, sx }) => (
  <Alert
    severity="error"
    sx={{ alignItems: "center", ...sx }}
    action={
      onRetry && (
        <Button color="inherit" size="small" onClick={() => onRetry()}>
          Try again
        </Button>
      )
    }
  >
    {message}
  </Alert>
);

export const EmptyNotice = ({ icon, title, children, action }) => (
  <Box sx={{ textAlign: "center", py: { xs: 4, sm: 6 }, px: 2 }}>
    {icon && (
      <Box
        aria-hidden
        sx={{
          width: 64,
          height: 64,
          mx: "auto",
          mb: 2,
          display: "grid",
          placeItems: "center",
          borderRadius: "22px",
          background: neu.sunken,
          boxShadow: neu.shadow.pressed,
          color: "primary.main",
        }}
      >
        {icon}
      </Box>
    )}
    <Typography component="p" sx={{ fontWeight: 700, fontSize: "1.0625rem", color: ink[900] }}>
      {title}
    </Typography>
    {children && (
      <Typography variant="body2" sx={{ color: ink[500], mt: 0.5, maxWidth: 460, mx: "auto" }}>
        {children}
      </Typography>
    )}
    {action && <Box sx={{ mt: 2 }}>{action}</Box>}
  </Box>
);

export const LoadingRows = ({ rows = 4, height = 56, label = "Loading" }) => (
  <Box role="status" aria-label={label} sx={{ display: "grid", gap: 1.5 }}>
    {Array.from({ length: rows }, (_, index) => (
      <Skeleton key={index} variant="rounded" height={height} sx={{ borderRadius: "18px" }} />
    ))}
  </Box>
);

export const UserAvatar = ({ user, size = 40 }) => (
  <Avatar
    src={user?.photo || undefined}
    alt=""
    imgProps={{ referrerPolicy: "no-referrer" }}
    sx={{
      width: size,
      height: size,
      fontSize: size * 0.42,
      fontWeight: 700,
      color: "#fff",
      background: gradients.brand,
      boxShadow: neu.shadow.raisedSm,
    }}
  >
    {initialOf(user)}
  </Avatar>
);

/** A small status label with enough contrast to read on the light surface. */
const TONES = {
  neutral: { color: ink[700], background: neu.sunken, border: neu.border },
  brand: { color: "#4326A8", background: "#E4DCFF", border: "#6D4AEC" },
  good: { color: "#065443", background: "#D5F1E6", border: "#0B7A62" },
  warn: { color: "#7A3606", background: "#FBE9CC", border: "#98450A" },
  bad: { color: "#9B1C1C", background: "#FBDADA", border: "#C62828" },
};
export const StatusChip = ({ tone = "neutral", children }) => {
  const t = TONES[tone] || TONES.neutral;
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        px: 1,
        py: "2px",
        borderRadius: "8px",
        fontSize: "0.75rem",
        fontWeight: 700,
        lineHeight: 1.5,
        whiteSpace: "nowrap",
        color: t.color,
        backgroundColor: t.background,
        border: `1px solid ${t.border}`,
      }}
    >
      {children}
    </Box>
  );
};

/** Section switcher for wider screens: raised pills, the current one pressed in. */
export const PillNav = ({ items, current, label }) => (
  <Box
    component="nav"
    aria-label={label}
    sx={{
      display: "flex",
      flexWrap: "wrap",
      gap: 1,
      p: 0.75,
      borderRadius: "22px",
      background: neu.sunken,
      boxShadow: neu.shadow.pressed,
      width: "fit-content",
      maxWidth: "100%",
    }}
  >
    {items.map((item) => {
      const selected = item.key === current;
      return (
        <Box
          key={item.key}
          component={RouterLink}
          to={item.path}
          aria-current={selected ? "page" : undefined}
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 1,
            minHeight: 44,
            px: 2,
            borderRadius: "16px",
            fontWeight: selected ? 700 : 600,
            fontSize: "0.9375rem",
            textDecoration: "none",
            color: selected ? "primary.dark" : ink[700],
            background: selected ? neu.face : "transparent",
            boxShadow: selected ? neu.shadow.raisedSm : "none",
            // Selection is never shown by shadow alone.
            outline: selected ? "2px solid" : "2px solid transparent",
            outlineColor: selected ? "primary.main" : "transparent",
            outlineOffset: -2,
            transition: "background .2s ease, color .2s ease",
            "&:hover": { color: "primary.dark" },
            "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 },
            "& svg": { fontSize: 20 },
          }}
        >
          {item.icon}
          {item.label}
        </Box>
      );
    })}
  </Box>
);
