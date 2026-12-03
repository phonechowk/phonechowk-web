// Simple placeholder shown when a listing has no photo yet.
export default function PhoneArt({ label }: { label: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className="grid h-full w-full place-items-center bg-soft text-muted"
    >
      <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="14" y="6" width="20" height="36" rx="4" />
        <line x1="21" y1="37" x2="27" y2="37" strokeLinecap="round" />
      </svg>
    </div>
  );
}
