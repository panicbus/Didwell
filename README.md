# Didwell

A done list for your Mac. Most productivity apps show you what's left. Didwell keeps track of what you finished, so you can look back and see where your time went.

![The Today screen: five things done and a fully lit stained glass window](docs/images/good-day.png)

- **Log it in a few seconds.** Type what you did and press Enter. Add a time like "45m" if you want one. End with "yesterday" or a date like "12/30" to log to an earlier day.
- **Watch the day light up.** Each thing you finish lights a pane of a stained glass window. Five makes a good day.
- **Let it sort.** A small AI model on your Mac gives each entry a category, and says so when it isn't sure. Your own choice always wins.
- **Look back.** Slide a pane along your history to see any stretch of it, or search every entry.

There are no streaks and no reminders about what you skipped.

Your log stays on your Mac. There is no account, cloud or tracking.

## Run it

You need a Mac, [Git](https://git-scm.com) and [Node](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/panicbus/Didwell.git
cd Didwell
npm install
npm run dev
```

The window opens, and a small arch appears in the menu bar. If your menu bar is full, macOS may hide the arch. The Dock icon opens the window too.

The first time, Didwell asks which categories to sort your days into and which things you do often. Those become one-click shortcut buttons. Pick from the lists or type your own.

## Turn on sorting

Sorting uses [Ollama](https://ollama.com), a free app that runs AI models on your own computer. Install it, open it, then get the model:

```bash
ollama pull nomic-embed-text
```

Without it, everything else works and new entries wait as "Unsorted".

## Install it as an app

```bash
npm run dist
```

This builds a disk image in `dist/` for Macs with Apple silicon. Open it and drag Didwell to Applications. The app isn't notarized by Apple, so build it on the Mac you'll use it on.

The installed app starts with an empty log of its own, separate from the one `npm run dev` uses.

## Use it

- Click the arch in the menu bar, or press Command + Option + L in any app, to log something.
- Right-click the arch to open the window, open Didwell at login or quit.
- Click an entry to edit it, or its category to change it.

![Look back: a calendar of small windows and a chart of what you did](docs/images/look-back.png)

![Find: search results for the word "read"](docs/images/find.png)

## Make it yours

Setup runs once per log. The lists it offers are set in the code:

- `src/core/categories.ts` lists the categories. Each one also needs a color in `src/renderer/src/tokens.css`, a few examples in `src/core/starter-examples.ts` and a line in `src/renderer/src/SetupScreen.tsx`.
- `src/core/dailies.ts` has the shortcut buttons, each with its category.

## Where your log lives

- Installed app: `~/Library/Application Support/Didwell/data/didwell.db`
- From source: `data/didwell.db` in this folder, which Git ignores

Both keep a backup for each day you open the app, up to the newest 14, in a `backups` folder beside the log.

## Built with

Electron, React, TypeScript and SQLite. `npm test` runs the unit tests and `npm run test:e2e` runs the app itself.

## License

[MIT](LICENSE)
