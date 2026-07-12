/**
 * CodeArena brand logo
 * Mark: code chevrons </> forming an arena-style symbol on a rounded gradient tile
 */
export default function Logo({
  size = 40,
  showWordmark = false,
  wordmarkSize = "md",
  className = "",
  stacked = false,
}) {
  const uid = `ca-logo-${size}-${showWordmark ? "w" : "i"}`;

  const titleClass =
    wordmarkSize === "lg"
      ? "logo-wordmark logo-wordmark-lg"
      : wordmarkSize === "sm"
      ? "logo-wordmark logo-wordmark-sm"
      : "logo-wordmark";

  return (
    <div
      className={`ca-logo ${stacked ? "ca-logo-stacked" : ""} ${className}`.trim()}
      style={{ display: "inline-flex", alignItems: "center", gap: stacked ? 10 : 12 }}
    >
      <svg
        className="ca-logo-mark"
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        role="img"
      >
        <title>CodeArena</title>
        <defs>
          <linearGradient id={`${uid}-bg`} x1="6" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7C8CFF" />
            <stop offset="0.55" stopColor="#5B6CFA" />
            <stop offset="1" stopColor="#3F4FD4" />
          </linearGradient>
          <linearGradient id={`${uid}-shine`} x1="14" y1="4" x2="34" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#fff" stopOpacity="0.35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#3F4FD4" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* App tile */}
        <rect
          x="2"
          y="2"
          width="44"
          height="44"
          rx="13"
          fill={`url(#${uid}-bg)`}
          filter={`url(#${uid}-soft)`}
        />
        {/* Soft top highlight */}
        <path
          d="M15 4.5C20 3.2 28 3.2 33 4.5C36 5.5 38 8 38 11V16C30 12 18 12 10 16V11C10 8 12 5.5 15 4.5Z"
          fill={`url(#${uid}-shine)`}
          opacity="0.9"
        />

        {/* Arena ring (subtle) */}
        <ellipse
          cx="24"
          cy="25.5"
          rx="15"
          ry="11.5"
          stroke="white"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          fill="none"
        />

        {/* Code chevrons < > */}
        <path
          d="M19.5 15.5L12 24L19.5 32.5"
          stroke="white"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M28.5 15.5L36 24L28.5 32.5"
          stroke="white"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Center slash — code / arena pulse */}
        <path
          d="M26.2 17.5L21.8 30.5"
          stroke="white"
          strokeWidth="2.8"
          strokeLinecap="round"
          opacity="0.95"
        />
      </svg>

      {showWordmark && (
        <span className={titleClass} aria-label="CodeArena">
          <span className="logo-word-code">Code</span>
          <span className="logo-word-arena">Arena</span>
        </span>
      )}
    </div>
  );
}
