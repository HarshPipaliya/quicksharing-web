import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} file transfer`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return new ImageResponse(
    <div style={{
      display: "flex", flexDirection: "column", justifyContent: "center", height: "100%", width: "100%",
      padding: 92, color: "#15362a", background: "#e7f5ea", fontSize: 38,
    }}>
      <span style={{ fontWeight: 700, color: "#246949" }}>{SITE_NAME}</span>
      <span style={{ fontSize: 81, fontWeight: 700, marginTop: 22, letterSpacing: -3 }}>From your phone</span>
      <span style={{ fontSize: 81, fontWeight: 700, letterSpacing: -3 }}>to your computer.</span>
      <span style={{ marginTop: 26 }}>Scan a QR code. Share files over Wi-Fi.</span>
    </div>,
    size,
  );
}
