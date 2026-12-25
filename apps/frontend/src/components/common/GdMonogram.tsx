interface GdMonogramProps {
  className?: string;
}

export function GdMonogram({ className = "h-8 w-8" }: GdMonogramProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21.5 9.25H13.6C10.09 9.25 7.25 12.09 7.25 15.6V24.4C7.25 27.91 10.09 30.75 13.6 30.75H19.4V21.1H14.5"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[var(--text-primary)]"
      />
      <path
        d="M22.25 9.25H26.4C29.91 9.25 32.75 12.09 32.75 15.6V24.4C32.75 27.91 29.91 30.75 26.4 30.75H22.25V9.25Z"
        stroke="var(--accent-gold)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
