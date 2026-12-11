/* Demo for XL Contracting by Built Like This. Real public details from their site; hours and open times are samples.
   Pay deposit is optional: set roof.deposit.enabled to false to hide it. At go-live the roofer supplies their own Stripe Payment Link in roof.deposit.url. */
window.SITE = {
 "mode": "demo",
 "niche": "roof",
 "business": {
  "name": "XL Contracting",
  "kicker": "Roofing · Roscoe, IL",
  "tagline": "Roofing for Roscoe, Rockford, Madison, Milwaukee and Lake Geneva.",
  "city": "Roscoe, IL",
  "address": "11415 Main St, Roscoe, IL 61073",
  "phone": {
   "display": "(844) 507-6551",
   "dial": "+18445076551"
  },
  "email": "",
  "hours": [
   {
    "day": "Monday",
    "open": "08:00",
    "close": "17:00"
   },
   {
    "day": "Tuesday",
    "open": "08:00",
    "close": "17:00"
   },
   {
    "day": "Wednesday",
    "open": "08:00",
    "close": "17:00"
   },
   {
    "day": "Thursday",
    "open": "08:00",
    "close": "17:00"
   },
   {
    "day": "Friday",
    "open": "08:00",
    "close": "17:00"
   },
   {
    "day": "Saturday",
    "open": "09:00",
    "close": "12:00"
   },
   {
    "day": "Sunday",
    "closed": true
   }
  ],
  "closedDates": [
   "2026-12-25",
   "2027-01-01"
  ]
 },
 "theme": {
  "bg": "#f5f5f4",
  "surface": "#ffffff",
  "ink": "#1c1917",
  "muted": "#57534e",
  "line": "#e7e5e4",
  "accent": "#7c3aed",
  "accentInk": "#fff",
  "dark": "#1c1917",
  "darkInk": "#fafaf9",
  "radius": "10px",
  "fontHead": "\"Segoe UI\", \"Helvetica Neue\", Arial, sans-serif",
  "fontBody": "system-ui, -apple-system, \"Segoe UI\", Roboto, Arial, sans-serif"
 },
 "hero": {
  "headline": "A roof you can count on, from XL Contracting.",
  "text": "See a rough price in seconds, book an inspection online, or ask for an exact quote.",
  "art": "grid"
 },
 "actions": [
  {
   "id": "book",
   "label": "Book an inspection",
   "shortLabel": "Book",
   "flow": "appointment",
   "mode": "book",
   "primary": true,
   "live": {
    "url": "PLACEHOLDER_SCHEDULER_URL",
    "provider": "XL Contracting's scheduler"
   }
  },
  {
   "id": "quote",
   "label": "Request a quote",
   "shortLabel": "Get a quote",
   "flow": "quote",
   "mode": "book",
   "live": {
    "url": "PLACEHOLDER_QUOTE_FORM_URL",
    "provider": "XL Contracting's quote form"
   }
  }
 ],
 "services": [
  {
   "id": "inspect",
   "name": "Free roof inspection",
   "desc": "We look at your roof, take photos and walk you through what we found.",
   "priceCents": 0,
   "durationMin": 60
  },
  {
   "id": "roof-replacement",
   "name": "Roof replacement",
   "desc": "Priced after a look at your roof.",
   "quote": true
  },
  {
   "id": "roof-repair",
   "name": "Roof repair",
   "desc": "Priced after a look at your roof.",
   "quote": true
  },
  {
   "id": "roof-inspections",
   "name": "Roof inspections",
   "desc": "Priced after a look at your roof.",
   "quote": true
  },
  {
   "id": "hail-damage-repair",
   "name": "Hail damage repair",
   "desc": "Priced after a look at your roof.",
   "quote": true
  },
  {
   "id": "siding",
   "name": "Siding",
   "desc": "Priced after a look at your roof.",
   "quote": true
  },
  {
   "id": "gutters-and-gutter-guards",
   "name": "Gutters and gutter guards",
   "desc": "Priced after a look at your roof.",
   "quote": true
  }
 ],
 "staff": [],
 "booking": {
  "slotMinutes": 60,
  "daysAhead": 14,
  "leadMinutes": 1440,
  "busyPct": 45,
  "seed": "xl-contracting",
  "fullyBooked": []
 },
 "invoices": {
  "demo": []
 },
 "sections": [
  "services",
  "hours",
  "policies",
  "contact"
 ],
 "servicesNote": "Book an inspection online. Every roof job gets a written quote before any work starts.",
 "policies": [
  "Hours and open times shown here are samples.",
  "Every job gets a written quote first.",
  "Deposits are only taken after you approve a quote."
 ],
 "photos": [],
 "roof": {
  "freeInspection": true,
  "claims": [
   "Family-owned",
   "5-year craftsmanship warranty",
   "Free roof inspection"
  ],
  "video": {
   "src": ""
  },
  "deposit": {
   "enabled": true,
   "url": "PLACEHOLDER_STRIPE_PAYMENT_LINK"
  }
 }
};
