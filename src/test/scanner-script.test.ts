import { describe, expect, it } from "vitest";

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
