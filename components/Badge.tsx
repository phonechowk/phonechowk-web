import type { ReactNode } from "react";

type Tone = "neutral" | "brand" | "dark";

const tones: Record<Tone, string> = {
  neutral: "border-line bg-surface text-ink",
  brand: "border-transparent bg-brand text-[#14181f]",
  dark: "border-transparent bg-[#14181f] text-white",
};

export default function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}
