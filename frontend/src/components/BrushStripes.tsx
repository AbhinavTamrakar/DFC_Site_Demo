interface BrushStripesProps {
  className?: string;
}

/**
 * Rough vertical brush strokes inspired by the blue stripes on the home jersey.
 * Decorative only.
 */
export function BrushStripes({ className }: BrushStripesProps) {
  return (
    <svg
      viewBox="0 0 120 240"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M8 14 L24 4 L21 232 L4 239 Z" fill="currentColor" />
      <path d="M32 2 L41 6 L38 238 L28 234 Z" fill="currentColor" />
      <path d="M49 10 L70 0 L66 230 L47 241 Z" fill="currentColor" />
      <path d="M78 4 L86 1 L84 236 L76 240 Z" fill="currentColor" />
      <path d="M95 8 L113 1 L109 233 L91 240 Z" fill="currentColor" />
    </svg>
  );
}
