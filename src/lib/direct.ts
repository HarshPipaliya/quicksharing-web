import type { DirectInfo, SharedFile } from "@/lib/files";

/** A verified connection to the phone's own file server on the local network. */
export interface DirectLink { base: string; token: string }

/** Resolves true when the phone answers. Never rejects: a slow or blocked phone simply means "not reachable". */
async function ping(base: string, token: string): Promise<boolean> {
  const controller = new AbortController();
  // Chrome may show a one-time "access devices on your local network" prompt, so allow time to answer it.
  const timer = setTimeout(() => controller.abort("timeout"), 20_000);
  try {
    // `targetAddressSpace` makes Chrome ask once for permission to reach devices on the local network.
    const options = { signal: controller.signal, cache: "no-store", targetAddressSpace: "local" } as RequestInit;
    const response = await fetch(`${base}/ping?k=${token}`, options);
    return response.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Finds which of the phone's addresses this computer can reach. Resolves to null when none works. */
export function connectDirect(info: DirectInfo): Promise<DirectLink | null> {
  return new Promise((resolve) => {
    let pending = info.addresses.length;
    for (const address of info.addresses) {
      const base = `http://${address}:${info.port}`;
      void ping(base, info.token).then((ok) => {
        if (ok) resolve({ base, token: info.token });
        else if (--pending === 0) resolve(null);
      });
    }
  });
}

function query(link: DirectLink, version: number, extra = "") {
  return `k=${link.token}&v=${version}${extra}`;
}

export function directThumbUrl(link: DirectLink, file: SharedFile, version: number) {
  return `${link.base}/thumb/${encodeURIComponent(file.id)}?${query(link, version)}`;
}

export function directPreviewUrl(link: DirectLink, file: SharedFile, version: number, original = false) {
  return `${link.base}/${original ? "file" : "preview"}/${encodeURIComponent(file.id)}?${query(link, version)}`;
}

export function directDownloadUrl(link: DirectLink, file: SharedFile, version: number) {
  return `${link.base}/file/${encodeURIComponent(file.id)}?${query(link, version, "&dl=1")}`;
}

export function directUploadUrl(link: DirectLink, file: File) {
  const type = file.type || "application/octet-stream";
  return `${link.base}/upload?k=${link.token}&name=${encodeURIComponent(file.name)}&type=${encodeURIComponent(type)}`;
}
