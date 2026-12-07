import { ImageResponse } from "next/og";
import { getShopProfile } from "@/lib/listings";
import { LOGO_SVG, qrSvg, shopPageUrl, svgDataUri } from "@/lib/shopQr";
import { t } from "@/lib/strings";

// The shop's QR as a PNG picture that anyone can save and share (public, like the shop page itself).
//   /shops/<slug>/qr.png?type=poster   whole A4 poster (default)
//   /shops/<slug>/qr.png?type=qr       the QR code only (square)
//   add &download=1 to save the file instead of showing it
const SLUG_RE = /^[a-z0-9-]{1,60}$/;
const ORANGE = "#FF8A3D";
const INK = "#14181F";
const GREY = "#555555";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = SLUG_RE.test(slug) ? await getShopProfile(slug) : null;
  if (!shop) return new Response("Not found", { status: 404 });

  const url = new URL(req.url);
  const poster = url.searchParams.get("type") !== "qr";
  const link = shopPageUrl(shop.slug);
  const shown = link.replace(/^https?:\/\//, "");
  const p = t.shop.poster;

  const qrSize = poster ? 700 : 760;
  const qr = svgDataUri(await qrSvg(link, qrSize));
  const logo = svgDataUri(LOGO_SVG);

  const qrBox = (
    <div style={{ display: "flex", padding: poster ? 36 : 40, background: "#fff", border: `${poster ? 10 : 10}px solid ${ORANGE}`, borderRadius: 48 }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={qr} width={qrSize} height={qrSize} alt="" />
    </div>
  );

  const image = poster ? (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", background: "#fff", padding: 90, fontFamily: "sans-serif", color: INK }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={110} height={110} alt="" />
          <div style={{ display: "flex", fontSize: 76, fontWeight: 800, marginLeft: 24 }}>PhoneChowk</div>
        </div>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#C2570C", marginTop: 26 }}>{p.verified}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "flex", fontSize: shop.name.length > 22 ? 86 : 108, fontWeight: 800, lineHeight: 1.1, textAlign: "center", justifyContent: "center" }}>{shop.name}</div>
        <div style={{ display: "flex", fontSize: 46, color: GREY, marginTop: 20 }}>{shop.area}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {qrBox}
        <div style={{ display: "flex", fontSize: 68, fontWeight: 800, marginTop: 44 }}>{p.scan}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>{shown}</div>
        <div style={{ display: "flex", fontSize: 30, color: GREY, marginTop: 14, textAlign: "center" }}>{p.footerShort}</div>
      </div>
    </div>
  ) : (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fff", fontFamily: "sans-serif", color: INK }}>
      {qrBox}
      <div style={{ display: "flex", fontSize: 52, fontWeight: 800, marginTop: 36, textAlign: "center", justifyContent: "center", padding: "0 60px" }}>{shop.name}</div>
    </div>
  );

  const res = new ImageResponse(image, poster ? { width: 1240, height: 1754 } : { width: 1000, height: 1100 });
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");
  if (url.searchParams.get("download") === "1") {
    headers.set("Content-Disposition", `attachment; filename="phonechowk-${shop.slug}-${poster ? "poster" : "qr"}.png"`);
  }
  return new Response(res.body, { status: 200, headers });
}
