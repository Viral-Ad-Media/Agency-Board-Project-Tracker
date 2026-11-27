import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)",
          borderRadius: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            width: "16px",
            height: "16px",
            gap: "2px",
          }}
        >
          <div style={{ width: "7px", height: "7px", borderRadius: "2px", background: "#ffffff" }} />
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "2px",
              background: "rgba(255,255,255,0.65)",
            }}
          />
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "2px",
              background: "rgba(255,255,255,0.65)",
            }}
          />
          <div style={{ width: "7px", height: "7px", borderRadius: "2px", background: "#ffffff" }} />
        </div>
      </div>
    ),
    size,
  );
}
