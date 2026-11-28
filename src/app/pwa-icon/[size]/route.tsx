import { ImageResponse } from "next/og";

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size: rawSize } = await params;
  const size = Number(rawSize);
  if (size !== 192 && size !== 512) return new Response("Unsupported icon size", { status: 404 });
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#171b16" }}>
      <svg width="100" height="100" viewBox="0 0 100 100" style={{ width: "82%", height: "82%" }}>
        <g stroke="#c9f27b" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M38 59 L76 19" />
          <path d="M62 59 L24 19" />
          <circle cx="31" cy="71" r="11" />
          <circle cx="69" cy="71" r="11" />
        </g>
      </svg>
    </div>,
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}
