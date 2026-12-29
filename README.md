# Golf booking tracker

A single-page app for tracking golf bookings made with membership or bank cards.

- **Dashboard**: bookings made and left for each month and quarter, in total and card by card.
- **Calendar**: month and year views showing which card each date is booked on, and which cards are free on a chosen date.
- **Bookings**: upcoming and past games, with add, edit, cancel and delete.
- **Cards**: a limit per week, month or quarter for each card, or "Only 1 active booking" with a number of days between games.

## How it runs

Everything is in `index.html`: plain HTML, CSS and JavaScript, with no build step.

It runs as a Claude artifact and saves through the artifact's shared database (the `db` and `user` capabilities), in two collections:

| Collection | Fields |
| --- | --- |
| `cards` | `name`, `holder`, `week`, `month`, `quarter`, `maxActive`, `gapDays`, `weekStart`, `quarterStart`, `createdAt` |
| `bookings` | `cardId`, `date`, `time`, `course`, `player`, `uses`, `notes`, `cancelled`, `stillCounts`, `savedAt` |

Opened anywhere else, such as GitHub Pages, the page loads but can't show or save bookings until it is connected to another database.

No saved cards or bookings are stored in this repository.

## Counting rules

- A booking counts on the day of play.
- "Left" is how many more games fit from today to the end of the period.
- With "Only 1 active booking" on, the card ignores its week, month and quarter limits and goes by days between games.
- A cancelled booking frees its slot unless it is marked as still counted.
