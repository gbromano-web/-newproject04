import type { CountryCode } from "@/lib/markets";

/** Small national flags drawn as SVG, so they look the same on every system (emoji flags do not show on Windows). */
export function Flag({ code, className = "h-3.5 w-5" }: { code: CountryCode; className?: string }) {
  if (code === "MY") {
    // Jalur Gemilang, simplified for small sizes: 14 stripes, canton with crescent and 14-point star
    const stripes = Array.from({ length: 14 }, (_, i) => i);
    return (
      <svg viewBox="0 0 28 14" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
        {stripes.map((i) => <rect key={i} y={i} width="28" height="1" fill={i % 2 ? "#fff" : "#CC0001"} />)}
        <rect width="14" height="8" fill="#010066" />
        <circle cx="5.2" cy="4" r="2.9" fill="#FC0" />
        <circle cx="6.1" cy="4" r="2.4" fill="#010066" />
        <polygon fill="#FC0" points="10.2,1.6 10.7,3.3 12.4,2.6 11.3,4 12.4,5.4 10.7,4.7 10.2,6.4 9.7,4.7 8,5.4 9.1,4 8,2.6 9.7,3.3" />
      </svg>
    );
  }
  if (code === "GB") {
    // Union flag, simplified for small sizes
    return (
      <svg viewBox="0 0 60 30" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
        <clipPath id="gb-clip"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
        <g clipPath="url(#gb-clip)">
          <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2" />
          <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
          <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
        </g>
      </svg>
    );
  }
  if (code === "TH") {
    // Red, white, blue (double width), white, red
    return (
      <svg viewBox="0 0 9 6" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
        <rect width="9" height="6" fill="#A51931" />
        <rect y="1" width="9" height="4" fill="#F4F5F8" />
        <rect y="2" width="9" height="2" fill="#2D2A4A" />
      </svg>
    );
  }
  if (code === "SA") {
    // Simplified at this size: the green field with the white inscription and sword as lines
    return (
      <svg viewBox="0 0 12 6" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
        <rect width="12" height="6" fill="#006C35" />
        <path d="M3.2 2.3 H8.8 M3.6 2.9 H8.4" stroke="#FFFFFF" strokeWidth="0.35" strokeLinecap="round" />
        <path d="M3.4 4 H8.6" stroke="#FFFFFF" strokeWidth="0.3" strokeLinecap="round" />
        <path d="M8.6 3.75 V4.25" stroke="#FFFFFF" strokeWidth="0.3" />
      </svg>
    );
  }
  if (code === "AE") {
    return (
      <svg viewBox="0 0 12 6" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
        <rect width="12" height="2" fill="#00732F" />
        <rect y="2" width="12" height="2" fill="#FFFFFF" />
        <rect y="4" width="12" height="2" fill="#000000" />
        <rect width="3" height="6" fill="#FF0000" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 12 6" className={`${className} shrink-0 rounded-[2px] ring-1 ring-black/10`} aria-hidden>
      <rect width="12" height="3" fill="#0038A8" />
      <rect y="3" width="12" height="3" fill="#CE1126" />
      <path d="M0 0 L5.2 3 L0 6 Z" fill="#FFFFFF" />
      <circle cx="1.75" cy="3" r="0.7" fill="#FCD116" />
      <circle cx="0.55" cy="0.75" r="0.28" fill="#FCD116" />
      <circle cx="0.55" cy="5.25" r="0.28" fill="#FCD116" />
      <circle cx="4.3" cy="3" r="0.28" fill="#FCD116" />
    </svg>
  );
}
