# Mr. Tapioca: December 2026 hardening run

Started 2026-12-10. Deadline: Sat Dec 12 night (or done, whichever first).
Branch: claude/dec-2026-hardening-25fb2d (based on partner-shops-landing = feature-work + 1 docs commit).
Deploy branch: feature-work (GitHub Pages -> https://mrtapioca.me). main is a stale 2-commit prototype, ignore it.

**Re-read this file at the start of every work block. Every block ends with a commit or a ledger line below.**

## Silence rule (top priority)
Melchi is studying next to this Mac. Every test is silent: headless Chrome with --mute-audio,
app music/sound off before any simulator or browser run, no audio/video/say/afplay/bells.

## Milestones

1. **State audit.** DONE WHEN: the hand-off doc records what is live on mrtapioca.me (sw CACHE
   version, which commit), the live App Store version/build, every unmerged branch/worktree and
   what is on it, the open-bug list from BUGS-FOUND.md triaged, and partners.json checked against
   each shop's current status (still open, address right).
2. **Build health.** DONE WHEN: `npm test` passes (count recorded), `tools/check-shell.py` passes,
   the iOS project builds for the Simulator with current Xcode (signing aside), and a silent
   headless click-through of focus session, boba filling, rewards/partner map, skins store (no
   buying), settings and music credits shows no console errors at 375x812 and 1280x900.
3. **Bug sweep.** DONE WHEN: every real bug found in 1-2 is fixed in a small focused commit with a
   test where practical, or written up as "still broken" with why.
4. **Hand-off.** DONE WHEN: docs/STATE-DEC-2026.md exists with what's live, fixes (commits), deploy
   log, still broken, ranked "when you unpause" list, and "ready for you" items; final report sent.

## Authority
MAY: merge verified fixes into feature-work and deploy the web app after build + tests + local
smoke test; load the live site right after deploy and roll back on any problem; log every deploy.
HOLD for Melchi: App Store Connect/TestFlight submissions, price or IAP changes, emailing shops or
users, public posts, deleting user data.

## Banned comfort tasks
- New skins, themes, scene art or any image generation
- Outreach emails, shop prospecting, Instagram, marketing copy, ads, landing-page redesign
- New features (anything not fixing something broken)
- Rewriting docs that are not the hand-off
- Refactors with no user-visible bug behind them

## Ledger
- 2026-12-10: goal file written; branch reset onto partner-shops-landing (6a17ee3).
- 2026-12-10: audit done (live = feature-work 9138b96, sw v247; App Store 1.2.0 live since Sep 1). Tests 747 had 4 failures (stale Uni Uni counts + checker crash) -> fixed 0938e17. iOS sim build OK (Xcode 26.6). Smoke flows pass both widths. QA sweep fix e8cfc1b. Landing partners fix.
- 2026-12-10 (block 2): squad UTC-week fix 8b29090, support/privacy fixes 1fae49b, landing from partners.json 89d8685. Full tests pass (serial). drink_events + www DNS + App Store copy -> Needs you.
- 2026-12-10 06:10 UTC: deployed 9138b96..24ca41d to feature-work, live verified (smoke 28/28 both widths, landing 3 cards). Milestones 1-4 done; hand-off in docs/STATE-DEC-2026.md.
