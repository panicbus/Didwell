# Functional guidelines

What the app has to do, as statements that can be checked. Keep behavior here and keep `CLAUDE.md` short.

## Requirements

- "45m", "2h" and "1h15m" are read as time. An entry with no time saves just the same.
- What was typed is never changed, except that a past date at the end picks the day and comes off.
- "Exercise 12/30/26", "Exercise 12/30" and "Exercise yesterday" log to that day. The button names the day before anything is saved, and nothing else on screen mentions it. A date still to come, or one over 60 days old without its year, is only words.
- A day is productive once 5 things are logged, dailies included.
- Each thing done lights one pane and its beam. At five, all the light gets brighter and glitter falls once.
- Reopening the app on a good day shows the light without the glitter.
- A missed daily is never marked, counted or mentioned.

## Interactions

- A new install starts with setup: pick categories, then the one-click shortcut buttons that suit them. Both steps take typed names too. It runs once, and nothing is logged or sorted before it is done.
- A log from before setup existed never sees it. It keeps every category and its three buttons.
- Only picked categories are offered and sorted into. A typed category starts with only its name to sort by.
- A typed shortcut button has no category. What it logs is sorted like any other entry, and a category picked by hand sticks.
- Each day in the record is its own box under its date.
- Long entries wrap in the typing box, so all the words stay in view.
- Unsure entries can be reviewed one at a time, the most common kind first.
- On desktop, a slider beside the record moves through one year of it. Reaching another year starts it over with that year. Every month gets the same room.
- Look back charts any stretch of the log: a strip of bars holds a lit pane to drag, stretch or move to a month. No typed dates, no calendar.
- Picking a category in Look back narrows every chart to it.
- Find searches every entry by words and category, and copies the list as plain text. Entries can be edited there.
- Below 800px wide, each screen's tool sits at the bottom above the tabs: the daily buttons and log box, the dates, or the search.
- Days without a log are never pointed out.
- The window opens in the desktop layout the first time, then where it was left.
- A click on the menu bar icon opens a small field to log from, with today's window in its corner, without bringing the window forward. Enter saves and it stays open for the next one. Escape or a click elsewhere closes it and keeps any words still in it. Right-click has the menu.
- Command+Option+L opens the same field from any app.
- The menu bar icon lights one pane for each thing logged today, all of it at five, and starts unlit each day.
- A click on the Dock icon opens the window.
- Tapping a done daily takes it off the list. Anything removed can be brought back with Undo.
- Clicking an entry's words edits them in place. Clicking away or Enter saves, Escape does not.
- Entries with the same words get the category last given by hand.
- Close calls are marked "unsure". Picking the category settles it, and the sorter learns from every pick.
- A category picked by hand is never changed.
- Any category can be changed. Anything the AI does can be undone.

## Data

- Everything stays on the Mac, with a daily backup. The newest 14 are kept.

## Interfaces

- Sorting runs on the Mac through Ollama (`nomic-embed-text`). When it is off, entries wait as "Unsorted" and logging still works.

## Performance

- The logger opens in under half a second.
- A year of charts loads in under a second.

## Errors

- A failed save keeps the typed text and says so.
- Logs never contain what was written.
