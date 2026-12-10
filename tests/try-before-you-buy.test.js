// Try before you buy: regression lock.
//
// Each paid look ($1.99 skin or background on iPhone) can be worn once, free,
// until the drink in progress is done. These tests run the REAL functions out of
// app.js (text-extracted and run in a vm sandbox, the same approach as
// pearl-economy.test.js) and pin the promises that keep it fair:
//   - one try per item, ever, and never more than one try at a time
//   - a try never touches pearls
//   - ending a try puts the previous look back, unless the item was bought
//   - an unfinished try ends after a day, but never in the middle of a drink
//   - a stored trial that is malformed is dropped, not trusted
//
// Run: node --test tests/
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const APP = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");

function extractFn(src, name) {
  const start = src.indexOf("function " + name + "(");
  if (start < 0) throw new Error("function not found in app.js: " + name);
  let depth = 0;
  let i = src.indexOf("{", start);
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) { i++; break; } }
  }
  return src.slice(start, i);
}

const TRIAL_MAX = APP.match(/const TRIAL_MAX_MS = ([^;]+);/)[1];

// Only the fields these functions read. Two paid items, one free, one pearl item.
const SHOP_ITEMS = [
  { id: "skin-default", type: "skin", value: "", price: 0 },
  { id: "skin-scarf", name: "Hot Oolong", type: "skin", value: "scarf", price: 40 },
  { id: "skin-ninja", name: "Black Tea", type: "skin", value: "ninja", premium: true },
  { id: "theme-cozy", type: "shopTheme", value: "cozy", price: 0 },
  { id: "theme-galaxy", name: "Taro Galaxy", type: "shopTheme", value: "galaxy", premium: true },
];

function load(state, { iap = true, now = 1_800_000_000_000 } = {}) {
  const toasts = [];
  const ctx = {
    state,
    SHOP_ITEMS,
    DEFAULTS: { skin: "", shopTheme: "cozy" },
    IAP: { available: () => iap, prices: {} },
    els: { makerSpeech: { textContent: "" } },
    Date: { now: () => ctx.__now },
    __now: now,
    saveState() {}, closeSheets() {}, refreshMaker() {}, renderAll() {},
    playSfx() {}, haptic() {}, pulseMaker() {},
    showToast(t) { toasts.push(t); },
    console,
  };
  const script = [
    "const TRIAL_MAX_MS = " + TRIAL_MAX + ";",
    extractFn(APP, "isOwned"),
    extractFn(APP, "sanitizeTrial"),
    extractFn(APP, "trialItem"),
    extractFn(APP, "isTrialItem"),
    extractFn(APP, "canTryOn"),
    extractFn(APP, "startTrial"),
    extractFn(APP, "trialRestoreValue"),
    extractFn(APP, "endTrial"),
    extractFn(APP, "expireStaleTrial"),
    extractFn(APP, "equipItem").replace(/checkBadges\([^)]*\);/, ""),
    extractFn(APP, "unequipItem"),
    "this.__t = { isOwned, sanitizeTrial, canTryOn, startTrial, endTrial, expireStaleTrial, equipItem, unequipItem };",
  ].join("\n");
  vm.createContext(ctx);
  vm.runInContext(script, ctx);
  return Object.assign(ctx.__t, { toasts, ctx });
}

function fresh(extra) {
  return Object.assign({
    owned: [], tried: [], trial: null, skin: "", shopTheme: "cozy",
    devMode: false, running: false, spent: 0,
  }, extra);
}

test("a paid skin can be tried on once and goes back when the try ends", () => {
  const state = fresh({ owned: ["skin-scarf"], skin: "scarf" });
  const t = load(state);
  assert.equal(t.startTrial("skin-ninja"), true);
  assert.equal(state.skin, "ninja");
  assert.equal(state.trial.prev, "scarf");
  assert.deepEqual([...state.tried], ["skin-ninja"]);
  assert.equal(t.endTrial(true), true);
  assert.equal(state.skin, "scarf", "the look they had before comes back");
  assert.equal(state.trial, null);
  assert.equal(t.canTryOn(SHOP_ITEMS[2]), false, "no second try of the same item");
  assert.equal(t.startTrial("skin-ninja"), false);
  assert.equal(state.skin, "scarf");
});

test("a try never touches pearls or ownership", () => {
  const state = fresh({ spent: 120 });
  const t = load(state);
  t.startTrial("theme-galaxy");
  t.endTrial(false);
  assert.equal(state.spent, 120);
  assert.deepEqual([...state.owned], []);
});

test("only one try at a time", () => {
  const state = fresh();
  const t = load(state);
  assert.equal(t.startTrial("skin-ninja"), true);
  assert.equal(t.startTrial("theme-galaxy"), false);
  assert.equal(state.shopTheme, "cozy");
});

test("no try-on without a store (the web), and none for owned or pearl items", () => {
  const t = load(fresh(), { iap: false });
  assert.equal(t.canTryOn(SHOP_ITEMS[2]), false);
  const t2 = load(fresh({ owned: ["skin-ninja"] }));
  assert.equal(t2.canTryOn(SHOP_ITEMS[2]), false);
  assert.equal(t2.canTryOn(SHOP_ITEMS[1]), false);
});

test("buying the tried look keeps it: equipItem ends the trial, endTrial then keeps it", () => {
  const state = fresh();
  const t = load(state);
  t.startTrial("skin-ninja");
  state.owned.push("skin-ninja");          // what IAP.grant() does
  t.equipItem("skin-ninja", true);         // what IAP.buy() does next
  assert.equal(state.trial, null);
  assert.equal(t.endTrial(true), false);   // the card closing is now a no-op
  assert.equal(state.skin, "ninja");
});

test("bought on another device mid-try (restore) keeps the look too", () => {
  const state = fresh();
  const t = load(state);
  t.startTrial("skin-ninja");
  state.owned.push("skin-ninja");
  assert.equal(t.endTrial(true), false);
  assert.equal(state.skin, "ninja");
  assert.equal(t.toasts.length, 1, "only the start toast, no 'went back' toast");
});

test("choosing another look of the same kind ends the try; other kinds don't", () => {
  const state = fresh({ owned: ["skin-scarf"] });
  const t = load(state);
  t.startTrial("skin-ninja");
  t.equipItem("theme-cozy");
  assert.ok(state.trial, "a background change leaves a skin try alone");
  t.equipItem("skin-scarf");
  assert.equal(state.trial, null);
  assert.equal(state.skin, "scarf");
  t.equipItem("skin-scarf");
  const state2 = fresh();
  const t2 = load(state2);
  t2.startTrial("skin-ninja");
  t2.unequipItem("skin");
  assert.equal(state2.trial, null);
  assert.equal(state2.skin, "");
});

test("if the previous look is no longer theirs, the default comes back", () => {
  const state = fresh({ owned: ["skin-scarf"], skin: "scarf" });
  const t = load(state);
  t.startTrial("skin-ninja");
  state.owned = [];                        // e.g. a refund of what they wore before
  t.endTrial(true);
  assert.equal(state.skin, "");
});

test("an unfinished try ends after a day, but never mid-drink", () => {
  const state = fresh();
  const t = load(state);
  t.startTrial("theme-galaxy");
  const day = 24 * 60 * 60 * 1000;
  t.ctx.__now += day - 1000;
  assert.equal(t.expireStaleTrial(), false);
  t.ctx.__now += 2000;
  state.running = true;
  assert.equal(t.expireStaleTrial(), false, "a running drink keeps its try to the finish");
  state.running = false;
  assert.equal(t.expireStaleTrial(), true);
  assert.equal(state.shopTheme, "cozy");
  assert.match(t.toasts.at(-1), /went back to the shop/);
});

test("a clock set backwards does not make a try last forever", () => {
  const state = fresh();
  const t = load(state);
  t.startTrial("skin-ninja");
  t.ctx.__now -= 60 * 60 * 1000;
  assert.equal(t.expireStaleTrial(), true);
  assert.equal(state.skin, "");
});

test("malformed stored trials are dropped", () => {
  const t = load(fresh());
  assert.equal(t.sanitizeTrial(null), null);
  assert.equal(t.sanitizeTrial("x"), null);
  assert.equal(t.sanitizeTrial({ id: "skin-scarf", type: "skin", prev: "", at: 1 }), null, "pearl items can't be 'tried'");
  assert.equal(t.sanitizeTrial({ id: "skin-ninja", type: "shopTheme", prev: "", at: 1 }), null);
  assert.equal(t.sanitizeTrial({ id: "skin-ninja", type: "skin", prev: 3, at: 1 }), null);
  assert.equal(t.sanitizeTrial({ id: "skin-ninja", type: "skin", prev: "", at: NaN }), null);
  assert.deepEqual({ ...t.sanitizeTrial({ id: "skin-ninja", type: "skin", prev: "", at: 5, extra: 1 }) },
    { id: "skin-ninja", type: "skin", prev: "", at: 5 });
});

test("the app wires it up: shop button, keep button, card close, boot expiry", () => {
  assert.match(APP, /data-try="\$\{item\.id\}"/);
  assert.match(APP, /querySelectorAll\("\[data-try\]"\)/);
  assert.match(APP, /function onRewardDialogClose\(\) \{[\s\S]{0,400}endTrial\(true\);/);
  assert.match(APP, /renderRewardPartner\(reward\);\s*renderTrialOffer\(\);/);
  assert.match(APP, /expireStaleTrial\(\);\s+\/\/ before first paint/);
  assert.match(APP, /!isTrialItem\(cur\)\) state\[key\] = DEFAULTS\[key\]/,
    "restoreAll must not strip the look being tried on");
  const html = fs.readFileSync(path.join(__dirname, "..", "app.html"), "utf8");
  assert.match(html, /id="trialOffer"[^>]*hidden/);
  assert.match(html, /id="trialKeepBtn" type="button"/);
});
