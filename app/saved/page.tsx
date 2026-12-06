import type { Metadata } from "next";
import SavedList from "@/components/SavedList";
import { t } from "@/lib/strings";

export const metadata: Metadata = { title: t.saved.title, robots: { index: false } };

export default function SavedPage() {
  return (
    <div className="mx-auto max-w-[60rem] px-5 py-8">
      <h1 className="m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.saved.title}</h1>
      <p className="mb-6 mt-2 max-w-xl text-muted">{t.saved.sub}</p>
      <SavedList />
    </div>
  );
}
