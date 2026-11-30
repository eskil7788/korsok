export const DEFAULT_TOWNS = [
  "Östersund",
  "Sveg",
  "Ånge",
  "Järpen",
  "Mora",
  "Sundsvall",
  "Ludvika",
  "Borlänge",
  "Hammarstrand",
  "Ljusdal",
  "Malung",
  "Farsta",
  "Järfälla",
  "Upplands Väsby",
  "Södertälje",
  "Enköping",
  "Uppsala",
  "Norrtälje",
  "Nyköping",
  "Eskilstuna",
  "Flen",
  "Katrineholm",
  "Västerås",
  "Gävle",
  "Norrköping",
  "Sala",
  "Avesta",
  "Sandviken",
  "Fagersta",
  "Hedemora",
  "Falun",
  "Bollnäs",
  "Söderhamn",
  "Hudiksvall",
  "Lindesberg",
  "Örebro",
  "Kumla",
];

export type ScanResult = { ort: string; rad1: string; rad2: string };

export function formatAppointment(rad1: string, rad2: string) {
  const first = rad1.replace(/\s+/g, " ").trim();
  const second = rad2.replace(/\s+/g, " ").trim();
  if (!first || /inga lediga tider/i.test(first)) return "Inga lediga tider";

  const text = `${first} ${second === "-" ? "" : second}`.trim();
  const months: Record<string, { short: string; index: number }> = {
    jan: { short: "jan", index: 0 },
    januari: { short: "jan", index: 0 },
    feb: { short: "feb", index: 1 },
    februari: { short: "feb", index: 1 },
    mar: { short: "mar", index: 2 },
    mars: { short: "mar", index: 2 },
    apr: { short: "apr", index: 3 },
    april: { short: "apr", index: 3 },
    maj: { short: "maj", index: 4 },
    jun: { short: "jun", index: 5 },
    juni: { short: "jun", index: 5 },
    jul: { short: "jul", index: 6 },
    juli: { short: "jul", index: 6 },
    aug: { short: "aug", index: 7 },
    augusti: { short: "aug", index: 7 },
    sep: { short: "sep", index: 8 },
    september: { short: "sep", index: 8 },
    okt: { short: "okt", index: 9 },
    oktober: { short: "okt", index: 9 },
    nov: { short: "nov", index: 10 },
    november: { short: "nov", index: 10 },
    dec: { short: "dec", index: 11 },
    december: { short: "dec", index: 11 },
  };
  const weekdays: Record<string, string> = {
    sön: "söndag",
    söndag: "söndag",
    mån: "måndag",
    måndag: "måndag",
    tis: "tisdag",
    tisdag: "tisdag",
    ons: "onsdag",
    onsdag: "onsdag",
    tors: "torsdag",
    torsdag: "torsdag",
    fre: "fredag",
    fredag: "fredag",
    lör: "lördag",
    lördag: "lördag",
  };
  const weekdayOrder = ["söndag", "måndag", "tisdag", "onsdag", "torsdag", "fredag", "lördag"];
  const date = text.match(
    /(?:(söndag|sön|måndag|mån|tisdag|tis|onsdag|ons|torsdag|tors|fredag|fre|lördag|lör)\s+)?(\d{1,2})\s+(januari|jan|februari|feb|mars|mar|april|apr|maj|juni|jun|juli|jul|augusti|aug|september|sep|oktober|okt|november|nov|december|dec)\.?\s+(\d{4})/i,
  );
  const time = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);

  if (date) {
    const weekdayRaw = date[1];
    const dayRaw = date[2];
    const monthRaw = date[3];
    const yearRaw = date[4];
    if (!dayRaw || !monthRaw || !yearRaw) return first;
    const month = months[monthRaw.toLowerCase()];
    if (!month) return first;
    const day = Number(dayRaw);
    const year = Number(yearRaw);
    const weekday =
      (weekdayRaw ? weekdays[weekdayRaw.toLowerCase()] : undefined) ??
      weekdayOrder[new Date(Date.UTC(year, month.index, day)).getUTCDay()] ??
      "";
    const clock = time ? `${time[1]?.padStart(2, "0")}:${time[2]}` : "";
    return `${weekday} ${day} ${month.short} ${year}${clock ? `, ${clock}` : ""}`;
  }

  if (time && !first.includes(time[0])) return `${first}, ${time[0]}`;
  return first.length > 60 ? `${first.slice(0, 60)}…` : first;
}

export function appointmentTimestamp(appointment: string) {
  const months: Record<string, number> = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    maj: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    okt: 9,
    nov: 10,
    dec: 11,
  };
  const match = appointment
    .toLowerCase()
    .match(
      /(\d{1,2})\s+(jan|feb|mar|apr|maj|jun|jul|aug|sep|okt|nov|dec)\s+(\d{4})(?:,\s*(\d{1,2}):(\d{2}))?/,
    );
  if (!match) return null;
  const day = Number(match[1]);
  const month = months[match[2] ?? ""];
  const year = Number(match[3]);
  const hour = Number(match[4] ?? 0);
  const minute = Number(match[5] ?? 0);
  if (month === undefined || !year || !day) return null;
  return Date.UTC(year, month, day, hour, minute);
}

// Runs inside fp.trafikverket.se in the user's logged-in tab; mirrors the original Playwright flow.
async function scan(
  towns: string[],
  formatDate: typeof formatAppointment,
  getTimestamp: typeof appointmentTimestamp,
) {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
  const visible = (el: Element | null) => !!el && (el as HTMLElement).offsetParent !== null;
  const waitFor = async (fn: () => boolean, t: number) => {
    const end = Date.now() + t;
    while (Date.now() < end) {
      if (fn()) return true;
      await sleep(100);
    }
    return false;
  };
  const byText = (sel: string, txt: string) =>
    Array.from(document.querySelectorAll(sel)).find((e) => (e.textContent || "").includes(txt)) as
      HTMLElement | undefined;
  const dialog = () => $("app-location-select-dialog");
  const opener = () => $("#select-location-search") || byText("button", "Välj provort");
  const escapeHtml = (value: string) =>
    value.replace(
      /[&<>"']/g,
      (character) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#039;",
        })[character] ?? character,
    );

  document.getElementById("sokbot-results")?.remove();
  const host = document.createElement("div");
  host.id = "sokbot-results";
  host.style.cssText =
    "position:fixed;top:12px;right:12px;z-index:2147483647;width:min(440px,calc(100vw - 24px));max-height:calc(100vh - 24px);";
  const shadow = host.attachShadow({ mode: "open" });
  document.body.appendChild(host);

  const results: ScanResult[] = [];
  let running = false;
  let finished = false;
  let cancelled = false;

  const render = (status: string) => {
    const previousScroll = shadow.querySelector(".results")?.scrollTop ?? 0;
    let latest: { ort: string; date: string; timestamp: number } | null = null;
    for (const result of results) {
      const date = formatDate(result.rad1, result.rad2);
      const timestamp = getTimestamp(date);
      if (timestamp !== null && (!latest || timestamp > latest.timestamp))
        latest = { ort: result.ort, date, timestamp };
    }

    const rows = results
      .map((result, index) => {
        const date = formatDate(result.rad1, result.rad2);
        const clickable = getTimestamp(date) !== null;
        return `<div class="row"><div class="town">${escapeHtml(result.ort)}</div><div class="slot">${
          clickable
            ? `<button type="button" class="time" data-result="${index}" ${running ? "disabled" : ""} title="Sök ${escapeHtml(result.ort)} igen">${escapeHtml(date)}</button>`
            : `<span class="empty">${escapeHtml(date)}</span>`
        }</div></div>`;
      })
      .join("");

    shadow.innerHTML = `<style>
      *{box-sizing:border-box}
      .popup{display:flex;flex-direction:column;width:100%;max-height:min(760px,calc(100vh - 24px));overflow:hidden;border:1px solid #111111;border-radius:4px;background:#ffffff;color:#111111;box-shadow:0 12px 32px #0000002e;font:13px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
      .header{flex:none;display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px}
      .title{font-size:15px;font-weight:750;letter-spacing:.01em}
      .close{border:0;background:transparent;color:#555555;font-size:22px;line-height:1;cursor:pointer;padding:2px 4px}
      .status{flex:none;padding:0 16px 12px;color:#6b1420;min-height:20px}
      .results{flex:1 1 auto;min-height:120px;overflow-y:auto;overscroll-behavior:contain;border-top:1px solid #e2e2e2;border-bottom:1px solid #e2e2e2;scrollbar-color:#b5b5b5 #ffffff}
      .row{display:grid;grid-template-columns:minmax(105px,.8fr) minmax(0,1.6fr);gap:12px;align-items:start;padding:10px 16px;border-bottom:1px solid #eeeeee}
      .row:last-child{border-bottom:0}
      .town{min-width:0;font-weight:650;line-height:1.45;overflow-wrap:anywhere}
      .slot{min-width:0;line-height:1.45;white-space:normal;word-break:normal;overflow-wrap:normal}
      .time{appearance:none;display:block;width:100%;margin:0;border:0;background:transparent;padding:0;color:#6b1420;font:inherit;font-weight:650;line-height:1.45;text-align:left;white-space:normal;word-break:normal;overflow-wrap:normal;text-decoration:underline;text-decoration-color:#6b142055;text-underline-offset:3px;cursor:pointer}
      .time:hover:not(:disabled){color:#4a0d16;text-decoration-color:#4a0d16}
      .time:disabled{cursor:wait;opacity:.75}
      .empty{color:#777777}
      .blank{padding:22px 16px;color:#777777;text-align:center}
      .footer{flex:none;padding:12px 16px 14px;background:#f6f6f6}
      .latest-label{color:#666666;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
      .latest{margin-top:3px;color:#111111;font-weight:650;overflow-wrap:anywhere}
      .latest span{color:#666666;font-weight:400}
      .again{margin-top:11px;padding-top:11px;border-top:1px solid #e2e2e2}
      .question{margin-bottom:9px;color:#111111;font-weight:600}
      .actions{display:flex;gap:8px}
      .action{border-radius:3px;padding:8px 12px;font:inherit;font-weight:700;cursor:pointer}
      .primary{border:1px solid #6b1420;background:#6b1420;color:#ffffff}
      .secondary{border:1px solid #bdbdbd;background:#ffffff;color:#111111}
    </style>
    <section class="popup" role="dialog" aria-label="Sökbot resultat">
      <div class="header"><div class="title">Sökbot</div><button type="button" class="close" id="sb-x" aria-label="Stäng">×</button></div>
      <div class="status" aria-live="polite">${escapeHtml(status)}</div>
      <div class="results">${rows || '<div class="blank">Lediga tider visas här.</div>'}</div>
      <footer class="footer">
        <div class="latest-label">Senaste lediga tid</div>
        <div class="latest">${latest ? `${escapeHtml(latest.date)} <span>· ${escapeHtml(latest.ort)}</span>` : "–"}</div>
        ${finished && !running ? `<div class="again"><div class="question">Vill du söka igen?</div><div class="actions"><button type="button" class="action primary" id="sb-again">Sök igen</button><button type="button" class="action secondary" id="sb-close">Stäng</button></div></div>` : ""}
      </footer>
    </section>`;

    const resultList = shadow.querySelector(".results");
    if (resultList) resultList.scrollTop = previousScroll;
    const close = () => {
      cancelled = true;
      host.remove();
    };
    shadow.querySelector("#sb-x")?.addEventListener("click", close);
    shadow.querySelector("#sb-close")?.addEventListener("click", close);
    shadow.querySelector("#sb-again")?.addEventListener("click", () => {
      void run(towns, true);
    });
    shadow.querySelectorAll<HTMLButtonElement>("[data-result]").forEach((button) => {
      button.addEventListener("click", () => {
        const result = results[Number(button.dataset["result"])];
        if (result) void run([result.ort], false);
      });
    });
  };

  const scanTown = async (ort: string): Promise<ScanResult> => {
    const none = () => ({ ort, rad1: "Inga lediga tider", rad2: "-" });
    try {
      if (!visible(dialog())) {
        const open = opener();
        if (!open) return { ort, rad1: "Kunde inte hitta Välj provort", rad2: "-" };
        open.click();
        await waitFor(() => visible(dialog()), 6000);
      }
      await sleep(200);
      const trash = dialog()?.querySelector(".fa-trash");
      if (trash) {
        ((trash.closest("button") as HTMLElement) || (trash as HTMLElement)).click();
        await sleep(150);
      }
      const input = $("#location-search-input") as HTMLInputElement | null;
      if (input) {
        input.focus();
        input.value = ort;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
      }
      let item: HTMLElement | undefined;
      await waitFor(() => !!(item = byText("#location-container button.select-item", ort)), 2000);
      item = item || ($("#location-container button.select-item") ?? undefined);
      if (!item) {
        (dialog()?.querySelector(".fa-times") as HTMLElement | null)?.click();
        byText("app-location-select-dialog button", "Avbryt")?.click();
        return none();
      }
      item.click();
      await sleep(150);
      const panelsBefore = document.querySelector("#results-desktop");
      const before = panelsBefore ? panelsBefore.innerHTML : "";
      const confirm =
        byText("app-location-select-dialog button.btn-primary", "Bekräfta") ||
        (dialog()?.querySelector("footer .btn-primary") as HTMLElement | null);
      confirm?.click();
      await waitFor(() => !visible(dialog()), 3000);
      await sleep(300);
      await waitFor(() => !visible($("app-overlay-loader")), 10000);
      await waitFor(() => {
        const r = $("#results-desktop");
        return !!r && r.innerHTML !== before;
      }, 3000);
      await sleep(200);
      const panel = $("#results-desktop .panel");
      if (panel && visible(panel)) {
        const col = panel.querySelector(".col-9") as HTMLElement | null;
        // Read every text node so the full "onsdag 17 feb 2027, 11:30" is captured,
        // however the site splits it into elements or lines.
        const root = col && visible(col) ? col : panel;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const parts: string[] = [];
        while (walker.nextNode()) {
          const t = (walker.currentNode.textContent || "").replace(/\s+/g, " ").trim();
          if (t) parts.push(t);
        }
        const full = parts.join(" ").trim();
        return { ort, rad1: full || "Inga lediga tider", rad2: "-" };
      }
      return none();
    } catch {
      return none();
    }
  };

  const run = async (targetTowns: string[], clear: boolean) => {
    if (running || cancelled) return;
    if (!opener()) {
      finished = true;
      render("Hittade inte 'Välj provort'. Öppna söksidan och försök igen.");
      return;
    }
    running = true;
    finished = false;
    if (clear) results.length = 0;
    for (let i = 0; i < targetTowns.length; i++) {
      if (cancelled) break;
      const ort = targetTowns[i]!;
      render(
        targetTowns.length === 1
          ? `Söker ${ort} …`
          : `Söker ${i + 1}/${targetTowns.length}: ${ort} …`,
      );
      const result = await scanTown(ort);
      const existing = results.findIndex((item) => item.ort === ort);
      if (existing >= 0) results[existing] = result;
      else results.push(result);
      render(`Hämtade ${ort}`);
      await sleep(300);
    }
    running = false;
    finished = true;
    if (!cancelled) render("Klar! Klicka på en tid för att söka den orten igen.");
  };

  render("Förbereder sökning …");
  await run(towns, true);
}

export function buildBookmarklet(towns: string[]) {
  return `javascript:(${scan.toString()})(${JSON.stringify(towns)},${formatAppointment.toString()},${appointmentTimestamp.toString()});void 0`;
}
