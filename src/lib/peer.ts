import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";

type Result = { ok: true } | { ok: false; error: string };
type CodeResult = { ok: true; token: string; expiresAt: number } | { ok: false; error: string };
type Signal = { description: RTCSessionDescriptionInit } | { candidate: RTCIceCandidateInit };
type Platform = "desktop-web" | "android-web" | "ios-web" | "mobile-web";

interface ServerEvents {
  "pair:ready": () => void;
  "pair:signal": (signal: Signal) => void;
  "pair:ended": (reason: "expired" | "disconnected") => void;
}

interface ClientEvents {
  "pair:create": (platform: Platform, reply: (result: CodeResult) => void) => void;
  "pair:join": (token: string, platform: Platform, reply: (result: Result) => void) => void;
  "pair:signal": (signal: Signal) => void;
}

interface PeerOptions {
  token?: string;
  onCode?: (token: string, expiresAt: number) => void;
  onConnecting: () => void;
  onChannel: (channel: RTCDataChannel) => void;
  onEnd: (message: string) => void;
}

function browserPlatform(): Platform {
  const agent = navigator.userAgent;
  if (/Android/i.test(agent)) return "android-web";
  if (/iPhone|iPad|iPod/i.test(agent) || (/Macintosh/i.test(agent) && navigator.maxTouchPoints > 1)) {
    return "ios-web";
  }
  return /Mobile/i.test(agent) ? "mobile-web" : "desktop-web";
}

export function connectPeer(options: PeerOptions): () => void {
  if (!("RTCPeerConnection" in window)) {
    options.onEnd("This browser does not support direct transfers. Try a current version of Chrome, Safari, Edge or Firefox.");
    return () => {};
  }

  const peer = new RTCPeerConnection({ iceServers: [] });
  const publicApiOrigin = process.env.NEXT_PUBLIC_API_URL;
  const socket: Socket<ServerEvents, ClientEvents> = io(publicApiOrigin || window.location.origin, {
    addTrailingSlash: Boolean(publicApiOrigin),
    autoConnect: false,
    reconnection: false,
    timeout: 8000,
  });
  const queuedCandidates: RTCIceCandidateInit[] = [];
  let channel: RTCDataChannel | undefined;
  let closed = false;
  let connectionTimer: ReturnType<typeof setTimeout> | undefined;
  let signalQueue = Promise.resolve();

  function close() {
    if (closed) return;
    closed = true;
    clearTimeout(connectionTimer);
    socket.disconnect();
    channel?.close();
    peer.close();
  }

  function end(message: string) {
    if (closed) return;
    close();
    options.onEnd(message);
  }

  function startConnectionTimer() {
    clearTimeout(connectionTimer);
    connectionTimer = setTimeout(() => {
      end("A direct connection could not be established. Keep both devices on the same Wi-Fi or hotspot and try a new code.");
    }, 16_000);
  }

  function attachChannel(next: RTCDataChannel) {
    channel = next;
    channel.binaryType = "arraybuffer";
    channel.onopen = () => {
      clearTimeout(connectionTimer);
      options.onChannel(next);
    };
    channel.onclose = () => end("The connection ended. Pair again to share more files.");
    channel.onerror = () => end("The direct connection was interrupted. Pair both devices again.");
  }

  peer.onicecandidate = ({ candidate }) => {
    if (candidate) socket.emit("pair:signal", { candidate: candidate.toJSON() });
  };
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === "failed") end("The direct connection failed. Check your Wi-Fi and try a new code.");
  };
  peer.ondatachannel = ({ channel: incoming }) => attachChannel(incoming);

  socket.on("connect", async () => {
    try {
      if (options.token) {
        const result = await socket.timeout(8000).emitWithAck("pair:join", options.token, browserPlatform());
        if (closed) return;
        if (!result.ok) return end(result.error);
        options.onConnecting();
        startConnectionTimer();
      } else {
        const result = await socket.timeout(8000).emitWithAck("pair:create", browserPlatform());
        if (closed) return;
        if (!result.ok) return end(result.error);
        options.onCode?.(result.token, result.expiresAt);
      }
    } catch {
      end("The pairing service did not respond. Please try again.");
    }
  });

  socket.on("pair:ready", async () => {
    options.onConnecting();
    startConnectionTimer();
    try {
      attachChannel(peer.createDataChannel("files"));
      await peer.setLocalDescription(await peer.createOffer());
      if (!closed && peer.localDescription) {
        socket.emit("pair:signal", { description: peer.localDescription.toJSON() });
      }
    } catch {
      end("Could not open a direct connection. Please try a new code.");
    }
  });

  socket.on("pair:signal", (signal) => {
    signalQueue = signalQueue.then(async () => {
      if (closed) return;
      if ("candidate" in signal) {
        if (peer.remoteDescription) await peer.addIceCandidate(signal.candidate);
        else queuedCandidates.push(signal.candidate);
        return;
      }

      await peer.setRemoteDescription(signal.description);
      for (const candidate of queuedCandidates.splice(0)) {
        await peer.addIceCandidate(candidate);
      }
      if (signal.description.type === "offer") {
        await peer.setLocalDescription(await peer.createAnswer());
        if (!closed && peer.localDescription) {
          socket.emit("pair:signal", { description: peer.localDescription.toJSON() });
        }
      }
    }).catch(() => end("The devices could not negotiate a direct connection. Please try again."));
  });

  socket.on("pair:ended", (reason) => end(reason === "expired"
    ? "This session expired. Get a new code on your computer."
    : "The other device disconnected. Pair again to share more files."));
  socket.on("connect_error", () => end("Could not reach the pairing server. Check your connection and try again."));
  socket.on("disconnect", () => end("The pairing connection was lost. Please try again."));
  socket.connect();

  return close;
}
