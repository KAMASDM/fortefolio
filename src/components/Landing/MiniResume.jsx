import { createContext, useContext, useId } from "react";
import { Box } from "@mui/material";
import { keyframes } from "@mui/system";
import { ink } from "../../design/tokens";

// A schematic résumé drawn with boxes. It illustrates layout and colour only;
// the bars stand in for text so we never show an invented person.

const initialsOf = (name) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "YN";

// When a MiniResume is `animated`, its bars are handed out a running number
// in drawing order so they can "write" themselves in one after another.
const WriteOrder = createContext(null);

const writeIn = keyframes`
  from { transform: scaleX(0); opacity: 0.3; }
  to { transform: scaleX(1); opacity: 1; }
`;
// A highlight that travels along each line, like a cursor passing over text.
const sweep = keyframes`
  0% { transform: translateX(-120%); }
  22%, 100% { transform: translateX(320%); }
`;
const STEP_MS = 55;
const LOOP_MS = 5200;

const Bar = ({ w = "100%", c = ink[200], h = "0.5em", sx }) => {
  const order = useContext(WriteOrder);
  const id = useId();
  // Keyed by id so a repeated render of the same bar keeps its number.
  if (order && !order.has(id)) order.set(id, order.size);
  const index = order ? order.get(id) : null;
  const animated = index !== null;
  return (
    <Box
      sx={{
        width: w,
        height: h,
        borderRadius: 99,
        bgcolor: c,
        flexShrink: 0,
        ...(animated && {
          position: "relative",
          overflow: "hidden",
          transformOrigin: "left center",
          animation: `${writeIn} 520ms cubic-bezier(0.2, 0.7, 0.3, 1) both`,
          animationDelay: `${index * STEP_MS}ms`,
          "&::after": {
            content: '""',
            position: "absolute",
            top: 0,
            bottom: 0,
            left: 0,
            width: "45%",
            background:
              "linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.85), transparent)",
            animation: `${sweep} ${LOOP_MS}ms ease-in-out infinite`,
            animationDelay: `${1400 + index * STEP_MS}ms`,
            transform: "translateX(-120%)",
          },
          "@media (prefers-reduced-motion: reduce)": {
            animation: "none",
            "&::after": { display: "none" },
          },
        }),
        ...sx,
      }}
    />
  );
};

const Block = ({ color, lines = [100, 94, 72], title = 36, light = false }) => (
  <Box sx={{ display: "grid", gap: "0.6em" }}>
    <Bar w={`${title}%`} c={color} h="0.6em" />
    {lines.map((w, i) => (
      <Bar
        key={i}
        w={`${w}%`}
        c={light ? "rgba(255,255,255,0.45)" : ink[200]}
      />
    ))}
  </Box>
);

const Name = ({ children, color = ink[900], align = "left", serif, size = "1.7em" }) => (
  <Box
    sx={{
      fontSize: size,
      fontWeight: 800,
      lineHeight: 1.1,
      letterSpacing: serif ? 0 : "-0.02em",
      fontFamily: serif ? 'Georgia, "Times New Roman", serif' : "inherit",
      color,
      textAlign: align,
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </Box>
);

const Chips = ({ color, n = 5 }) => (
  <Box sx={{ display: "flex", flexWrap: "wrap", gap: "0.4em" }}>
    {[38, 30, 44, 26, 36, 32].slice(0, n).map((w, i) => (
      <Box
        key={i}
        sx={{
          width: `${w}%`,
          height: "1.1em",
          borderRadius: 99,
          bgcolor: `${color}1F`,
          border: `0.08em solid ${color}55`,
        }}
      />
    ))}
  </Box>
);

const layouts = {
  modern: ({ color, name }) => (
    <>
      <Box sx={{ bgcolor: color, p: "1.6em 1.8em", display: "grid", gap: "0.7em" }}>
        <Name color="#fff">{name}</Name>
        <Bar w="42%" c="rgba(255,255,255,0.7)" />
        <Box sx={{ display: "flex", gap: "0.6em", mt: "0.2em" }}>
          <Bar w="22%" c="rgba(255,255,255,0.4)" h="0.4em" />
          <Bar w="18%" c="rgba(255,255,255,0.4)" h="0.4em" />
          <Bar w="24%" c="rgba(255,255,255,0.4)" h="0.4em" />
        </Box>
      </Box>
      <Box
        sx={{
          p: "1.6em 1.8em",
          display: "grid",
          gridTemplateColumns: "1.9fr 1fr",
          gap: "1.6em",
          flex: 1,
        }}
      >
        <Box sx={{ display: "grid", gap: "1.5em", alignContent: "start" }}>
          <Block color={color} lines={[100, 96, 60]} />
          <Block color={color} lines={[100, 90, 96, 54]} title={44} />
          <Block color={color} lines={[100, 82, 94, 40]} title={30} />
          <Block color={color} lines={[100, 88, 62]} title={38} />
          <Block color={color} lines={[96, 70]} title={26} />
        </Box>
        <Box sx={{ display: "grid", gap: "1.5em", alignContent: "start" }}>
          <Box sx={{ display: "grid", gap: "0.6em" }}>
            <Bar w="50%" c={color} h="0.6em" />
            <Chips color={color} n={6} />
          </Box>
          <Block color={color} lines={[100, 70, 86]} title={62} />
          <Block color={color} lines={[90, 60]} title={48} />
          <Block color={color} lines={[100, 76, 50]} title={56} />
        </Box>
      </Box>
    </>
  ),
  sidebar: ({ color, name }) => (
    <Box sx={{ display: "grid", gridTemplateColumns: "34% 1fr", flex: 1 }}>
      <Box
        sx={{
          bgcolor: color,
          p: "1.8em 1.3em",
          display: "grid",
          gap: "1.4em",
          alignContent: "start",
        }}
      >
        <Box
          sx={{
            width: "4.2em",
            height: "4.2em",
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.22)",
            color: "#fff",
            fontWeight: 800,
            fontSize: "1.1em",
            display: "grid",
            placeItems: "center",
          }}
        >
          {initialsOf(name)}
        </Box>
        <Block color="rgba(255,255,255,0.85)" lines={[100, 80, 90]} title={55} light />
        <Block color="rgba(255,255,255,0.85)" lines={[90, 70, 84, 60]} title={48} light />
        <Block color="rgba(255,255,255,0.85)" lines={[100, 64, 80]} title={60} light />
        <Block color="rgba(255,255,255,0.85)" lines={[76, 90]} title={44} light />
      </Box>
      <Box sx={{ p: "1.8em 1.6em", display: "grid", gap: "1.5em", alignContent: "start" }}>
        <Box sx={{ display: "grid", gap: "0.6em" }}>
          <Name color={ink[900]} size="1.55em">{name}</Name>
          <Bar w="46%" c={color} />
        </Box>
        <Block color={color} lines={[100, 94, 58]} />
        <Block color={color} lines={[100, 88, 96, 50]} title={46} />
        <Block color={color} lines={[100, 76, 92, 44]} title={32} />
        <Block color={color} lines={[100, 84, 60]} title={40} />
        <Block color={color} lines={[94, 58]} title={28} />
      </Box>
    </Box>
  ),
  minimal: ({ color, name }) => (
    <Box sx={{ p: "2.2em 2.2em", display: "grid", gap: "1.6em", alignContent: "start", flex: 1 }}>
      <Box sx={{ display: "grid", gap: "0.7em" }}>
        <Name color={color}>{name}</Name>
        <Bar w="38%" />
        <Box sx={{ height: "0.12em", bgcolor: color, mt: "0.5em", opacity: 0.6 }} />
      </Box>
      <Block color={color} lines={[100, 96, 64]} title={24} />
      <Block color={color} lines={[100, 90, 96, 52]} title={30} />
      <Block color={color} lines={[100, 80, 94, 46]} title={22} />
      <Block color={color} lines={[100, 86, 58]} title={26} />
      <Block color={color} lines={[92, 60]} title={18} />
      <Block color={color} lines={[100, 70]} title={20} />
    </Box>
  ),
  classic: ({ color, name }) => (
    <Box
      sx={{
        p: "2.2em 2em",
        display: "grid",
        gap: "1.5em",
        alignContent: "start",
        flex: 1,
        bgcolor: "#FFFDF9",
      }}
    >
      <Box sx={{ display: "grid", gap: "0.7em", justifyItems: "center" }}>
        <Box sx={{ width: "100%" }}>
          <Name color={ink[900]} align="center" serif>{name}</Name>
        </Box>
        <Bar w="34%" c={color} />
        <Box sx={{ width: "100%", height: "0.1em", bgcolor: ink[300], mt: "0.4em" }} />
      </Box>
      <Block color={color} lines={[100, 96, 92, 58]} title={28} />
      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.6em" }}>
        <Block color={color} lines={[100, 84, 66]} title={50} />
        <Block color={color} lines={[100, 90, 54]} title={42} />
      </Box>
      <Block color={color} lines={[100, 92, 96, 50]} title={26} />
      <Block color={color} lines={[100, 84, 64]} title={22} />
      <Block color={color} lines={[96, 60]} title={30} />
    </Box>
  ),
  band: ({ color, name }) => (
    <>
      <Box
        sx={{
          background: `linear-gradient(120deg, ${color}, ${color}BB)`,
          height: "22%",
          p: "1.4em 1.8em",
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <Box
          sx={{
            width: "4.4em",
            height: "4.4em",
            borderRadius: "50%",
            bgcolor: "#fff",
            color,
            fontWeight: 800,
            display: "grid",
            placeItems: "center",
            transform: "translateY(55%)",
            boxShadow: "0 0.3em 1em rgba(0,0,0,0.15)",
          }}
        >
          {initialsOf(name)}
        </Box>
      </Box>
      <Box sx={{ p: "3.2em 1.8em 1.6em", display: "grid", gap: "1.4em", alignContent: "start", flex: 1 }}>
        <Box sx={{ display: "grid", gap: "0.6em" }}>
          <Name size="1.5em">{name}</Name>
          <Bar w="40%" c={color} />
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "1.4em" }}>
          <Block color={color} lines={[100, 92, 96, 60]} />
          <Box sx={{ display: "grid", gap: "0.6em", alignContent: "start" }}>
            <Bar w="50%" c={color} h="0.6em" />
            <Chips color={color} n={4} />
          </Box>
        </Box>
        <Block color={color} lines={[100, 78, 92, 48]} title={30} />
        <Block color={color} lines={[100, 86, 60]} title={24} />
      </Box>
    </>
  ),
  timeline: ({ color, name }) => (
    <Box sx={{ p: "2em 1.8em", display: "grid", gap: "1.5em", alignContent: "start", flex: 1 }}>
      <Box sx={{ display: "grid", gap: "0.6em" }}>
        <Name size="1.55em">{name}</Name>
        <Bar w="40%" c={color} />
      </Box>
      <Box sx={{ display: "grid", gap: "1.3em", borderLeft: `0.14em solid ${color}55`, pl: "1.3em" }}>
        {[[100, 90, 60], [100, 84, 92], [96, 70, 50], [100, 80]].map((lines, i) => (
          <Box key={i} sx={{ position: "relative" }}>
            <Box
              sx={{
                position: "absolute",
                left: "-1.75em",
                top: 0,
                width: "0.8em",
                height: "0.8em",
                borderRadius: "50%",
                bgcolor: color,
                border: "0.14em solid #fff",
              }}
            />
            <Block color={color} lines={lines} title={40} />
          </Box>
        ))}
      </Box>
      <Block color={color} lines={[100, 88, 56]} title={26} />
    </Box>
  ),
};

export default function MiniResume({
  layout = "modern",
  color = "#6442E0",
  name = "Your Name",
  animated = false,
  sx,
}) {
  const Layout = layouts[layout] || layouts.modern;
  // A fresh counter each render: bars take their number as they are drawn.
  const order = animated ? new Map() : null;
  return (
    // Type scales with the card's own width, so the same drawing works as a
    // large hero preview and as a small gallery thumbnail.
    <WriteOrder.Provider value={order}>
    <Box sx={{ containerType: "inline-size", width: "100%", ...sx }}>
      <Box
        sx={{
          aspectRatio: "1 / 1.414",
          width: "100%",
          bgcolor: "#fff",
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          fontSize: "3.05cqw",
        }}
      >
        <Layout color={color} name={name.trim() || "Your Name"} />
      </Box>
    </Box>
    </WriteOrder.Provider>
  );
}
