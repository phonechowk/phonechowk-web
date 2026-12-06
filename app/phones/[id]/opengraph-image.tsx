import { ImageResponse } from "next/og";
import { UUID_RE, discount, formatPkr, ramText } from "@/lib/format";
import { getListing } from "@/lib/listings";

// The picture WhatsApp, Facebook and others show when a phone link is shared.
// Kept small (800x420) so WhatsApp accepts it.
export const alt = "Used phone on PhoneChowk";
export const size = { width: 800, height: 420 };
export const contentType = "image/png";

async function photo(url: string | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > 1_500_000) return null;
    return `data:${type.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return null; // no photo is fine: the card still shows name and price
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = UUID_RE.test(id) ? await getListing(id) : null;
  const name = l ? `${l.brand} ${l.model}` : "PhoneChowk";
  const img = l ? await photo(l.images[0]) : null;
  const off = l ? discount(l.pricePkr, l.comparePricePkr) : null;
  const specs = l
    ? [l.ramGb ? `${ramText(l.ramGb, l.ramExtraGb)} RAM` : "", l.storageGb ? `${l.storageGb} GB` : "", `${l.condition}/10`].filter(Boolean).join("  ·  ")
    : "";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FFF3EA", fontFamily: "sans-serif" }}>
        <div style={{ width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center", background: "#FFE2CC" }}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} width={420} height={420} style={{ objectFit: "contain" }} alt="" />
          ) : (
            <div style={{ fontSize: 120, color: "#FF8A3D", display: "flex" }}>PC</div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: 32 }}>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#FF8A3D" }}>PhoneChowk</div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 40, fontWeight: 800, color: "#14181F", lineHeight: 1.15 }}>{name}</div>
            {specs && <div style={{ display: "flex", fontSize: 24, color: "#5B6470", marginTop: 8 }}>{specs}</div>}
            {l && <div style={{ display: "flex", fontSize: 52, fontWeight: 800, color: "#14181F", marginTop: 16 }}>{formatPkr(l.pricePkr)}</div>}
            {off && <div style={{ display: "flex", fontSize: 24, fontWeight: 700, color: "#B4501A", marginTop: 4 }}>{`${off.percent}% off`}</div>}
          </div>
          <div style={{ display: "flex", fontSize: 22, color: "#5B6470" }}>{l ? `${l.shop.name}, ${l.shop.area}` : "Verified used phones"}</div>
        </div>
      </div>
    ),
    size,
  );
}
