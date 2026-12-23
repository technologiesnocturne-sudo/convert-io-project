import { Link } from "wouter";

/** Split-arrow glyph from /brand-mark.svg, so the in-app mark matches the favicon. */
function Glyph() {
  return (
    <svg viewBox="6 6 28 28" width="17" height="17" fill="none" aria-hidden="true">
      <path d="M9 14h17M21 9l5 5-5 5M31 26H14M19 21l-5 5 5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link className="convert-logo" href="/" aria-label="Convert.io home">
      <span className="convert-logo__mark"><Glyph /></span>
      <span>Convert<span>.io</span></span>
    </Link>
  );
}
