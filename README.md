# TravelMate

**Explore More. Plan Better. Travel Smarter.**

TravelMate is a responsive travel-planning MVP built with React and Vite. It includes a destination discovery experience, trip and itinerary planning, expense tracking, map views, checklists, a travel journal, wishlist, and a local demo profile. Plans persist in the browser so the application can be explored without configuring a backend.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create and preview a production build:

```bash
npm run build
npm run preview
```

Copy `.env.example` to `.env` to prepare optional service configuration. The demo app works without environment variables. Do not put private service-role keys or other secrets in `VITE_*` variables: Vite exposes those values to browser code.

## Included

- Responsive landing page, dashboard, destination search/filtering, destination details, and favourites.
- Trip create/edit/delete workflows, day-based itinerary planning, draggable activity ordering, and browser print support through the browser's standard print dialog.
- Budget summaries, expense entry, and category charts. Entered budgets and prices are estimates; they are not live quotes. Currency display uses indicative sample conversion rates, not a live exchange-rate feed.
- OpenStreetMap trip map, packing/document checklist, journal entries, profile preferences, and JSON data backup/import.
- Local demo sign-in/register/reset flows for prototyping; these are not production authentication.
- A custom TravelMate SVG favicon, also shown in the browser tab.

## Data and integrations

Application data is stored in `localStorage` under `travelmate:v1`. Use **Profile → Export my data** to save a JSON backup. Import accepts a TravelMate JSON backup.

Destination content and weather are demo/sample content. Map tiles come from OpenStreetMap and require an internet connection. `.env.example` lists integration placeholders for a future server-backed Supabase/OpenWeather setup; no external API key or secret is required for the local MVP. Supabase authentication, hosted storage, live weather, live exchange-rate feeds, and server APIs are not wired up in this demo.

## Main routes

`/` · `/dashboard` · `/explore` · `/destination/:id` · `/trips` · `/create-trip` · `/trips/:id/itinerary` · `/trips/:id/budget` · `/trips/:id/map` · `/trips/:id/checklist` · `/wishlist` · `/journal` · `/profile` · `/login` · `/register` · `/forgot-password`

## outlook this site's
<img width="1896" height="897" alt="Screenshot 2026-12-09 124517" src="https://github.com/user-attachments/assets/f3d45140-9783-4bab-8fb3-a8b686efa1b0" />
