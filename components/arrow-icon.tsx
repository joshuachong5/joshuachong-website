const arrowPaths = {
  upRight: "M4 12 12 4M5 4h7v7",
  left: "M13 8H3m4-4L3 8l4 4",
  right: "M3 8h10m-4-4 4 4-4 4",
  back: "M6 3 2 7l4 4M2 7h7a4 4 0 0 1 4 4v2",
};

export function ArrowIcon({ direction = "upRight", className }: {
  direction?: keyof typeof arrowPaths;
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 16 16" width="1em" height="1em"
      style={{ display: "inline-block", verticalAlign: "-0.125em", flexShrink: 0 }}
      aria-hidden="true" focusable="false" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={arrowPaths[direction]} />
    </svg>
  );
}
