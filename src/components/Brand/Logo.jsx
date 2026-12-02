import { useId } from "react";

// The app mark: a résumé page with a spark, on the brand tile.
// Same artwork as public/icon.svg so the installed icon and in-app logo match.
export default function Logo({ size = 40, title = "MakeMyForte", ...rest }) {
  const id = useId();
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      style={{ display: "block", flexShrink: 0 }}
      {...rest}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C5CF5" />
          <stop offset="1" stopColor="#4A2DB8" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="112" fill={`url(#${id})`} />
      <path
        d="M176 112h112l64 64v208a24 24 0 0 1-24 24H176a24 24 0 0 1-24-24V136a24 24 0 0 1 24-24z"
        fill="#fff"
      />
      <path d="M288 112l64 64h-44a20 20 0 0 1-20-20z" fill="#DCD2FF" />
      <rect x="188" y="300" width="136" height="16" rx="8" fill="#DCD2FF" />
      <rect x="188" y="336" width="92" height="16" rx="8" fill="#DCD2FF" />
      <path
        d="M236 168c4 30 14 40 44 44-30 4-40 14-44 44-4-30-14-40-44-44 30-4 40-14 44-44z"
        fill="#6442E0"
      />
    </svg>
  );
}
