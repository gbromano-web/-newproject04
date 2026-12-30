"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Flag } from "./flags";
import clsx from "clsx";
import { MARKETS, isLive, marketFromPath, type CountryCode } from "@/lib/markets";

/**
 * Which country the visitor is browsing. Pages under /uae are the UAE, the
 * Philippine pages are the Philippines; pages that belong to neither (a
 * property, About, Saved) keep the country the visitor was last in, which a
 * property page also sets from its listing.
 */
const STORAGE_KEY = "gsp:market";
/** Read by src/proxy.ts: a country picked in the selector beats the visitor's location. */
export const CHOICE_COOKIE = "gsp_country";
let memory: CountryCode = "PH";
const listeners = new Set<() => void>();

const valid = (v: unknown): v is CountryCode => typeof v === "string" && isLive(v);

function readStored(): CountryCode {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    if (valid(v)) return v;
  } catch {
    /* storage blocked: fall back to this visit's choice */
  }
  return memory;
}

function remember(code: CountryCode) {
  if (readStored() === code) return;
  memory = code;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* keep it in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function useMarket(): CountryCode {
  const path = usePathname() ?? "/";
  const fromPath = marketFromPath(path);
  const stored = useSyncExternalStore(subscribe, readStored, () => "PH" as CountryCode);
  useEffect(() => {
    if (fromPath) remember(fromPath);
  }, [fromPath]);
  return fromPath ?? stored;
}

/** Placed on a property page so the header follows the listing's country. */
export function RememberMarket({ code }: { code: CountryCode }) {
  useEffect(() => remember(code), [code]);
  return null;
}

const NAV: Record<CountryCode, { href: string; label: string; wide?: boolean }[]> = {
  PH: [
    { href: "/search?type=SALE", label: "Buy" },
    { href: "/search?type=RENT", label: "Rent" },
    { href: "/search?type=PRE_SELLING", label: "New projects" },
    { href: "/search?type=FORECLOSED", label: "Foreclosed" },
    { href: "/#buying-from-abroad", label: "Buying from abroad", wide: true },
  ],
  AE: [
    { href: "/uae/search?type=SALE", label: "Buy" },
    { href: "/uae/search?type=RENT", label: "Rent" },
    { href: "/uae/search?type=PRE_SELLING", label: "Off-plan" },
    { href: "/uae/calculator", label: "Mortgage" },
    { href: "/uae#buying-in-the-uae", label: "Buying in the UAE", wide: true },
  ],
  MY: [
    { href: "/malaysia/search?type=SALE", label: "Buy" },
    { href: "/malaysia/search?type=RENT", label: "Rent" },
    { href: "/malaysia/search?type=PRE_SELLING", label: "New launches" },
    { href: "/malaysia/calculator", label: "Home loan & stamp duty" },
    { href: "/malaysia#buying-in-malaysia", label: "Buying in Malaysia", wide: true },
  ],
  GB: [
    { href: "/uk/search?type=SALE", label: "Buy" },
    { href: "/uk/search?type=RENT", label: "Rent" },
    { href: "/uk/search?type=PRE_SELLING", label: "New homes" },
    { href: "/uk/calculator", label: "Mortgage & stamp duty" },
    { href: "/uk#buying-in-the-uk", label: "Buying in the UK", wide: true },
  ],
  TH: [
    { href: "/thailand/search?type=SALE", label: "Buy" },
    { href: "/thailand/search?type=RENT", label: "Rent" },
    { href: "/thailand/search?type=PRE_SELLING", label: "Off-plan" },
    { href: "/thailand/calculator", label: "Home loans" },
    { href: "/thailand#buying-in-thailand", label: "Buying in Thailand", wide: true },
  ],
  SA: [
    { href: "/saudi/search?type=SALE", label: "Buy" },
    { href: "/saudi/search?type=RENT", label: "Rent" },
    { href: "/saudi/search?type=PRE_SELLING", label: "Off-plan" },
    { href: "/saudi/calculator", label: "Home finance" },
    { href: "/saudi#buying-in-saudi-arabia", label: "Buying in Saudi Arabia", wide: true },
  ],
};

export function MarketNav() {
  const code = useMarket();
  if (!isLive(code)) return null; // coming soon: nothing to browse yet
  return (
    <nav aria-label={`${MARKETS[code].name} listings`} className="hidden items-center gap-6 whitespace-nowrap text-[15px] font-medium text-ink-soft lg:flex">
      {NAV[code].map((n) => (
        <Link key={n.href} href={n.href} className={clsx("transition-colors hover:text-sea-900", n.wide && "hidden 2xl:inline")}>
          {n.label}
        </Link>
      ))}
    </nav>
  );
}

const ALL_COUNTRIES: { code: CountryCode; short: string; full: string; dial: string }[] = [
  { code: "PH", short: "PH", full: "Philippines", dial: "+63" },
  { code: "AE", short: "UAE", full: "United Arab Emirates", dial: "+971" },
  { code: "TH", short: "TH", full: "Thailand", dial: "+66" },
  { code: "MY", short: "MY", full: "Malaysia", dial: "+60" },
  { code: "GB", short: "UK", full: "United Kingdom", dial: "+44" },
  { code: "SA", short: "KSA", full: "Saudi Arabia", dial: "+966" },
];
/** Every market is in the menu; one that isn't switched on yet (Saudi Arabia, until the
 *  portal's FAL licence) is marked "Soon" and opens its coming-soon page. */
const COUNTRIES = ALL_COUNTRIES.map((c) => ({ ...c, soon: !isLive(c.code) }));

/**
 * Country selector: flag, country and calling code. Choosing a country opens
 * its home page and is remembered for a year (CHOICE_COOKIE), so "/" no longer
 * follows the visitor's location; property pages set it from their listing.
 */
export function CountrySwitch() {
  const code = useMarket();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const current = COUNTRIES.find((c) => c.code === code) ?? COUNTRIES[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls="country-menu"
        aria-label={`Country: ${current.full} (${current.dial}). Change country`}
        className="flex items-center gap-1 rounded-full border border-line px-2 py-1.5 sm:gap-1.5 sm:px-2.5 text-sm font-semibold text-sea-900 hover:bg-mist"
      >
        <Flag code={current.code} />
        <span className="hidden sm:inline">{current.short}</span>
        <span className="price text-xs font-medium text-ink-soft">{current.dial}</span>
        <ChevronDown className={clsx("size-3.5 opacity-60 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <ul id="country-menu" aria-label="Choose a country" className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-2xl bg-white p-1 shadow-lg ring-1 ring-line">
          {COUNTRIES.map((c) => (
            <li key={c.code}>
              <Link
                href={MARKETS[c.code].home}
                aria-current={c.code === code ? "true" : undefined}
                // No prefetch: "/" answers by location until the choice cookie below is set
                prefetch={false}
                onClick={(e) => {
                  // A full page load: links to "/" prefetched earlier may hold the location redirect
                  e.preventDefault();
                  // A coming-soon market is shown but not remembered: "/" keeps working as before
                  if (!c.soon) {
                    try {
                      document.cookie = `${CHOICE_COOKIE}=${c.code}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
                    } catch {
                      /* cookies blocked: location decides "/" */
                    }
                    remember(c.code);
                  }
                  setOpen(false);
                  window.location.assign(MARKETS[c.code].home);
                }}
                className={clsx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-mist", c.code === code ? "font-semibold text-sea-950" : "text-ink")}
              >
                <Flag code={c.code} className="h-4 w-6" />
                <span className="flex-1">
                  {c.full}
                  {c.soon && <span className="ml-2 rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-semibold text-sea-900">Soon</span>}
                </span>
                <span className="price text-xs text-ink-soft">{c.dial}</span>
                {c.code === code && <Check className="size-4 text-lagoon-600" aria-hidden />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
