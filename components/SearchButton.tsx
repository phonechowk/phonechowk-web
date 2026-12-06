// The submit button of every search bar.
// Phones: a round-cornered magnifier icon only (premium, saves space).
// From the sm breakpoint up: icon plus the word. The word stays for screen readers on phones.
export default function SearchButton({ label = "Search" }: { label?: string }) {
  return (
    <button type="submit" aria-label={label} className="btn shrink-0 !px-0 max-sm:w-12 sm:!px-5">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.8-3.8" />
      </svg>
      <span className="ml-2 max-sm:hidden">{label}</span>
    </button>
  );
}
