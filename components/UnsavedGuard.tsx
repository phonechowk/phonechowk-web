"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { t } from "@/lib/strings";

// Put inside a <Form warnUnsaved>. When the person has changed something and not saved yet,
// leaving the page (phone back button, the back arrow, any link, closing the tab) first asks
// "Leave without saving?" with Stay and Leave. It compares the form with how it looked on load,
// so changing something back to how it was is not counted as a change.
type Pending = { kind: "href"; href: string } | { kind: "back" };

function snapshot(form: HTMLFormElement): string {
  const parts: string[] = [];
  new FormData(form).forEach((v, k) => parts.push(`${k}=${typeof v === "string" ? v : `${v.name}:${v.size}`}`));
  return parts.join("&");
}

export default function UnsavedGuard() {
  const router = useRouter();
  const marker = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<Pending | null>(null);
  const live = useRef({ dirty: false, pushed: false, ignorePop: false, leaving: false });

  useEffect(() => {
    const form = marker.current?.closest("form");
    if (!form) return;
    const st = live.current;
    let initial = "";
    const first = window.setTimeout(() => { initial = snapshot(form); }, 150);

    const recheck = () => {
      window.setTimeout(() => {
        if (!initial) return;
        st.dirty = snapshot(form) !== initial;
        // One extra history step lets us catch the phone's back button.
        if (st.dirty && !st.pushed) {
          history.pushState(history.state, "", location.href);
          st.pushed = true;
        }
      }, 80);
    };
    const events = ["input", "change", "click", "keyup"] as const;
    events.forEach((e) => form.addEventListener(e, recheck));

    const ask = (p: Pending) => {
      pending.current = p;
      if (!dialog.current?.open) dialog.current?.showModal();
    };

    const onClick = (e: MouseEvent) => {
      if (!st.dirty || st.leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return; // other sites: the browser's own warning handles it
      if (url.pathname === location.pathname && url.search === location.search) return;
      e.preventDefault();
      e.stopPropagation();
      ask({ kind: "href", href: url.pathname + url.search + url.hash });
    };
    document.addEventListener("click", onClick, true);

    const onPop = () => {
      if (st.ignorePop) { st.ignorePop = false; return; }
      if (!st.pushed) return;
      if (st.dirty && !st.leaving) {
        history.pushState(history.state, "", location.href); // stay on this page
        ask({ kind: "back" });
      } else {
        st.pushed = false; // nothing to protect any more: go back for real
        history.back();
      }
    };
    window.addEventListener("popstate", onPop);

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (st.dirty && !st.leaving) { e.preventDefault(); e.returnValue = ""; }
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    // Saving is not "leaving": remove our extra step so the Back button works normally afterwards.
    const onSubmit = (e: Event) => {
      if (e.target !== form || e.defaultPrevented) return;
      st.leaving = true;
      if (st.pushed) { st.pushed = false; st.ignorePop = true; history.back(); }
    };
    document.addEventListener("submit", onSubmit);

    return () => {
      window.clearTimeout(first);
      events.forEach((e) => form.removeEventListener(e, recheck));
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  function stay() {
    pending.current = null;
    dialog.current?.close();
  }

  function leave() {
    const st = live.current;
    const p = pending.current;
    st.leaving = true;
    dialog.current?.close();
    if (p?.kind === "href") {
      if (st.pushed) {
        st.pushed = false;
        st.ignorePop = true;
        history.back();
        window.setTimeout(() => router.push(p.href), 80);
      } else router.push(p.href);
    } else {
      st.pushed = false;
      history.go(-2); // our extra step, then the page we came from
    }
  }

  return (
    <>
      <span ref={marker} hidden />
      <dialog
        ref={dialog}
        aria-labelledby="unsaved-title"
        onCancel={(e) => { e.preventDefault(); stay(); }}
        onClick={(e) => { if (e.target === dialog.current) stay(); }}
        className="m-0 mt-auto w-full max-w-none rounded-t-2xl border border-line bg-bg p-0 text-ink backdrop:bg-black/60 sm:m-auto sm:max-w-md sm:rounded-2xl"
      >
        <div className="grid gap-3 p-5">
          <h2 id="unsaved-title" className="m-0 text-xl font-extrabold">{t.form.unsavedTitle}</h2>
          <p className="m-0 text-muted">{t.form.unsavedBody}</p>
          <button type="button" onClick={stay} className="btn">{t.form.unsavedStay}</button>
          <button type="button" onClick={leave} className="inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-line bg-bg px-4 font-bold text-red-700 dark:text-red-400">{t.form.unsavedLeave}</button>
        </div>
      </dialog>
    </>
  );
}
