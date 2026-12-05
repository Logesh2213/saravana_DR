# Saravana Clinic Desk

A React clinic visit and prescription app with a dedicated medicine and clinic-items screen for adding items, editing prices, and a patient-friendly print layout.

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

## Deploy to Vercel

Import this GitHub repository into Vercel. Vercel detects Vite automatically and uses:

- Build command: `npm run build`
- Output directory: `dist`

## Data storage

Clinic settings and medicine catalog edits are saved in the browser's local storage. Patient visit details are kept in the current page and are not sent to a server.
