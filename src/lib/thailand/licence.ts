/** How a Thai agent's credentials are shown: Thailand has no state licence for agents. */
export function thaiLicence(company?: string | null, association?: string | null): string {
  const parts = [company ? `DBD ${company}` : "", association ?? ""].filter(Boolean);
  return parts.join(", ") || "Registered agent";
}
