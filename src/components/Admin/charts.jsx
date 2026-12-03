// Small hand-rolled charts for the admin panel. Each is a single series in
// the brand colour, with a hover read-out and a visually hidden table so the
// numbers are available to screen readers.

import { useId, useState } from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import { brand, ink, neu } from "../../design/tokens";
import { visuallyHidden } from "./adminUtils";

const SERIES = brand[500];
const axisText = { fontSize: "0.75rem", color: ink[500], lineHeight: 1.2 };

const DataTable = ({ caption, columns, rows }) => (
  // A table ignores height and overflow, so the hiding goes on a wrapper.
  <Box sx={visuallyHidden}>
    <table>
    <caption>{caption}</caption>
    <thead>
      <tr>
        {columns.map((column) => (
          <th key={column} scope="col">
            {column}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row) => (
        <tr key={row[0]}>
          <th scope="row">{row[0]}</th>
          <td>{row[1]}</td>
        </tr>
      ))}
    </tbody>
    </table>
  </Box>
);

const XAxis = ({ labels }) => (
  <Box aria-hidden sx={{ display: "flex", justifyContent: "space-between", mt: 0.75, ...axisText }}>
    {labels.map((label, index) => (
      <span key={`${label}-${index}`}>{label}</span>
    ))}
  </Box>
);

const pickLabels = (data) => {
  if (data.length <= 3) return data.map((point) => point.label);
  return [data[0].label, data[Math.floor(data.length / 2)].label, data[data.length - 1].label];
};

const Frame = ({ max, height, children }) => (
  <Box sx={{ display: "flex", gap: 1 }}>
    <Box
      aria-hidden
      sx={{
        height,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        textAlign: "right",
        minWidth: 20,
        ...axisText,
      }}
    >
      <span>{max.toLocaleString()}</span>
      <span>0</span>
    </Box>
    <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
  </Box>
);

/**
 * Vertical bars. `data` is [{ label, value }]; `unit` names what is counted
 * ("sign-ups"), used in the hover read-out and the table.
 */
export const BarChart = ({ data, unit, caption, height = 150 }) => {
  const max = Math.max(1, ...data.map((point) => point.value));
  return (
    <Box>
      <Frame max={max} height={height}>
        <Box
          aria-hidden
          sx={{
            height,
            display: "flex",
            alignItems: "stretch",
            borderBottom: `1px solid ${neu.border}`,
            backgroundImage: `linear-gradient(${neu.hairline}, ${neu.hairline})`,
            backgroundSize: "100% 1px",
            backgroundRepeat: "no-repeat",
            backgroundPosition: "0 0",
          }}
        >
          {data.map((point, index) => (
            <Tooltip
              key={`${point.label}-${index}`}
              title={`${point.label}: ${point.value.toLocaleString()} ${unit}`}
              placement="top"
              disableInteractive
            >
              <Box
                sx={{
                  flex: "1 1 0",
                  minWidth: 0,
                  display: "flex",
                  alignItems: "flex-end",
                  justifyContent: "center",
                  px: "1px",
                  "&:hover > div": { backgroundColor: brand[700] },
                }}
              >
                <Box
                  sx={{
                    width: "100%",
                    maxWidth: 22,
                    height: `${(point.value / max) * 100}%`,
                    minHeight: point.value > 0 ? 3 : 0,
                    borderRadius: "4px 4px 0 0",
                    backgroundColor: SERIES,
                    transition: "background-color .15s ease",
                  }}
                />
              </Box>
            </Tooltip>
          ))}
        </Box>
        <XAxis labels={pickLabels(data)} />
      </Frame>
      <DataTable
        caption={caption}
        columns={["When", unit]}
        rows={data.map((point) => [point.label, point.value])}
      />
    </Box>
  );
};

const W = 600;
const H = 150;

/** A line with a soft fill, for a daily series. Hover shows one day. */
export const AreaChart = ({ data, unit, caption, height = H }) => {
  const gradient = useId();
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...data.map((point) => point.value));
  const step = data.length > 1 ? W / (data.length - 1) : W;
  const x = (index) => index * step;
  const y = (value) => H - 4 - (value / max) * (H - 12);
  const line = data.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join(" ");
  const area = `${line} L${W} ${H} L0 ${H} Z`;
  const point = active === null ? null : data[active];

  const onMove = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    setActive(Math.round(ratio * (data.length - 1)));
  };

  return (
    <Box>
      <Frame max={max} height={height}>
        <Box
          aria-hidden
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setActive(null)}
          sx={{
            position: "relative",
            height,
            borderBottom: `1px solid ${neu.border}`,
            borderTop: `1px solid ${neu.hairline}`,
            touchAction: "pan-y",
          }}
        >
          <Box
            component="svg"
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            sx={{ display: "block", width: "100%", height: "100%" }}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={SERIES} stopOpacity="0.28" />
                <stop offset="100%" stopColor={SERIES} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gradient})`} />
            <path
              d={line}
              fill="none"
              stroke={SERIES}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </Box>
          {point && (
            <>
              <Box
                sx={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${(x(active) / W) * 100}%`,
                  width: "1px",
                  backgroundColor: neu.border,
                  pointerEvents: "none",
                }}
              />
              <Box
                sx={{
                  position: "absolute",
                  left: `${(x(active) / W) * 100}%`,
                  top: `${(y(point.value) / H) * 100}%`,
                  width: 10,
                  height: 10,
                  ml: "-5px",
                  mt: "-5px",
                  borderRadius: "50%",
                  backgroundColor: SERIES,
                  boxShadow: `0 0 0 2px ${neu.base}`,
                  pointerEvents: "none",
                }}
              />
              <Box
                sx={{
                  position: "absolute",
                  top: 4,
                  ...(active > data.length / 2
                    ? { right: `calc(${100 - (x(active) / W) * 100}% + 10px)` }
                    : { left: `calc(${(x(active) / W) * 100}% + 10px)` }),
                  px: 1,
                  py: 0.5,
                  borderRadius: "10px",
                  backgroundColor: neu.night.base,
                  color: "#fff",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                }}
              >
                {point.label}: {point.value.toLocaleString()} {unit}
              </Box>
            </>
          )}
        </Box>
        <XAxis labels={pickLabels(data)} />
      </Frame>
      <DataTable
        caption={caption}
        columns={["When", unit]}
        rows={data.map((entry) => [entry.label, entry.value])}
      />
    </Box>
  );
};

/** Ranked horizontal bars with the value written beside each one. */
export const BarList = ({ data, unit, caption }) => {
  const max = Math.max(1, ...data.map((point) => point.value));
  return (
    <Box component="ul" aria-label={caption} sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gap: 1.25 }}>
      {data.map((point) => (
        <Box
          component="li"
          key={point.label}
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "minmax(0, 1fr) auto", sm: "minmax(0, 220px) minmax(0, 1fr) auto" },
            alignItems: "center",
            columnGap: 1.5,
            rowGap: 0.5,
          }}
        >
          <Typography noWrap sx={{ fontSize: "0.875rem", fontWeight: 600, color: ink[700] }}>
            {point.label}
          </Typography>
          <Box
            aria-hidden
            sx={{
              gridColumn: { xs: "1 / -1", sm: "auto" },
              gridRow: { xs: 2, sm: "auto" },
              height: 10,
              borderRadius: 999,
              backgroundColor: neu.sunken,
              boxShadow: neu.shadow.pressed,
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                width: `${(point.value / max) * 100}%`,
                minWidth: 6,
                height: "100%",
                borderRadius: 999,
                backgroundColor: SERIES,
              }}
            />
          </Box>
          <Typography sx={{ fontSize: "0.875rem", fontWeight: 700, color: ink[900], textAlign: "right" }}>
            {point.value.toLocaleString()}
            <Box component="span" sx={visuallyHidden}>
              {" "}
              {unit}
            </Box>
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

/** A tiny trend line for the indigo panel. Decorative; the number sits beside it. */
export const Sparkline = ({ values, color = "#BFADFF", width = 96, height = 28 }) => {
  if (!values || values.length < 2) return null;
  const max = Math.max(1, ...values);
  const step = width / (values.length - 1);
  const d = values
    .map((value, index) => `${index ? "L" : "M"}${(index * step).toFixed(1)} ${(height - 3 - (value / max) * (height - 6)).toFixed(1)}`)
    .join(" ");
  return (
    <Box component="svg" aria-hidden viewBox={`0 0 ${width} ${height}`} sx={{ display: "block", width, height, flexShrink: 0 }}>
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Box>
  );
};
