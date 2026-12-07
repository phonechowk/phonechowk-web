import QRCode from "qrcode";
import { SITE_URL } from "@/lib/siteUrl";

// The QR code of a shop's public page. Used by the shop poster, the shop's public page and the image download.
export const shopPageUrl = (slug: string) => `${SITE_URL}/shops/${slug}`;

// The QR as SVG text (sharp at any size). width/height are written in, because some renderers need them.
export async function qrSvg(url: string, size?: number): Promise<string> {
  const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#14181F", light: "#FFFFFF" } });
  return size ? svg.replace("<svg ", `<svg width="${size}" height="${size}" `) : svg;
}

export const svgDataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

// The PhoneChowk pin logo, kept here so the image route does not need to read files.
export const LOGO_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96"><rect width="96" height="96" rx="22" fill="#FF8A3D"/><path d="M48 18 A22 22 0 0 1 70 40 C70 56 48 78 48 78 C48 78 26 56 26 40 A22 22 0 0 1 48 18 Z" fill="#FFFFFF"/><rect x="40" y="29" width="16" height="24" rx="4" fill="#FF8A3D"/></svg>';
