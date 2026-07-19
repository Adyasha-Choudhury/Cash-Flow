# Cashflow

A personal expense tracker for Android, built around one idea: **make your spending visible so you make better decisions without needing willpower.**

Most people earning their first stipend or salary have no idea where the money goes. It just disappears. Cashflow solves this by letting you log transactions manually or automatically via SMS parsing, categorising them, and showing you clear breakdowns — by day, by month, and by week — so patterns become obvious.

The philosophy is simple: you can't change what you can't see.

---

## Features

### Today Screen
- Greeting with your name and today's date
- Total spent today with a live progress bar against your daily target
- In-app banner when any transactions need tagging
- Category chips showing today's spend broken down by category
- Full transaction list for the day with colour-coded category tags
- Flagged transactions (friend payments or unknown merchants) with a "Tag it" prompt that opens the tagging sheet

### Monthly Screen
- Total spent this month vs your monthly threshold
- Progress bar that turns amber at 75% and red at 90%
- Per-category cards — each showing amount spent, threshold set, and a mini progress bar
- Tap any category card to drill into every transaction under it for that month
- Top merchants list showing who you spend with most and how much

### History Screen
- Week-by-week navigation — go back as many weeks as you like
- Donut chart built from real SQLite data — tap any coloured segment instantly to see that category's name and spend in the centre
- Collapsible day rows showing every transaction with category tags

### Settings Screen
- Your name — tap to edit via modal, reflects immediately in Today's greeting
- Tracking mode: Automatic (SMS + manual) or Manual only
- Monthly spend threshold, savings target, daily target, monthly stipend — all editable via tap-to-edit modals
- Per-category thresholds — tap any category to set or update its limit
- Category management — view all categories, add new ones
- Notification toggles for untagged banner and threshold alerts

### Tagging Sheet
- Slides up when a transaction needs a category
- All categories shown as tappable colour-coded buttons
- Optional note field (e.g. "dinner with Karthik")
- "Not an expense" option removes the transaction from totals entirely
- Merchant memory — once you tag a merchant, the app remembers and auto-applies the category next time

---

## How the data works

Everything is stored locally on the device using SQLite. No data ever leaves your phone. No accounts, no cloud, no breach risk. If someone else installs the app, they get a completely fresh empty database — there is no shared storage of any kind.

### Tables

| Table | Purpose |
|---|---|
| `transactions` | Every transaction — amount, merchant, category, date, note, tagged or not |
| `merchant_map` | Merchant name → category mapping (the memory system) |
| `categories` | User's category list with colour, dark background colour, and icon |
| `settings` | Stipend, thresholds, name, mode, category thresholds — one row |

### Merchant memory
When you tag an unknown merchant (like a local cafe), that mapping is saved to `merchant_map`. The next time a transaction comes in from the same merchant, the category is pre-filled automatically. The unknown pile shrinks fast.

### Data retention
Transactions older than 90 days are cleaned up on app open to keep storage lean. A week of data is typically under 10KB.

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React Native via Expo (blank template) |
| Navigation | React Navigation — Bottom Tabs |
| Database | expo-sqlite (local SQLite on device) |
| Charts | react-native-svg — custom SVG donut with tappable arc Path segments |
| Icons | @expo/vector-icons — Ionicons |
| Safe area | react-native-safe-area-context |

---

## Project structure

```
cashflow/
├── App.js                          # Root — initialises DB, sets up tab navigator
└── src/
    ├── theme.js                    # All colours and category definitions — edit here for visual changes
    ├── db/
    │   ├── database.js             # SQLite setup, table creation, seed data
    │   └── queries.js              # All data access functions used by screens
    ├── components/
    │   ├── TransactionRow.js       # Single transaction row with category tag and flag state
    │   └── TagSheet.js             # Bottom sheet modal for categorising transactions
    └── screens/
        ├── TodayScreen.js          # Home — daily spend, live from DB, tags persist
        ├── MonthlyScreen.js        # Monthly overview with category drill-down
        ├── HistoryScreen.js        # Weekly history with interactive donut chart
        └── SettingsScreen.js       # All user preferences, saved to SQLite immediately
```

---

## If you want to change something

**Colours or category icons** → `src/theme.js` only. Change `C.green` or any value in `CATEGORIES` and it updates everywhere automatically.

**Layout or font sizes** → the `StyleSheet` at the top of whichever screen file you're working in.

**Database structure** → `src/db/database.js` for table schema, `src/db/queries.js` for how data is read and written.

**Adding a new screen** → create it in `src/screens/`, import it in `App.js`, add a new `Tab.Screen`.

---

## Running locally

```bash
# Install dependencies
npm install

# Start dev server
npx expo start --clear
```

Scan the QR code with **Expo Go** on Android (same WiFi network as your laptop). The app hot-reloads on every file save.

> Requires Node.js v18 or later.

---

## Building a distributable APK

```bash
# One-time setup
npm install -g eas-cli
eas login
eas build:configure

# Build a preview APK (no Play Store needed)
npx eas build --platform android --profile preview
```

EAS builds in the cloud and gives you a download link. Share that link with anyone — they download and install the APK directly. No Play Store required.

---

## Roadmap

### Done
- All four screens wired to SQLite
- Tagging flow with merchant memory
- Settings persist immediately — name, thresholds, mode all saved to DB
- Category drill-down in Monthly
- Interactive donut chart in History with instant tap response
- Data seeded on first launch so the app is not empty

### Next — SMS parsing (Phase 3)
- Request `READ_SMS` permission on first launch (Android only)
- On app open, read SMS inbox since last sync timestamp
- Regex patterns per bank to extract amount, merchant or UPI ID, date, debit vs credit
- Known merchants → auto-categorised via `merchant_map`
- Unknown merchants → flagged as "Needs tagging"
- Peer UPI transfers (contains `@`) → flagged as friend payment

### Later
- Export transactions to CSV
- Month-over-month comparison in Monthly screen
- Custom category colour picker
- iOS support via manual-entry only mode (SMS not available on iOS)

---

## Design decisions

**Why SMS and not bank API?**
Bank APIs in India require account aggregator integrations — expensive, requires user consent flows, regulatory overhead. SMS is local, private, and works for every bank automatically.

**Why SQLite and not AsyncStorage or a cloud backend?**
This is a personal finance app. The data should never leave your phone. SQLite supports proper queries (group by, sum, filter by date) which AsyncStorage can't do without pulling everything into memory first.

**Why weekly history and not monthly?**
Monthly history with collapsible days would be a very long scroll. Weekly keeps it digestible and encourages reviewing spend each week rather than getting a shock at the end of the month.

**Why thresholds and not strict budgets?**
A strict budget that blocks spending is annoying and gets ignored. A threshold that shows you how close you are lets you make the decision yourself — which is more honest and more sustainable.