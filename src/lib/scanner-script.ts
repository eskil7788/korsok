export const DEFAULT_TOWNS = [
  "Östersund","Sveg","Ånge","Järpen","Mora","Sundsvall","Ludvika","Borlänge","Hammarstrand","Ljusdal",
  "Malung","Farsta","Järfälla","Upplands Väsby","Södertälje","Enköping","Uppsala","Norrtälje","Nyköping",
  "Eskilstuna","Flen","Katrineholm","Västerås","Gävle","Norrköping","Sala","Avesta","Sandviken","Fagersta",
  "Hedemora","Falun","Bollnäs","Söderhamn","Hudiksvall","Lindesberg","Örebro","Kumla",
];

// Runs inside fp.trafikverket.se in the user's logged-in tab; mirrors the original Playwright flow.
async function scan(towns: string[]) {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const $ = (s: string) => document.querySelector(s) as HTMLElement | null;
  const visible = (el: Element | null) => !!el && (el as HTMLElement).offsetParent !== null;
  const waitFor = async (fn: () => boolean, t: number) => {
    const end = Date.now() + t;
    while (Date.now() < end) { if (fn()) return true; await sleep(100); }
    return false;
  };
  const byText = (sel: string, txt: string) =>
    Array.from(document.querySelectorAll(sel)).find((e) => (e.textContent || "").includes(txt)) as HTMLElement | undefined;
  const dialog = () => $("app-location-select-dialog");

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;top:12px;right:12px;z-index:999999;width:420px;max-height:85vh;overflow:auto;background:#0f172a;color:#f8fafc;font:13px system-ui;padding:14px;border-radius:10px;box-shadow:0 10px 30px #0008";
  document.body.appendChild(box);
  const results: { ort: string; rad1: string; rad2: string }[] = [];
  const render = (status: string) => {
    box.innerHTML = `<div style="display:flex;justify-content:space-between;margin-bottom:8px"><b>Sökbot</b><button id="sb-x" style="background:none;border:0;color:#fff;cursor:pointer">✕</button></div><div style="margin-bottom:8px;color:#facc15">${status}</div><table style="width:100%;border-collapse:collapse">${results
      .map((r) => `<tr style="border-top:1px solid #334155"><td style="padding:4px 6px 4px 0;font-weight:600">${r.ort}</td><td style="padding:4px 0;${r.rad1 === "Inga lediga tider" ? "color:#94a3b8" : "color:#4ade80"}">${r.rad1}${r.rad2 !== "-" ? `<br><span style="color:#94a3b8">${r.rad2}</span>` : ""}</td></tr>`)
      .join("")}</table>`;
    (box.querySelector("#sb-x") as HTMLElement).onclick = () => box.remove();
  };

  const opener = () => $("#select-location-search") || byText("button", "Välj provort");
  if (!opener()) { render("Hittade inte 'Välj provort'. Öppna söksidan (provtyp, fordon valt) och klicka igen."); return; }

  for (let i = 0; i < towns.length; i++) {
    const ort = towns[i]!;
    render(`Söker ${i + 1}/${towns.length}: ${ort} …`);
    const none = () => results.push({ ort, rad1: "Inga lediga tider", rad2: "-" });
    try {
      if (!visible(dialog())) { opener()?.click(); await waitFor(() => visible(dialog()), 6000); }
      await sleep(200);
      const trash = dialog()?.querySelector(".fa-trash");
      if (trash) { ((trash.closest("button") as HTMLElement) || (trash as HTMLElement)).click(); await sleep(150); }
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
        none(); continue;
      }
      item.click();
      await sleep(150);
      const panelsBefore = document.querySelector("#results-desktop");
      const before = panelsBefore ? panelsBefore.innerHTML : "";
      const confirm = byText("app-location-select-dialog button.btn-primary", "Bekräfta") ||
        (dialog()?.querySelector("footer .btn-primary") as HTMLElement | null);
      confirm?.click();
      await waitFor(() => !visible(dialog()), 3000);
      await sleep(300);
      await waitFor(() => !visible($("app-overlay-loader")), 10000);
      await waitFor(() => { const r = $("#results-desktop"); return !!r && r.innerHTML !== before; }, 3000);
      await sleep(200);
      const panel = $("#results-desktop .panel");
      if (panel && visible(panel)) {
        const col = panel.querySelector(".col-9") as HTMLElement | null;
        const lines = ((col && visible(col) ? col : panel).innerText || "").split("\n").map((s) => s.trim()).filter(Boolean);
        results.push({ ort, rad1: lines[0] ?? "Inga lediga tider", rad2: lines[1] ?? ort });
      } else none();
    } catch { none(); }
    await sleep(300);
  }
  render("Klar! Klicka på bokmärket igen för att söka om.");
}

export function buildBookmarklet(towns: string[]) {
  return `javascript:(${scan.toString()})(${JSON.stringify(towns)});void 0`;
}
