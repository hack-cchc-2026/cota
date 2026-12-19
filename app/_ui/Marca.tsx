/** Tres eslabones: mandante, contratista y trabajador. */
export function Marca({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
      <path d="M6 6.5v4.25a2.75 2.75 0 0 0 2.75 2.75h6.5A2.75 2.75 0 0 1 18 16.25V17.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="6" cy="5" r="2.25" fill="currentColor" />
      <circle cx="12" cy="13.5" r="2.25" fill="currentColor" />
      <circle cx="18" cy="19" r="2.25" fill="currentColor" />
    </svg>
  );
}
