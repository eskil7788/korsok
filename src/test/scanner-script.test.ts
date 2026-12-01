import { describe, expect, it, vi } from "vitest";

import { appointmentTimestamp, buildBookmarklet, formatAppointment } from "@/lib/scanner-script";

describe("scanner appointment formatting", () => {
  it("joins Trafikverket's separate date and time lines", () => {
    expect(formatAppointment("tisdag 27 april 2027", "08:15")).toBe("tisdag 27 apr 2027, 08:15");
  });

  it("keeps an already formatted appointment in the requested format", () => {
    expect(formatAppointment("onsdag 5 maj 2027, 09:30", "-")).toBe("onsdag 5 maj 2027, 09:30");
  });

  it("does not invent a date when no times are available", () => {
    expect(formatAppointment("Inga lediga tider", "-")).toBe("Inga lediga tider");
  });
});

describe("appointment chronology", () => {
  it("summarizes Alingsås on 2 December rather than Gislaved on 23 February", async () => {
    const appointments: Record<string, string> = {
      Alingsås: "onsdag 2 dec 2026, 14:30",
      Borås: "onsdag 9 dec 2026, 11:00",
      Falkenberg: "torsdag 3 dec 2026, 08:30",
      Gislaved: "tisdag 23 feb 2027, 08:30",
      Gällivare: "tisdag 19 jan 2027, 13:15",
    };
    vi.useFakeTimers();
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(function (this: HTMLElement) {
      return this.style.display === "none" ? null : document.body;
    });
    try {
      document.body.innerHTML = `<button id="select-location-search">Välj provort</button>
        <app-location-select-dialog style="display:none"><input id="location-search-input">
        <div id="location-container">${Object.keys(appointments).map((town) => `<button class="select-item">${town}</button>`).join("")}</div>
        <button class="btn-primary">Bekräfta</button></app-location-select-dialog>
        <div id="results-desktop"></div>`;
      const dialog = document.querySelector<HTMLElement>("app-location-select-dialog");
      const input = document.querySelector<HTMLInputElement>("#location-search-input");
      const results = document.querySelector("#results-desktop");
      if (!dialog || !input || !results) throw new Error("Missing booking fixture");
      document.querySelector("#select-location-search")?.addEventListener("click", () => {
        dialog.style.display = "block";
      });
      dialog.querySelector(".btn-primary")?.addEventListener("click", () => {
        dialog.style.display = "none";
        results.innerHTML = `<div class="panel">${appointments[input.value]}</div>`;
      });
      window.eval(buildBookmarklet(Object.keys(appointments)).replace(/^javascript:/, ""));
      await vi.runAllTimersAsync();
      const summary = document.getElementById("sokbot-results")?.shadowRoot?.querySelector(".latest");
      expect(summary?.textContent).toBe("onsdag 2 dec 2026, 14:30 · Alingsås");
    } finally {
      vi.restoreAllMocks();
      vi.useRealTimers();
      document.body.innerHTML = "";
    }
  });

  it("sorts the later appointment after the earlier one", () => {
    const earlier = appointmentTimestamp("tisdag 27 apr 2027, 08:15");
    const later = appointmentTimestamp("onsdag 5 maj 2027, 09:30");

    expect(earlier).toBe(Date.UTC(2027, 3, 27, 8, 15));
    expect(later).toBe(Date.UTC(2027, 4, 5, 9, 30));
    expect(later).toBeGreaterThan(earlier!);
  });

  it("does not treat an empty result as an appointment", () => {
    expect(appointmentTimestamp("Inga lediga tider")).toBeNull();
  });
});

describe("bookmarklet", () => {
  it("contains the scanner and both date helpers", () => {
    const bookmarklet = buildBookmarklet(["Östersund"]);

    expect(bookmarklet).toContain('["Östersund"],function formatAppointment');
    expect(bookmarklet).toContain("function appointmentTimestamp");
  });
});

describe("full panel text", () => {
  it("formats a date read from the whole result panel", () => {
    expect(
      formatAppointment("Bollnäs Onsdag 17 februari 2027 kl. 11:30 Ledig tid Boka", "-"),
    ).toBe("onsdag 17 feb 2027, 11:30");
  });
});
