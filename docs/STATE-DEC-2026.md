# Mr. Tapioca: state as of December 2026

Written by the Dec 10-12 2026 hardening run (branch `claude/dec-2026-hardening-25fb2d`).
Goal file and ledger: `docs/DEC-2026-HARDENING-GOAL.md`.

## What is live

| Thing | State (checked Dec 10 2026) |
|---|---|
| Web app, https://mrtapioca.me | GitHub Pages from `feature-work`. Before this run: commit 9138b96 (Sep 23, "Add Uni Uni"), service worker cache v247. See the deploy log below for what changed. |
| App Store, id6786023560 | **1.2.0 (build 14, "Brew Together") live since Sep 1 2026.** Approved on its own (AFTER_APPROVAL). 1.1.1 / build 12 is superseded. |
| Partner list | 3 shops in `partners.json` AND in the server's `public.partners` table (checked with the public key): U Tea (10% off), Dream Tea & Poke (5% off), Uni Uni Jersey City (free standard topping). One shared 240-minute passport policy, matching `public.reward_policies`. |
| Supabase project gpayncloeslimhpyskva | Up and answering. `drink_events` table was never created (see "Needs you"). |
| `main` branch | A stale 2-commit prototype from May. Ignore it. GitHub's default branch is `feature-work`. |

### Branches and worktrees
- `feature-work`: the real code, deployed.
- `partner-shops-landing`: feature-work + one docs commit (path fixes after the Documents reorg, AGENTS.md). This run's branch is built on it, so it merges in with this work.
- `build-13`, `codex/overnight-1-1-1`: fully contained in feature-work. Safe to delete later.
- `worktree-agent-*` (three): old agent worktrees with 1-2 unmerged experiments each (a pearl-economy test, two landing-page rewrites). Not merged; they predate the current landing page. Review or delete when you unpause.
- The Nov 2 cloud session on `partner-shops-landing` left no branch and no PR.

## What this run fixed
(commit hashes as deployed on `feature-work`)

- **8fc7735** Tests: 4 of 747 tests had been failing since Uni Uni was added in September (they still expected exactly two shops), and the release checker crashed instead of reporting a missing iOS bundle. Now all tests pass (749 after this run's additions). QA Chrome launches muted.
- **5a2dd3f** QA sweep script: the "both partner shops" map state tried to fit Jersey City and Ithaca in one view. Now 30/30 states capture with zero JS errors.
- **b951924** Landing page listed only two partner shops ("our first two partners"). Uni Uni added.
- **5601254** Study Squad weekly board: for anyone west of UTC, finishing a drink or changing status on a Sunday evening pushed last week's whole total as the new week's figure, and it stuck on every friend's board for the week. The push now uses the server's UTC Monday. Weekly quests and Weekly Wrapped keep the local Monday. Test added.
- **0e2f172** Landing partner cards are now built from `partners.json`, so adding a shop updates the landing page too.
- **a8c71f0** Support page: FAQ said the squad never shows if you are focusing, which contradicted the opt-in "Let friends see when I'm brewing" switch. Fixed. Added a public Music Credits list (all 12 tracks, CC BY attribution reachable without the app), with a test that keeps it in sync with the app.
- Privacy policy: now discloses that the landing page loads its font from Google Fonts.

## Checked and fine
- All 7 bugs from the August sweep (`Mr-Tapioca-nightwork/BUGS-FOUND.md`) were already fixed in commit 8b6e896.
- iOS project builds for the iOS Simulator on Xcode 26.6 (signing off). Warnings only: a Capacitor `WKProcessPool` deprecation, and `ShieldActionExtension.swift:10` "switch must be exhaustive" (the iOS 26 SDK added a ShieldAction case; the existing `@unknown default` handles it at runtime). Fix the switch in the next native build.
- Silent headless click-through at 375x812 and 1280x900: start focus, cup filling, pause/resume, finish drink + reward dialog, Shop (skins, no buying), Boba Map, Quests, Squad, Settings, Music Credits (12 rows), Collection, Customize. Zero console errors.
- Calendar logic over New Year: seasonal windows (winter wraps Dec 1 to Jan 5 correctly), streaks and freezes, weekly quests, Weekly Wrapped. No bug except the squad week above.
- `tools/check-release.mjs`: all checks pass (needs `npm run ios:sync` first in a fresh checkout).

## Deploy log
- **2026-12-10 06:10 UTC**: pushed 9138b96..24ca41d to `feature-work` (the 7 commits above; the Oct 29 docs commit 6a17ee3 on `partner-shops-landing` was deliberately left out, as it was kept off the public branch). Pages build "built" at 24ca41d, live sw.js = v248, live app.js/index/support/privacy byte-identical to the commit. Silent smoke test against https://mrtapioca.me: all 28 steps pass at 375 and 1280, zero console errors; live landing shows all 3 partner cards built from partners.json. No rollback needed.

## Still broken / not done
- `www.mrtapioca.me` over https shows a certificate error (DNS, see "Needs you").
- Drink counter pings fail because the table does not exist (see "Needs you").
- `ShieldActionExtension` switch warning (native; needs an App Store build).
- Collection sheet renders the whole drink history on every open. Only matters past thousands of drinks.

## Needs you (ready for you)
1. **Fix https://www.mrtapioca.me** (browsers show a certificate warning there; the bare mrtapioca.me is fine).
   1. Log in to Namecheap, Domain List, mrtapioca.me, Manage, Advanced DNS.
   2. Edit the `www` CNAME record: change its value from `mrtapioca.me.` to `melchi-1234.github.io.` and save.
   3. Wait about an hour, then open GitHub, the Mr.-Tapioca repo, Settings, Pages, and make sure "Enforce HTTPS" is ticked once the certificate check finishes.
2. **Turn on the drink counter** (privacy policy section 3 already promises it, and the app has been sending it since launch into a table that was never created, so nothing was recorded):
   1. Open supabase.com, project gpayncloeslimhpyskva, SQL Editor, New query.
   2. Paste section 18 of `supabase-setup.sql` (the `create table if not exists public.drink_events` block through the `create policy drink_events_insert` line) and Run.
   Left for you deliberately: it is a production schema change that starts collecting data.
3. **App Store description** still says partner perks are "redeemed with one-time codes". 1.2.0 made it one tap. Suggested line: "Partner perks on iPhone, earned from verified focus time and redeemed with one tap at the counter." Goes in with the next version or a metadata-only update in App Store Connect.
4. **Dream Tea & Poke**: the August note says their yes was verbal, not written, and their site says they are closed for winter break (about Dec 21 to Jan 12) and on Wednesdays. Get a one-line written confirmation when they reopen. Nothing was removed.

## When you unpause (ranked)
0. Your main checkout is on `feature-work` at 9138b96 with some untracked files; run `git pull` there first (the live branch moved to this run's commits).
1. Do "Needs you" 1 and 2 (10 minutes total).
2. Next native build (1.2.1): fix the ShieldAction switch warning, update the App Store description, and run the Pomodoro-with-blocking check on a real iPhone (still never run).
3. Delete the stale branches (`build-13`, `codex/overnight-1-1-1`, old agent worktrees) once you have looked at them.
4. Collection sheet: render the newest ~100 drinks with "show more".
