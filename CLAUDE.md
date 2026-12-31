# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

**Tradeoff:** These guidelines bias toward caution over speed. For trivial tasks, use judgment.

## 1. Think Before Coding

**Don't assume. Don't hide confusion. Surface tradeoffs.**

Before implementing:

- State your assumptions explicitly. If uncertain, ask.
- If multiple interpretations exist, present them - don't pick silently.
- If a simpler approach exists, say so. Push back when warranted.
- If something is unclear, stop. Name what's confusing. Ask.

## 2. Simplicity First

**Minimum code that solves the problem. Nothing speculative.**

- No features beyond what was asked.
- No abstractions for single-use code.
- No "flexibility" or "configurability" that wasn't requested.
- No error handling for impossible scenarios.
- If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify.

## 3. Surgical Changes

**Touch only what you must. Clean up only your own mess.**

When editing existing code:

- Don't "improve" adjacent code, comments, or formatting.
- Don't refactor things that aren't broken.
- Match existing style, even if you'd do it differently.
- If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

- Remove imports/variables/functions that YOUR changes made unused.
- Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request.

## 4. Goal-Driven Execution

**Define success criteria. Loop until verified.**

Transform tasks into verifiable goals:

- "Add validation" → "Write tests for invalid inputs, then make them pass"
- "Fix the bug" → "Write a test that reproduces it, then make it pass"
- "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

```
1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]
```

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

---

**These guidelines are working if:** fewer unnecessary changes in diffs, fewer rewrites due to overcomplication, and clarifying questions come before implementation rather than after mistakes.

---

## Project

Didwell is a Mac menu bar app. Read `docs/functional-guidelines.md` for required behavior before changing it.

### Commands

- `npm run dev`: run the app from source
- `npm test`: unit tests. `npm run test:e2e`: builds, then runs the smoke test
- `npm run typecheck`, `npm run lint`
- `npm run dist`: build the Mac app into `dist/`. The installed app keeps its log in `~/Library/Application Support/Didwell/data/didwell.db`. `npm run dev` uses the project's `data/`
- `node scripts/check-sorter.ts`: score the sorter on invented entries. Needs Ollama
- `node scripts/make-icon.ts`: redraw `build/icon.png` from the app's own window. Then rebuild `build/icon.icns` from it

### Layout

- `src/core/`: logic with no Electron in it. Plain TypeScript that Node can run directly, so imports end in `.ts`
- `src/main/`, `src/preload/`, `src/renderer/`: the Electron app. `src/preload/api.ts` is the one contract between them
- `data/`: the log when running from source. Git-ignored. Never commit it or copy it into a test. Test fixtures are invented

### Always

- **Smallest window first**: design at 375px, then widen with `min-width`. The desktop layout (800px and up) is used most, so check that one first.
- **TDD**: every behavior starts as a failing test. **DRY**: extract on the second repeat.
- **Latest stable libraries**, looked up when needed. No betas.
- **Never `--no-verify`.**
- **Paid AI APIs**: none are used. Before adding one, stop, estimate tokens and dollars a month, and get the owner's yes.
- Say deployed, released or launched. Never "ship".

### Design

- Quiet surfaces, one accent, lots of space. Flat colors, hairline borders, no gradients or heavy shadows.
- Colors come from `src/renderer/src/tokens.css`. Amber fills carry dark ink, not white, because white fails contrast there.
- Lato for text, Quicksand for headers. Large type: 17px at the smallest, 20px or more for anything people read. One title per screen. Tap targets 44px or larger, buttons 48px.
- 4px grid. 150ms ease-out for taps, 250ms for sheets. Reduced motion gets fades. Never remove the focus ring.
- No pill shapes. Buttons are square-cornered with clear gaps between them.
- Plain, short copy in sentence case. No exclamation marks, emoji or em dashes. Buttons are verbs. The AI never says "I".
- State never relies on color alone. Unsure items say "unsure". AI changes get a toast with Undo.
- No guilt: no streaks, no nagging counts, no red for missed things.
- Unbuilt features are hidden. UI changes come with screenshots.
