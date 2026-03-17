# 🌐 WeatherSphere — Full-Stack Weather App

**Built by Hizkyas** for the PM Accelerator Technical Assessment (Full Stack — Assessment #1 + #2)

---

## 🚀 What Was Built

A production-quality, full-stack weather application covering **both** frontend and backend assessments:

### ✅ Tech Assessment #1 — Frontend
- 🔍 **Location Search**: City, zip code, GPS coordinates, landmarks — with autocomplete suggestions via OpenStreetMap Nominatim
- 📡 **Geolocation**: "My Location" button using browser GPS + reverse geocoding
- 🌤️ **Current Weather**: Temperature, feels-like, humidity, wind speed, UV index, pressure, sunrise/sunset
- 📅 **7-Day Forecast**: Responsive grid with weather icons, high/low temps, precipitation
- ⚠️ **Error Handling**: User-friendly messages for location-not-found, API failures, and validation errors
- 📖 **Creative API**: Wikipedia Geosearch integration showing rich location context
- 🗺️ **Google Maps Embed**: Interactive map centered on the searched location
- 🎬 **YouTube Integration**: Travel & tourism videos automatically fetched for the selected city
- 📱 **Fully Responsive**: Adapts to desktop, tablet, and mobile

### ✅ Tech Assessment #2 — Backend
- 🗄️ **SQLite Database** via Prisma ORM with full schema and migration
- **CRUD Operations**:
  - **CREATE** — Save a weather query (location + date range + weather data)
  - **READ** — View all saved weather queries in the History tab
  - **UPDATE** — Edit notes on any saved record
  - **DELETE** — Remove any record (with confirmation)
- 📤 **Data Export** — Download history in **JSON**, **CSV**, **XML**, or **Markdown** format
- ✔️ **Input Validation** — Date range validation, location existence validation via geocoding

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Database | SQLite (via Prisma ORM) |
| Styling | Vanilla CSS (CSS Modules) |
| Weather API | [Open-Meteo](https://open-meteo.com/) — Free, no API key needed |
| Geocoding API | [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) — Free |
| Creative API | [Wikipedia REST API](https://www.mediawiki.org/wiki/API:Main_page) — Free |
| Maps | [Google Maps Embed API](https://developers.google.com/maps/documentation/embed/get-started) — key required |
| Videos | [YouTube Data API v3](https://developers.google.com/youtube/v3) — key required |

---

## ⚙️ How to Run Locally

### Prerequisites
- Node.js 18+
- npm

### Steps

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd full-stack

# 2. Install dependencies
npm install

# 3. Set up the database
npx prisma db push
npx prisma generate

# 4. Set up .env (copy example and fill in your Google API key)
cp .env.example .env
# Edit .env and set:
# DATABASE_URL="file:./dev.db"
# GOOGLE_API_KEY="your-google-api-key"        # YouTube Data API v3
# NEXT_PUBLIC_GOOGLE_API_KEY="your-google-api-key"  # Google Maps Embed

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **Google APIs**: Maps Embed and YouTube require a Google API key with **Maps Embed API** and **YouTube Data API v3** enabled in [Google Cloud Console](https://console.cloud.google.com/).

---

## 📦 Required Libraries

All dependencies are listed in `package.json`. Key packages:

```
next
react
react-dom
@prisma/client
prisma
dotenv
typescript
```

Install all with: `npm install`

---

## 📁 Project Structure

```
full-stack/
├── app/
│   ├── api/
│   │   ├── geocode/route.ts     # Location search (Nominatim)
│   │   ├── weather/route.ts     # Weather data (Open-Meteo)
│   │   ├── history/
│   │   │   ├── route.ts         # GET all, POST create
│   │   │   └── [id]/route.ts   # PATCH update, DELETE
│   │   ├── wikipedia/route.ts   # Wikipedia Geosearch creative API
│   │   ├── youtube/route.ts     # YouTube travel videos
│   │   └── export/route.ts     # JSON/CSV/XML/MD export
│   ├── globals.css              # Global styles
│   ├── layout.tsx               # Root layout + meta
│   └── page.tsx                 # Main page component
├── lib/
│   └── prisma.ts                # Prisma singleton client
├── prisma/
│   ├── schema.prisma            # Database schema
│   └── dev.db                  # SQLite database (auto-generated)
├── prisma.config.ts             # Prisma v7 configuration
└── README.md
```

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/geocode?q=<location>` | Search for a location |
| GET | `/api/weather?lat=<n>&lon=<n>` | Get weather + 7-day forecast |
| GET | `/api/history` | Get all saved records |
| POST | `/api/history` | Save a weather query |
| PATCH | `/api/history/:id` | Update notes on a record |
| DELETE | `/api/history/:id` | Delete a record |
| GET | `/api/wikipedia?lat=<n>&lon=<n>` | Get Wikipedia summary for coordinates |
| GET | `/api/youtube?location=<loc>` | Get YouTube travel videos for location |
| GET | `/api/export?format=json\|csv\|xml\|md` | Export database |

---

## ℹ️ About PM Accelerator

**Product Manager Accelerator** is a leading community and accelerator program dedicated to helping aspiring and experienced product managers break into top tech companies and land their dream PM roles.

🔗 [Product Manager Accelerator on LinkedIn](https://www.linkedin.com/school/pmaccelerator/)
