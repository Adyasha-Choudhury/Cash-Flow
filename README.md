# Cashflow

A personal expense tracker built for Android, designed around one idea: **make your spending visible so you make better decisions without needing willpower.**

---

## Why this app exists

Most people earning their first stipend or salary have no idea where the money goes. It disappears. Cashflow solves this by automatically reading your bank and UPI SMS messages, categorising transactions, and showing you clear breakdowns — by day, by month, and by week — so patterns become obvious.

The philosophy is simple: **you can't change what you can't see.**

---

## How it helps

- **Automatic capture** — No manual logging for known merchants. The app reads SMS the moment you open it and extracts amount, merchant, and date.
- **Smart memory** — Once you tag an unknown merchant (like a local cafe), the app remembers that mapping forever. The unknown pile shrinks fast.
- **Friend payments handled** — UPI transfers to people are flagged for you to tag manually, so they go into the right category rather than disappearing.
- **Thresholds, not strict budgets** — You set a soft limit per category (Food ₹3000, Transport ₹2000). The app shows how close you are, not a hard block.
- **Weekly history with a donut** — Tap any segment of the donut chart to see how much you spent in that category that week.
- **Pay yourself first** — Settings lets you set a savings target that comes off the top of your stipend, so you only see your real spendable amount.

---

## Features

### Today Screen
- Greeting with your name
- Total spent today vs your daily target with a progress bar
- In-app banner if any transactions need tagging
- Category chips showing today's spend by category
- Full transaction list for the day with category colour tags
- Flagged transactions (friend payments or unknown merchants) with a "Tag it" prompt

### Monthly Screen
- Total spent this month vs your monthly threshold
- Per-category cards — each with amount spent, threshold, and a mini progress bar that turns amber/red as you approach the limit
- Tap any category card to drill into every transaction under it for that month
- Top merchants list showing who you spend with most

### History Screen
- Week-by-week navigation (Prev / Next)
- Donut chart showing spend by category — tap any coloured segment to see the category name and amount in the centre
- Collapsible day rows showing every transaction with category tags

### Settings Screen
- Your name (shows in the Today greeting)
- Tracking mode: Automatic (SMS + manual) or Manual only
- Monthly spend threshold, savings target, daily target
- Per-category thresholds
- Fixed expenses (electricity bills etc. that recur every month)
- Category management — add custom categories
- Notification toggles for untagged banner and threshold alerts

### Tagging Sheet
- Slides up when a transaction needs a category
- Shows all your categories as tappable buttons
- Optional note field (e.g. "dinner with Karthik")
- "Not an expense" option removes the transaction from totals entirely
- Add new category inline with a "+" button

---

## Tech stack

| Layer | Technology |
|---|---|
| Framework | React Native (via Expo) |
| Navigation | React Navigation — Bottom Tabs |
| Charts | react-native-svg (custom SVG donut) |
| Icons | @expo/vector-icons (Ionicons) |
| Safe area handling | react-native-safe-area-context |
| Local storage (next phase) | expo-sqlite |
| SMS reading (next phase) | react-native-get-sms-android |

---

## Project structure

```
cashflow/
├── App.js                        # Root — navigation container + tab bar
└── src/
    ├── theme.js                  # All colours and category definitions
    ├── components/
    │   ├── TransactionRow.js     # Single transaction row (used in Today + History)
    │   └── TagSheet.js           # Bottom sheet for categorising unknown transactions
    └── screens/
        ├── TodayScreen.js        # Home — daily spend + transaction list
        ├── MonthlyScreen.js      # Monthly overview + category drill-down
        ├── HistoryScreen.js      # Weekly history + donut chart
        └── SettingsScreen.js     # All user preferences and thresholds
```

---

## How the data flows (current phase)

Right now all data is hardcoded as mock arrays inside each screen file. This is intentional — the UI is built and tested first before wiring up real data sources.

```
Mock arrays → Screen state (useState) → UI
```

---

## Roadmap

### Phase 1 — UI (current)
All screens built with mock data. Navigation, tagging sheet, drill-downs, donut chart all working.

### Phase 2 — Local database
Replace mock arrays with SQLite. Tables:

| Table | Purpose |
|---|---|
| `transactions` | Every parsed or manually logged transaction |
| `merchant_map` | Maps merchant name → category (the memory system) |
| `categories` | User's category list with colours |
| `settings` | Stipend, thresholds, mode, name etc. |

Cleanup job on app open deletes transactions older than 90 days to keep storage lean.

### Phase 3 — SMS parsing
- Request `READ_SMS` permission on first launch (Android only)
- On app open, read SMS inbox since last sync timestamp
- Regex patterns per bank to extract: amount, merchant/UPI ID, date, debit/credit
- Known merchants → auto-categorised via `merchant_map`
- Unknown merchants → flagged as "Needs tagging"
- Peer UPI transfers (contains `@`) → flagged as friend payment

### Phase 4 — Polish
- Editable thresholds inline in Settings (tap pencil → number input)
- Add new category flow (name + colour picker)
- Month-over-month comparison in Monthly screen
- Export to CSV

---

## Running locally

```bash
# Install dependencies
npm install

# Start dev server
npx expo start --clear
```

Scan the QR code with **Expo Go** (Android) on the same WiFi network as your laptop. The app hot-reloads on every file save.

---

## Design decisions worth noting

**Why SMS and not bank API?** Bank APIs in India require account aggregator integrations (expensive, requires user consent flows, regulatory overhead). SMS is local, private, and works for every bank automatically.

**Why SQLite and not a cloud backend?** This is a personal finance app — the data should never leave your phone. No accounts, no sync, no breach risk.

**Why weekly history and not monthly?** Monthly history with collapsible days would be a very long scroll. Weekly keeps it digestible and encourages a habit of reviewing spend each week.

**Why thresholds and not strict budgets?** A strict budget that blocks spending is annoying and gets ignored. A threshold that shows you how close you are lets you make the decision yourself, which is more sustainable.
