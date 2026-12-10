// The CC BY tracks are only licensed if the artist is named where people can
// reach it. Settings > Music Credits does that inside the app; support.html does it
// on the open web (and from the App Store listing's support link). This keeps the
// two lists from drifting when a track is added or removed.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const app = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
const support = fs.readFileSync(path.join(ROOT, "support.html"), "utf8");

function tracks() {
  const i = app.indexOf("const MUSIC_TRACKS");
  const j = app.indexOf("];", i) + 2;
  return new Function(app.slice(i, j) + "; return MUSIC_TRACKS;")();
}

test("support.html credits every music track, artist and licence the app ships", () => {
  const section = support.slice(support.indexOf('id="music-credits"'));
  assert.ok(section.length > 0, "support.html has a music credits section");
  const items = [...section.slice(0, section.indexOf("</ul>")).matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1]);
  const list = tracks();
  assert.equal(items.length, list.length, "one row per track");
  for (const t of list) {
    const title = t.title.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
    const row = items.find((r) => r.startsWith(title + " by "));
    assert.ok(row, `${t.title} is credited`);
    assert.match(row, new RegExp(">" + t.artist + "</a>"));
    assert.match(row, t.license === "CC BY" ? /CC BY 4\.0/ : /CC0 1\.0/);
  }
});
