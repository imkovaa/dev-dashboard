import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  downsample,
  formatDuration,
  fuzzyScore,
  isoWeek,
  monthMatrix,
  normalizeUrl,
  shiftHue,
  sparkPath,
  streak,
  timeAgo,
  timeParts,
  toDateKey,
} from "../js/lib/utils.js";

describe("dates", () => {
  it("timeParts lit l'heure dans un autre fuseau", () => {
    const noonUtc = new Date("2026-07-01T12:00:00Z");
    assert.deepEqual(timeParts(noonUtc, "Asia/Tokyo"), { h: 21, m: 0, s: 0 });
    assert.deepEqual(timeParts(noonUtc, "America/New_York"), { h: 8, m: 0, s: 0 });
  });

  it("monthMatrix commence un lundi et couvre 6 semaines", () => {
    const days = monthMatrix(2026, 11); // décembre 2026, commence un mardi
    assert.equal(days.length, 42);
    assert.equal(toDateKey(days[0].date), "2026-11-30");
    assert.equal(days[0].inMonth, false);
    assert.equal(toDateKey(days[1].date), "2026-12-01");
    assert.equal(days[1].inMonth, true);
  });

  it("isoWeek suit la norme ISO 8601", () => {
    assert.equal(isoWeek(new Date(2026, 0, 1)), 1);
    assert.equal(isoWeek(new Date(2027, 0, 1)), 53);
    assert.equal(isoWeek(new Date(2026, 11, 4)), 49);
  });

  it("streak compte les jours consécutifs, même si aujourd'hui n'est pas encore coché", () => {
    const today = new Date(2026, 11, 4);
    const days = { "2026-12-01": true, "2026-12-02": true, "2026-12-03": true };
    assert.equal(streak(days, today), 3);
    assert.equal(streak({ ...days, "2026-12-04": true }, today), 4);
    assert.equal(streak({ "2026-12-01": true }, today), 0);
  });

  it("timeAgo et formatDuration", () => {
    const now = new Date("2026-12-04T12:00:00Z").getTime();
    assert.equal(timeAgo(now - 3 * 3600_000, now), "il y a 3 heures");
    assert.equal(timeAgo(now - 10_000, now), "à l'instant");
    assert.equal(formatDuration(25 * 60), "25:00");
    assert.equal(formatDuration(61), "01:01");
  });
});

describe("normalizeUrl", () => {
  it("ajoute https et refuse les protocoles dangereux", () => {
    assert.equal(normalizeUrl("github.com"), "https://github.com/");
    assert.equal(normalizeUrl("http://example.com/a"), "http://example.com/a");
    assert.equal(normalizeUrl("javascript:alert(1)"), null);
    assert.equal(normalizeUrl("data:text/html,x"), null);
    assert.equal(normalizeUrl("   "), null);
  });
});

describe("fuzzyScore", () => {
  it("trouve sous-chaînes et lettres dans l'ordre, sans accents", () => {
    assert.ok(fuzzyScore("meteo", "Ajouter : Météo") > 0);
    assert.ok(fuzzyScore("ajwid", "Ajouter un widget") > 0);
    assert.equal(fuzzyScore("xyz", "Paramètres"), null);
    assert.ok(fuzzyScore("param", "Paramètres") > fuzzyScore("param", "Mode : paramètres avancés"));
  });
});

describe("graphiques et couleurs", () => {
  it("sparkPath trace de gauche à droite dans le cadre", () => {
    const { line, area, min, max } = sparkPath([1, 3, 2], 100, 20, 0);
    assert.equal(line, "M0.0 20.0 L50.0 0.0 L100.0 10.0");
    assert.ok(area.endsWith("Z"));
    assert.deepEqual([min, max], [1, 3]);
    assert.equal(sparkPath([5], 100, 20).line, "");
  });

  it("downsample garde le premier et le dernier point", () => {
    const values = Array.from({ length: 100 }, (_, i) => i);
    const result = downsample(values, 5);
    assert.equal(result.length, 5);
    assert.equal(result[0], 0);
    assert.equal(result.at(-1), 99);
  });

  it("shiftHue fait tourner la teinte", () => {
    assert.equal(shiftHue("#ff0000", 120), "#00ff00");
    assert.equal(shiftHue("#ff0000", 360), "#ff0000");
  });
});
