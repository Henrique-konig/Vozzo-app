import { ImageResponse } from "next/og";

const SIZES = { "192": 192, "512": 512, maskable: 512, badge: 96, apple: 180 } as const;
type Name = keyof typeof SIZES;

export const dynamic = "force-static";
export const generateStaticParams = () => Object.keys(SIZES).map((name) => ({ name }));

/** App icons rendered at build time (no binary assets in the repo). */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const size = SIZES[name as Name] ?? 192;
  const pad = name === "maskable" ? size * 0.2 : 0; // safe zone
  const badge = name === "badge";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: badge ? "transparent" : "linear-gradient(135deg,#6d4aff,#ff6a3d)", borderRadius: name === "maskable" || badge ? 0 : size * 0.22 }}>
        <svg width={size - pad * 2} height={size - pad * 2} viewBox="0 0 32 32">
          <path d="M8 10l8 13 8-13" fill="none" stroke="white" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
