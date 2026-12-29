# Golf booking tracker

A shared app for tracking golf bookings made with membership or bank cards.

- **Dashboard**: bookings made and left for the month and quarter, and for each card.
- **Calendar**: which card and course each date is booked on. Tap a date to book, or a booking to edit it.
- **Bookings**: upcoming and past games.
- **Cards**: a limit per week, month or quarter, or "Only 1 active booking" with a number of days between games.

## How it works

The site is plain HTML, CSS and JavaScript with no build step, served by GitHub Pages. People sign in with Google, and bookings are saved in Cloud Firestore, so everyone sees changes as they happen.

| File | Purpose |
| --- | --- |
| `index.html` | The app |
| `cloud.js` | Sign-in, the list of allowed people, and saving |
| `config.js` | Identifies the Firebase project. These values are not secret |
| `firestore.rules` | Who may read and write. Set `OWNER_EMAIL`, then publish in the Firebase console |
| `vendor/` | Firebase JavaScript SDK 13.4.0 (Apache License 2.0) |

Only the owner and the people the owner adds under **People** can open the data. No cards, bookings or email addresses are stored in this repository.
