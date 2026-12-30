/**
 * How a Malaysian agent's credentials are shown. Malaysia's estate agency board
 * (BOVAEA / LPPEH) requires every advert to show the agent's registration
 * number (REN, REA or PEA) and the firm's registration number.
 */
export function myLicence(agent?: string | null, firm?: string | null): string {
  const parts = [agent?.trim(), firm?.trim() ? `firm ${firm.trim()}` : ""].filter(Boolean);
  return parts.join(", ") || "Registered agent";
}
