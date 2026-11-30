import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { DEFAULT_TOWNS, buildBookmarklet } from "../lib/scanner-script";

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

const KEY = "sokbot-orter";

function Index() {
  const [text, setText] = useState(DEFAULT_TOWNS.join("\n"));
  const linkRef = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const saved = localStorage.getItem(KEY);
    if (saved) setText(saved);
  }, []);
  const towns = [
    ...new Set(
      text
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  const href = buildBookmarklet(towns);
  useEffect(() => {
    localStorage.setItem(KEY, text);
    // React blocks javascript: hrefs, so set it directly.
    linkRef.current?.setAttribute("href", href);
  }, [text, href]);

  return (
    <main className="min-h-screen bg-[oklch(0.97_0.02_95)] text-[oklch(0.2_0.03_250)]">
      <div className="mx-auto max-w-3xl px-5 py-14">
        <p className="text-sm font-semibold uppercase tracking-widest text-[oklch(0.55_0.17_45)]">
          Sökbot
        </p>
        <h1 className="mt-2 text-4xl font-black leading-tight sm:text-5xl">
          Hitta lediga körprov på alla orter – med ett klick
        </h1>
        <p className="mt-4 text-lg text-[oklch(0.4_0.03_250)]">
          Sökboten körs direkt i din egen inloggade flik hos Trafikverket. Den väljer en provort i
          taget, bekräftar och visar de första lediga tiderna i en ruta på sidan.
        </p>

        <section className="mt-10 rounded-2xl border-2 border-[oklch(0.2_0.03_250)] bg-white p-6">
          <h2 className="text-xl font-bold">1. Lägg till sökboten i bokmärkesfältet</h2>
          <p className="mt-2 text-[oklch(0.4_0.03_250)]">
            Dra knappen nedan till webbläsarens bokmärkesfält.
          </p>
          <a
            ref={linkRef}
            onClick={(e) => {
              e.preventDefault();
              alert(
                "Dra knappen till bokmärkesfältet och klicka på den när du är på Trafikverkets söksida.",
              );
            }}
            className="mt-4 inline-block cursor-grab rounded-xl bg-[oklch(0.65_0.19_45)] px-6 py-3 text-lg font-bold text-white shadow-[4px_4px_0_oklch(0.2_0.03_250)]"
          >
            🚗 Sök provtider ({towns.length} orter)
          </a>
        </section>

        <section className="mt-6 rounded-2xl border-2 border-[oklch(0.2_0.03_250)] bg-white p-6">
          <h2 className="text-xl font-bold">2. Kör sökningen</h2>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-[oklch(0.4_0.03_250)]">
            <li>
              Öppna{" "}
              <a
                className="font-semibold underline"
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
        </section>

        <section className="mt-6 rounded-2xl border-2 border-[oklch(0.2_0.03_250)] bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Provorter</h2>
            <button
              className="text-sm font-semibold underline"
              onClick={() => setText(DEFAULT_TOWNS.join("\n"))}
            >
              Återställ
            </button>
          </div>
          <p className="mt-1 text-sm text-[oklch(0.4_0.03_250)]">
            En ort per rad. Efter ändring: dra in knappen i bokmärkesfältet igen.
          </p>
          <label htmlFor="orter" className="sr-only">
            Provorter
          </label>
          <textarea
            id="orter"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            className="mt-3 w-full rounded-lg border-2 border-[oklch(0.85_0.02_250)] p-3 font-mono text-sm"
          />
        </section>
      </div>
    </main>
  );
}
