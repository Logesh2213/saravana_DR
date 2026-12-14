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

Clinic settings, medicine catalog edits, and printed patient visits are saved in this browser's local storage. Select **Patient records** to review visits and download the cumulative visit register as a CSV file that opens in Excel. The **Download + email doctor** action downloads the register and opens an email draft; attach the downloaded CSV manually before sending.

Patient records are stored only in this browser on this device. They are not encrypted, synced, or backed up automatically. Use the app only on a clinic-controlled, access-protected device and export the register regularly to an appropriately protected location. Clearing browser data can permanently remove the saved records. This setup does not send records automatically and does not require SMTP credentials.
