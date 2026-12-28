export function GaugeMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--color-brand)" />
      <rect x="14.5" y="6" width="3" height="20" rx="1.5" fill="var(--color-on-brand)" />
      <path
        d="M7 11.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0M17.2 11.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0M7 16.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0M17.2 16.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0M7 21.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0M17.2 21.5c1.4-1 2.5-1 3.9 0s2.5 1 3.9 0"
        stroke="var(--color-on-brand)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
