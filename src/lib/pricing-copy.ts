import { LIVE_COUNTRIES, MARKETS, type CountryCode } from "@/lib/markets";
import { VAT } from "@/lib/plans";

/** Wording on the pricing pages that differs by country. */
export const PRICING_COPY: Record<CountryCode, { licence: string; vat: string; money: string; buyers: string; brokersOnly: boolean }> = {
  PH: { licence: "PRC licence or DHSUD accreditation", vat: `Philippine VAT of ${VAT.PH}%`, money: "pesos", buyers: "in the Philippines and abroad", brokersOnly: false },
  AE: { licence: "broker registration (BRN) with the emirate's regulator", vat: `UAE VAT of ${VAT.AE}%`, money: "dirhams", buyers: "in the UAE and abroad", brokersOnly: true },
  SA: { licence: "REGA FAL brokerage licence", vat: `Saudi VAT of ${VAT.SA}%`, money: "riyals", buyers: "in Saudi Arabia and abroad", brokersOnly: true },
  GB: { licence: "membership of an approved redress scheme (The Property Ombudsman or Property Redress)", vat: `UK VAT of ${VAT.GB}%`, money: "pounds", buyers: "in the UK and abroad", brokersOnly: false },
  MY: { licence: "BOVAEA registration (REN, REA or PEA) and your firm's registration number", vat: `Malaysian service tax of ${VAT.MY}%`, money: "ringgit", buyers: "in Malaysia and abroad", brokersOnly: false },
  TH: { licence: "company registration (DBD) or membership of a Thai real estate association", vat: `Thai VAT of ${VAT.TH}%`, money: "baht", buyers: "in Thailand and abroad", brokersOnly: false },
};

/** The other live markets, for the "Prices for …" links. */
export const otherMarkets = (country: CountryCode) => LIVE_COUNTRIES.filter((c) => c !== country).map((c) => MARKETS[c]);
