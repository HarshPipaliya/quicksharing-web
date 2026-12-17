import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: 64, height: 64, borderRadius: 16, background: "#276bfd", display: "flex",
      alignItems: "center", justifyContent: "center", flexDirection: "column", color: "white", fontSize: 38, lineHeight: 0.46 }}>
      <span>→</span><span>←</span>
    </div>,
    size,
  );
}
