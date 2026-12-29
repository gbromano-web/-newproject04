/**
 * How a UK agent's credentials are shown. UK agents have no licence: by law
 * they must belong to one of two approved redress schemes (Estate Agents
 * (Redress Scheme) Order 2008; letting agents in England since 2014). Letting
 * agents in Scotland are registered on the Scottish Letting Agent Register.
 */
export const REDRESS_SCHEMES = { TPO: "The Property Ombudsman", PRS: "Property Redress" } as const;
export type RedressScheme = keyof typeof REDRESS_SCHEMES;

export function ukLicence(scheme?: string | null, number?: string | null, larn?: string | null): string {
  const parts = [
    scheme && number ? `${scheme === "PRS" ? "Property Redress" : "TPO"} ${number}` : "",
    larn ? `Scottish letting agent ${larn}` : "",
  ].filter(Boolean);
  return parts.join(", ") || "Registered agent";
}
