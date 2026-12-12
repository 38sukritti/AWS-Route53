export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function formatUtcTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return iso;
  }
}

export function extractSubdomainPrefix(fqdn: string, zoneDomain: string): string {
  const cleanFqdn = fqdn.toLowerCase().replace(/\.+$/, "");
  const cleanZone = zoneDomain.toLowerCase().replace(/\.+$/, "");
  if (cleanFqdn === cleanZone) return "";
  const suffix = `.${cleanZone}`;
  if (cleanFqdn.endsWith(suffix)) {
    return cleanFqdn.slice(0, -suffix.length);
  }
  return cleanFqdn;
}
