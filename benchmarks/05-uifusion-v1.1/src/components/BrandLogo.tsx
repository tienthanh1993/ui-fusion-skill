export function BrandLogo() {
  return (
    <span className="brand" translate="no">
      <svg
        className="brand__mark"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="2" y="3" width="20" height="2.5" rx="1.25" fill="currentColor" opacity="0.28" />
        <rect x="2" y="18.5" width="20" height="2.5" rx="1.25" fill="currentColor" opacity="0.28" />
        <path
          d="M2.5 12H7.2L9.6 7.2L13.4 16.4L16.2 12H21.5"
          stroke="var(--uf-accent)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="brand__name">LedgerPulse</span>
    </span>
  )
}
