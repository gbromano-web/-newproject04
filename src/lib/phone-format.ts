/** "+639171234567" → "+63 917 123 4567"; other numbers in groups. Shared by server and browser. */
export const prettyPhone = (n: string) =>
  n.startsWith("+63") && n.length === 13 ? `+63 ${n.slice(3, 6)} ${n.slice(6, 9)} ${n.slice(9)}`
  : n.startsWith("+971") && n.length === 13 ? `+971 ${n.slice(4, 6)} ${n.slice(6, 9)} ${n.slice(9)}`
  : n.replace(/^(\+\d{1,3})(\d{3})(\d{3})(\d+)$/, "$1 $2 $3 $4");

/** What a page may show before a visitor asks for the number: country code and first group only. */
export const phoneHint = (n: string) => {
  const parts = prettyPhone(n).split(" ");
  return parts.length > 2 ? [parts[0], parts[1], ...parts.slice(2).map((p) => "•".repeat(p.length))].join(" ") : "•••";
};
