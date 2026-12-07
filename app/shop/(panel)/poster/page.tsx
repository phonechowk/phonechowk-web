import { redirect } from "next/navigation";
import BackLink from "@/components/BackLink";
import PrintButton from "@/components/PrintButton";
import { qrSvg, shopPageUrl } from "@/lib/shopQr";
import { requireApprovedShop } from "@/lib/shopSession";
import { t } from "@/lib/strings";

// A printable A4 poster for the shop window: shop name, a QR code to the shop's PhoneChowk page.
// The poster is always white and black (so it prints well), whatever the screen's light or dark mode.
// All sizes use "cqw" (a percentage of the poster's own width), so the preview and the print match.
const PRINT_CSS = `
@page { size: A4; margin: 0; }
@media print {
  header, footer, nav[aria-label="Shop"], .print-hide { display: none !important; }
  html, body { background: #fff !important; }
  main, .poster-wrap { max-width: none !important; margin: 0 !important; padding: 0 !important; }
  .poster { width: 210mm !important; height: 297mm !important; max-width: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
}
`;

export default async function PosterPage() {
  const { supabase, shop } = await requireApprovedShop();
  const { data } = await supabase.from("shops").select("slug").eq("id", shop.id).maybeSingle();
  const slug = (data as { slug?: string } | null)?.slug;
  if (!slug) redirect("/shop");

  const url = shopPageUrl(slug);
  const svg = await qrSvg(url);
  const p = t.shop.poster;
  const shown = url.replace(/^https?:\/\//, "");

  return (
    <div className="poster-wrap max-w-xl">
      <style>{PRINT_CSS}</style>
      <div className="print-hide">
        <BackLink href="/shop" label={t.shop.navDashboard} history={false} />
        <h1 className="m-0 text-3xl font-extrabold tracking-tight">{p.title}</h1>
        <p className="mb-4 mt-2 text-muted">{p.intro}</p>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <PrintButton label={p.print} />
          <p className="m-0 text-sm text-muted">{p.printHelp}</p>
        </div>
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <a className="btn-ghost" href={`/shops/${slug}/qr.png?type=poster&download=1`} download>{p.downloadPoster}</a>
          <a className="btn-ghost" href={`/shops/${slug}/qr.png?type=qr&download=1`} download>{p.downloadQr}</a>
          <p className="m-0 text-sm text-muted">{p.downloadHelp}</p>
        </div>
      </div>

      <div
        className="poster mx-auto flex aspect-[210/297] w-full max-w-[26rem] flex-col items-center justify-between overflow-hidden rounded-2xl border border-line bg-white text-center text-[#14181F]"
        style={{ containerType: "inline-size", padding: "7cqw" }}
      >
        <div className="flex flex-col items-center" style={{ gap: "3cqw" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/phonechowk-header-light.svg" alt="PhoneChowk" style={{ height: "9cqw", width: "auto" }} />
          <p className="m-0 font-bold" style={{ fontSize: "3.6cqw", color: "#C2570C" }}>{p.verified}</p>
        </div>

        <div className="flex flex-col items-center" style={{ gap: "2.5cqw" }}>
          <p className="m-0 font-extrabold leading-tight" style={{ fontSize: "9cqw" }}>{shop.name}</p>
          <p className="m-0" style={{ fontSize: "4.2cqw", color: "#555" }}>{shop.area}</p>
        </div>

        <div className="flex flex-col items-center" style={{ gap: "4cqw" }}>
          <div
            role="img"
            aria-label={p.qrLabel}
            className="bg-white"
            style={{ width: "58cqw", height: "58cqw", padding: "3cqw", border: "0.8cqw solid #FF8A3D", borderRadius: "4cqw" }}
            dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg style="width:100%;height:100%;display:block" ') }}
          />
          <p className="m-0 font-extrabold leading-snug" style={{ fontSize: "6.4cqw" }}>{p.scan}</p>
        </div>

        <div className="flex flex-col items-center" style={{ gap: "1.5cqw" }}>
          <p className="m-0 font-semibold" style={{ fontSize: "3.6cqw", wordBreak: "break-all" }}>{shown}</p>
          <p className="m-0" style={{ fontSize: "3cqw", color: "#555" }}>{p.footer}</p>
        </div>
      </div>
    </div>
  );
}
