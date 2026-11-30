import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_TOWNS, buildBookmarklet } from "../lib/scanner-script";
import { ALL_TOWNS } from "../lib/towns";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sökbot – lediga provtider hos Trafikverket" },
      {
        name: "description",
        content: "Sök igenom många provorter efter lediga körprov på en gång.",
      },
      { property: "og:title", content: "Sökbot – lediga provtider hos Trafikverket" },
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
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-foreground pt-6">
      <div className="flex items-baseline gap-4">
        <span className="font-mono text-sm text-primary">{step}</span>
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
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

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-5 py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Sökbot</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Hitta lediga körprov på flera orter samtidigt
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Sökboten körs i din egen inloggade flik hos Trafikverket. Den går igenom de orter du valt
          och visar de första lediga tiderna i en ruta på sidan.
        </p>

        <div className="mt-14 space-y-12">
          <Section step="01" title="Välj provorter">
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
            <div className="mt-4 max-h-96 overflow-y-auto rounded-sm border border-border p-2">
              <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-3">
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
      </div>
    </main>
  );
}
