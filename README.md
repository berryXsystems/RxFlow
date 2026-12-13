# RxFlow — Pharma ERP & Field Force

**Powered by [BerryX Systems](https://www.berryxsystems.com/)**

RxFlow is a front-end-only, interactive demo of a pharma ERP and field-force platform: billing, HQ inventory, stockists, accounts, doctors, MR field force and the **CBO** mobile app for medical reps — all in one flow.

> All data is mock data for a **fictional** company, *Demo Life Sciences Pvt Ltd*. No real companies, people or stockists. Everything runs in your browser; your changes are saved in `localStorage` and can be wiped with **Reset demo data**.

**Live demo:** https://berryxsystems.github.io/RxFlow/

## What the demo proves

* **Bill once, everything updates.** Confirming a bill reduces HQ batch stock, increases the stockist's stock, adds party outstanding, credits the MR's sales and target, marks the MR order billed and writes the audit trail — in one action.
* **Doctor sale via stockist** (logged in CBO) becomes a daily secondary sale: stockist stock goes down, MR and doctor sales go up, and the month-end statement reconciles.
* **Doctor sale direct from HQ** lands in *Orders to bill* for the office.
* A global date range (7D · 15D · 1M · 2M · Since start · Custom) really filters every overview.

## Tech

React + Vite + TypeScript · Tailwind · shadcn-style components on Radix · lucide-react · Recharts · Framer Motion · Zustand (persisted to localStorage) · HashRouter · date-fns · SheetJS (Excel export).

The demo data is generated deterministically (`src/data/seed.ts`): 13 stockists across Lucknow, Kanpur, Varanasi, Prayagraj and Gorakhpur, 40 products, ~230 batches, 15 MRs, 120 doctors, ~1,050 bills since the Jul 2026 launch. Only the visitor's own actions are stored, as a journal that is replayed on top of the seed (`src/store`).

## Run locally

```bash
npm install
npm run dev
npm run build
```

## Embedding

GitHub Pages serves the site without `X-Frame-Options`, so it can be embedded on https://www.berryxsystems.com/:

```html
<iframe src="https://berryxsystems.github.io/RxFlow/" style="width:100%;height:900px;border:0" title="RxFlow demo"></iframe>
```
