const tokenPattern = /^[\w-]{32}$/;

export function isLoopbackHostname(hostname: string) {
  return hostname === "localhost" || /^127\.\d+\.\d+\.\d+$/.test(hostname) || hostname === "[::1]";
}

export function pairingLink(token: string) {
  const link = new URL("/share", window.location.origin);
  const devHost = process.env.NEXT_PUBLIC_DEV_PAIRING_HOST;
  if (devHost && link.protocol === "http:" && isLoopbackHostname(link.hostname)) link.hostname = devHost;
  link.hash = token;
  return link.href;
}

export function pairingToken(value: string) {
  const input = value.trim();
  const base = window.location.origin;

  try {
    const link = new URL(input, base);
    if (link.origin !== base || link.pathname !== "/share") return null;
    const token = link.hash.slice(1);
    return tokenPattern.test(token) ? token : null;
  } catch {
    return null;
  }
}
