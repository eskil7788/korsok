import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_TOWNS, buildBookmarklet } from "../lib/scanner-script";
import { ALL_TOWNS } from "../lib/towns";
import logo from "../assets/korsok-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KörSök – lediga provtider hos Trafikverket" },
      {
        name: "description",
        content: "Sök igenom många provorter efter lediga körprov på en gång.",
      },
      { property: "og:title", content: "KörSök – lediga provtider hos Trafikverket" },
      {
        property: "og:description",
        content: "Sök igenom många provorter efter lediga körprov på en gång.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const KEY = "sokbot-valda-orter";
const DEFAULT_SELECTED = ALL_TOWNS.filter(
  (t) => DEFAULT_TOWNS.includes(t) || DEFAULT_TOWNS.includes(t.replace(/ 2$/, "")),
);

function Section({
  id,
  step,
  title,
  intro,
  children,
}: {
  id?: string;
  step: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="snap-section reveal scroll-mt-8 border-t border-border py-16 sm:py-20">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-16">
        <div>
          <span className="font-mono text-sm text-primary">{step}</span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
          {intro && <div className="mt-3 max-w-md leading-relaxed text-muted-foreground">{intro}</div>}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

const SLOGAN = "Sök flera orter med ett klick";

function Typewriter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(SLOGAN.length);
      return;
    }
    let i = 0;
    let id: ReturnType<typeof setTimeout>;
    const tick = () => {
      i += 1;
      setN(i);
      if (i < SLOGAN.length) id = setTimeout(tick, 55);
    };
    id = setTimeout(tick, 500);
    return () => clearTimeout(id);
  }, []);
  const done = n >= SLOGAN.length;
  return (
    <p className="mt-8 min-h-[2em] text-xl text-muted-foreground sm:text-2xl" aria-label={SLOGAN}>
      <span aria-hidden="true">{SLOGAN.slice(0, n)}</span>
      <span
        aria-hidden="true"
        className={`ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.15em] bg-primary ${done ? "caret" : ""}`}
      />
    </p>
  );
}

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Index() {
  const [selected, setSelected] = useState<string[]>(DEFAULT_SELECTED);
  const [filter, setFilter] = useState("");
  const linkRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (Array.isArray(saved)) setSelected(saved.filter((t) => ALL_TOWNS.includes(t)));
    } catch {
      /* ignore */
    }
  }, []);
  const towns = ALL_TOWNS.filter((t) => selected.includes(t));
  const href = buildBookmarklet(towns);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(selected));
    // React blocks javascript: hrefs, so set it directly.
    linkRef.current?.setAttribute("href", href);
  }, [selected, href]);

  const toggle = (t: string) =>
    setSelected((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]));
  const shown = ALL_TOWNS.filter((t) => t.toLowerCase().includes(filter.trim().toLowerCase()));

  useReveal();

  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="snap-section relative flex min-h-svh flex-col items-center justify-center px-5 text-center">
        <img
          src={logo.url}
          alt="KörSök"
          width={1774}
          height={887}
          className="w-full max-w-[min(90vw,640px)] select-none mix-blend-multiply"
          draggable={false}
        />
        <Typewriter />
        <button
          type="button"
          onClick={() => document.getElementById("orter")?.scrollIntoView({ behavior: "smooth" })}
          className="mt-10 rounded-sm bg-brand-green px-8 py-3.5 text-base font-semibold text-brand-green-foreground shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] active:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-green"
        >
          Kom igång
        </button>
        <div className="absolute bottom-8 h-10 w-px bg-border" aria-hidden="true" />
      </header>

      <div className="mx-auto max-w-[1360px] px-5 sm:px-8">
        <Section
          id="orter"
          step="01"
          title="Välj provorter"
          intro="Kryssa i de orter du vill söka. Dina val sparas i webbläsaren."
        >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <label htmlFor="filter" className="sr-only">
                Filtrera orter
              </label>
              <input
                id="filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filtrera orter"
                className="w-full min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
              />
              <span className="text-sm text-muted-foreground">
                {towns.length} av {ALL_TOWNS.length} valda
              </span>
            </div>
            <div className="mt-3 flex gap-4 text-sm">
              <button
                className="font-medium text-primary hover:underline"
                onClick={() => setSelected([...ALL_TOWNS])}
              >
                Välj alla
              </button>
              <button
                className="font-medium text-primary hover:underline"
                onClick={() => setSelected([])}
              >
                Rensa
              </button>
              <button
                className="font-medium text-primary hover:underline"
                onClick={() => setSelected(DEFAULT_SELECTED)}
              >
                Återställ
              </button>
            </div>
            <div className="mt-4 max-h-[28rem] overflow-y-auto rounded-sm border border-border p-2">
              <ul className="grid grid-cols-1 gap-x-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
                {shown.map((t) => (
                  <li key={t}>
                    <label className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-secondary">
                      <input
                        type="checkbox"
                        checked={selected.includes(t)}
                        onChange={() => toggle(t)}
                        className="size-4 shrink-0 accent-primary"
                      />
                      <span className="min-w-0 truncate">{t}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {shown.length === 0 && (
                <p className="p-3 text-sm text-muted-foreground">Ingen ort matchar.</p>
              )}
            </div>
        </Section>
        <Section step="02" title="Lägg till sökboten i bokmärkesfältet">
            <p className="text-muted-foreground">
              Dra knappen till webbläsarens bokmärkesfält. Har du ändrat orterna, dra in den igen.
            </p>
            <a
              ref={linkRef}
              onClick={(e) => {
                e.preventDefault();
                alert(
                  "Dra knappen till bokmärkesfältet och klicka på den när du är på Trafikverkets söksida.",
                );
              }}
              className="mt-5 inline-block cursor-grab rounded-sm bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90"
            >
              Sök provtider ({towns.length} orter)
            </a>
        </Section>
        <Section step="03" title="Kör sökningen">
            <ol className="list-decimal space-y-2 pl-5 text-muted-foreground marker:text-primary">
              <li>
                Öppna{" "}
                <a
                  className="font-medium text-foreground underline underline-offset-4"
                  href="https://fp.trafikverket.se/Boka/"
                  target="_blank"
                  rel="noreferrer"
                >
                  fp.trafikverket.se/Boka
                </a>{" "}
                och logga in med BankID.
              </li>
              <li>Välj provtyp, fordon m.m. så att söksidan är redo.</li>
              <li>
                Klicka på bokmärket. Resultaten visas uppe till höger. Klicka igen för att söka om.
              </li>
            </ol>
        </Section>
      </div>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-3">
            <img src="/favicon.png" alt="" width={24} height={24} className="size-6" />
            <span>Copyright © 2026 KörSök</span>
          </div>
          <p className="max-w-xl sm:text-right">
            KörSök är en fristående tjänst och inte en officiell del av Trafikverket.
          </p>
        </div>
      </footer>
    </main>
  );
}
