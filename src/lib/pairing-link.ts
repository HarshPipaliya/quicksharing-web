const tokenPattern = /^[\w-]{32}$/;

export function pairingLink(token: string) {
  const link = new URL("/share", window.location.origin);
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
