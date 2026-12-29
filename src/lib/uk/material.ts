/** UK "material information" values shown on every UK listing (NTSELAT guidance). */
export const TENURES = ["FREEHOLD", "LEASEHOLD", "SHARE_OF_FREEHOLD", "COMMONHOLD"] as const;
export const TENURE_LABEL: Record<string, string> = { FREEHOLD: "Freehold", LEASEHOLD: "Leasehold", SHARE_OF_FREEHOLD: "Share of freehold", COMMONHOLD: "Commonhold" };
export const COUNCIL_TAX_BANDS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "RATES", "EXEMPT"] as const;
export const EPC_RATINGS = ["A", "B", "C", "D", "E", "F", "G", "EXEMPT"] as const;

export const councilTaxLabel = (b: string) => (b === "RATES" ? "Domestic rates" : b === "EXEMPT" ? "Exempt" : `Band ${b}`);
export const epcLabel = (r: string) => (r === "EXEMPT" ? "Exempt" : r);
