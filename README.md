# Price Compare — Grocery Prices Malaysia

A Node.js Express app that reads price comparison data from a Google Sheet and displays it in a grocery-style UI. Supports Malaysian stores like **Jaya Grocer**, **Lotus**, **AEON**, **Tesco**, and others.

## Quick start

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). Without a Google Sheet configured, the app shows **mock data** so you can try the UI.

## Google Sheet setup

### 1. Create a Google Sheet

- Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet.
- **Row 1** = headers. Use a product column (e.g. `Product` or `Product Name`) and one column per store (e.g. `Jaya Grocer`, `Lotus`, `AEON`, `Tesco`). Prices in **RM**.
- Example:

  | Product           | Jaya Grocer | Lotus | AEON  | Tesco |
  |-------------------|-------------|-------|-------|-------|
  | Jasmine Rice 5kg  | 28.90       | 26.50 | 27.90 | 25.99 |
  | Vegetable Oil 2L  | 18.90       | 17.50 | 19.20 | 16.99 |

- Copy the **Sheet ID** from the URL:  
  `https://docs.google.com/spreadsheets/d/<SHEET_ID>/edit`

### 2. Google Cloud service account

1. Open [Google Cloud Console](https://console.cloud.google.com).
2. Create or select a project.
3. Go to **APIs & Services** → **Library** → search **Google Sheets API** → **Enable**.
4. Go to **APIs & Services** → **Credentials** → **Create credentials** → **Service account**.
5. Create the service account and open it. Under **Keys** → **Add key** → **Create new key** → **JSON**. Download the JSON file.
6. From the JSON, copy:
   - `client_email` → use as `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → use as `GOOGLE_PRIVATE_KEY` (keep the `\n` or use real newlines in `.env`)

### 3. Share the sheet with the service account

- In Google Sheets, click **Share**.
- Add the **service account email** (e.g. `xxx@project.iam.gserviceaccount.com`) as a viewer (or editor if you plan to write later).

### 4. Environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

- `GOOGLE_SHEET_ID` — Sheet ID from the spreadsheet URL.
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — from the JSON key.
- `GOOGLE_PRIVATE_KEY` — from the JSON key (in quotes; newlines as `\n` or actual newlines).
- Optional: `GOOGLE_SHEET_TAB` — exact name of the sheet/tab if not using the first one.
- Optional: `PORT` — default is 3000.

Restart the server and reload the app; data will load from your sheet.

## Project structure

- `server.js` — Express server and `/api/prices` (reads from Google Sheet).
- `public/index.html` — Front-end with Tailwind CSS; table, search, sort, store badges.
- `.env` — Your config (do not commit; use `.env.example` as a template).

## Tech

- **Backend:** Node.js, Express, [google-spreadsheet](https://www.npmjs.com/package/google-spreadsheet), dotenv.
- **Frontend:** HTML, Tailwind CSS (CDN), vanilla JS.
