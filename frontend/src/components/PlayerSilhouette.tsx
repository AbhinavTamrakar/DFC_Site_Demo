import { cn } from "@/lib/format";

interface PlayerSilhouetteProps {
  /** Yellow is the home jersey; blue is an alternate training colour. */
  jersey?: "yellow" | "blue";
  imageUrl?: string | null;
  alt?: string;
  className?: string;
}

/**
 * Deliberate, number-free player silhouette artwork. Used wherever official
 * player photographs are not available. No positions or shirt numbers are implied.
 */
export function PlayerSilhouette({ jersey = "yellow", imageUrl, alt, className }: PlayerSilhouetteProps) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt ?? "Player"}
        className={cn("block h-full w-full object-cover", className)}
      />
    );
  }
  const isYellow = jersey === "yellow";
  const jerseyFill = isYellow ? "#FED406" : "#104B8F";
  const trim = isYellow ? "#104B8F" : "#FED406";
  const stripe = isYellow ? "#104B8F" : "#FED406";
  const outline = "#07112B";
  const badgeFill = isYellow ? "#104B8F" : "#FED406";
  const badgeText = isYellow ? "#FED406" : "#07112B";

  return (
    <svg
      viewBox="0 0 400 480"
      preserveAspectRatio="xMidYMax meet"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("block h-full w-full", className)}
    >
      {/* Grounding shadow */}
      <ellipse cx="200" cy="462" rx="132" ry="14" fill="#07112B" opacity="0.24" />

      {/* Jersey / shoulders */}
      <path
        d="M70 480 C74 420 88 366 128 338 L168 312 C182 334 218 334 232 312 L272 338 C312 366 326 420 330 480 Z"
        fill={jerseyFill}
        stroke={outline}
        strokeWidth="6"
        strokeLinejoin="round"
      />

      {/* Sleeve trims */}
      <path d="M86 406 C108 384 124 364 136 346" stroke={trim} strokeWidth="13" strokeLinecap="round" />
      <path d="M314 406 C292 384 276 364 264 346" stroke={trim} strokeWidth="13" strokeLinecap="round" />

      {/* Side panel */}
      <path
        d="M266 348 C290 378 300 424 302 480 L282 480 C280 428 270 390 250 360 Z"
        fill={trim}
        opacity="0.92"
      />

      {/* Brush stripes across the chest, like the jersey */}
      <g fill={stripe}>
        <path d="M250 392 L258 388 L256 470 L248 474 Z" />
        <path d="M265 390 L272 386 L270 474 L263 478 Z" />
        <path d="M278 388 L287 383 L285 480 L276 480 Z" />
      </g>

      {/* Small chest badge */}
      <path
        d="M112 368 H146 V394 C146 410 129 420 129 420 C129 420 112 410 112 394 Z"
        fill={badgeFill}
        stroke={isYellow ? "#FED406" : "#07112B"}
        strokeWidth="3"
      />
      <text
        x="129"
        y="400"
        textAnchor="middle"
        fontFamily="Impact, 'Arial Black', sans-serif"
        fontSize="19"
        fill={badgeText}
        letterSpacing="0.5"
      >
        DFC
      </text>

      {/* Collar */}
      <path
        d="M168 312 C182 346 218 346 232 312 L221 304 C211 323 189 323 179 304 Z"
        fill={trim}
        stroke={outline}
        strokeWidth="4"
        strokeLinejoin="round"
      />

      {/* Neck */}
      <path d="M178 288 L172 320 C183 335 217 335 228 320 L222 288 Z" fill="#0A1834" />

      {/* Head silhouette */}
      <ellipse cx="144" cy="222" rx="8" ry="14" fill="#0A1834" />
      <ellipse cx="256" cy="222" rx="8" ry="14" fill="#0A1834" />
      <ellipse cx="200" cy="214" rx="56" ry="68" fill="#0A1834" />
      <path
        d="M146 212 C142 166 166 136 200 136 C234 136 258 166 254 212 C250 182 232 164 200 164 C168 164 150 182 146 212 Z"
        fill="#06102A"
      />

      {/* Subtle rim light so the silhouette reads on dark panels */}
      <path
        d="M154 204 C160 172 177 152 200 147"
        stroke="#27457D"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M248 204 C242 174 226 154 207 148"
        stroke={isYellow ? "#FED406" : "#FFFFFF"}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.38"
      />
    </svg>
  );
}
