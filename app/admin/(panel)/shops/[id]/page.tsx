import BackLink from "@/components/BackLink";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UUID_RE, safeUrl, waLink } from "@/lib/format";
import { createSessionClient } from "@/lib/session";
import SubmitButton from "@/components/SubmitButton";
import { reviewShop } from "../actions";

type Params = Promise<{ id: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminShop({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID_RE.test(id)) notFound();
  const supabase = await createSessionClient();
  const { data: shop } = await supabase
    .from("shops")
    .select("id,name,phone,whatsapp,area,address,maps_url,status,rejection_reason,created_at,cities(name)")
    .eq("id", id)
    .maybeSingle();
  if (!shop) notFound();
  const { data: kyc } = await supabase.from("shop_kyc").select("cnic_front_path,cnic_back_path,shop_photo_path,submitted_at").eq("shop_id", id).maybeSingle();

  // KYC files are private. We make short links (valid 5 minutes) just for this page view.
  // They are shown only to this admin and never logged.
  async function sign(path: string | null | undefined) {
    if (!path) return null;
    const { data } = await supabase.storage.from("kyc").createSignedUrl(path, 300);
    return data?.signedUrl ?? null;
  }
  const docs: [string, string | null][] = [
    ["CNIC front", await sign(kyc?.cnic_front_path)],
    ["CNIC back", await sign(kyc?.cnic_back_path)],
    ["Shop photo", await sign(kyc?.shop_photo_path)],
  ];
  const city = (shop as unknown as { cities: { name: string } | null }).cities?.name;
  const maps = safeUrl(shop.maps_url);
  const contact = shop.whatsapp ?? shop.phone;

  const btn = (decision: string, label: string, primary = false) => (
    <SubmitButton name="decision" value={decision} pendingText="Saving..." className={primary ? "btn" : "btn-ghost"}>{label}</SubmitButton>
  );

  return (
    <div className="max-w-2xl">
      <BackLink href="/admin/shops" label="All shops" history={false} />
      <h1 className="m-0 mt-3 text-3xl font-extrabold tracking-tight">{shop.name}</h1>
      <p className="m-0 mt-1 text-muted">Status: <strong className="text-ink">{shop.status}</strong>{shop.rejection_reason ? ` (${shop.rejection_reason})` : ""}</p>
      {sp.ok && <p role="status" className="mt-3 rounded-xl border border-line bg-surface p-3 font-semibold">{sp.ok === "edited" ? "Details saved." : `Done. Shop is now: ${String(sp.ok)}`}</p>}
      {sp.err && (
        <div role="alert" className="mt-3 rounded-xl border border-line bg-surface p-3">
          <p className="m-0 font-semibold">{sp.err === "bad_request" ? "The button sent something unexpected. Please try again." : "The change could not be saved."}</p>
          {typeof sp.d === "string" && <p className="m-0 mt-1 break-words text-xs text-muted">Technical detail: {sp.d.slice(0, 160)}</p>}
        </div>
      )}

      <dl className="m-0 mt-4 divide-y divide-line rounded-2xl border border-line bg-surface">
        {[
          ["City / area", `${city ?? ""}, ${shop.area}`],
          ["Phone", shop.phone],
          ["WhatsApp", shop.whatsapp ?? "same as phone"],
          ["Address", shop.address ?? ""],
        ].filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted">{k}</dt><dd className="m-0 text-right font-semibold">{v}</dd></div>
        ))}
      </dl>
      <p className="mt-3"><Link href={`/admin/shops/${shop.id}/edit`} className="btn-ghost">Edit details and documents</Link></p>
      <p className="mt-3 flex flex-wrap gap-4">
        <a className="font-semibold text-link underline" href={waLink(contact, `Hi ${shop.name}, this is PhoneChowk about your shop.`)} target="_blank" rel="noopener noreferrer">Message on WhatsApp</a>
        {maps && <a className="font-semibold text-link underline" href={maps} target="_blank" rel="noopener noreferrer">Open map link</a>}
      </p>

      <h2 className="mb-2 mt-6 text-xl font-bold">Documents (private)</h2>
      {!kyc && <p className="text-muted">No documents uploaded.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {docs.map(([label, url]) => (
          <figure key={label} className="m-0">
            <figcaption className="mb-1 text-sm font-semibold">{label}</figcaption>
            {url ? (
              <a href={url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={label} className="aspect-[4/3] w-full rounded-xl border border-line object-cover" />
              </a>
            ) : (
              <div className="grid aspect-[4/3] place-items-center rounded-xl border border-dashed border-line text-sm text-muted">Missing</div>
            )}
          </figure>
        ))}
      </div>

      <form action={reviewShop} className="mt-6 grid gap-3">
        <input type="hidden" name="id" value={shop.id} />
        <div>
          <label className="label" htmlFor="reason">Reason (shown to the shop if you reject or suspend)</label>
          <input id="reason" name="reason" maxLength={300} className="field" />
        </div>
        <div className="flex flex-wrap gap-3">
          {shop.status !== "approved" && btn("approved", "Approve", true)}
          {shop.status !== "rejected" && btn("rejected", "Reject")}
          {shop.status === "approved" && btn("suspended", "Suspend")}
          {shop.status !== "pending" && btn("pending", "Back to pending")}
        </div>
      </form>
    </div>
  );
}
