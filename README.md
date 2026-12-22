This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
# the_roll
# the-roll
# the-roll

## Interactive portfolio demo

This website is an illustrative restaurant experience, not a live restaurant
commerce system. The menu prices, availability, pickup/checkout, and table
reservations are mock data. No payment provider, restaurant reservation service,
email, SMS, or order submission API is connected. The checkout and reservation
pages must describe the results as simulated; do not solicit real card or
personal details. Only local browser storage is used for demo state.

The homepage keeps the original tabletop photography and its separate rotating
platter layer: portrait screens rotate the surrounding set, while the central
logo remains upright. Motion responds to both scroll directions and respects
`prefers-reduced-motion`.

### Dine-in open-tab demo

Visit `/table` to simulate scanning a table QR, select a table, and open
`/service` in another tab in the same browser. The guest sends rounds; the staff
view updates through localStorage and can advance received → preparing → ready
→ served. The guest keeps ordering against a single running total, requests
assistance, or closes the tab with simulated online payment or cash at the
counter. Cash is not marked paid until staff confirms receipt. Staff can reset
a table after payment and service are both complete. This is a local demo, not
a real multi-device service, POS, payment or authenticated kitchen integration.

### Fully booked and waitlist simulation

Dates ending in a multiple of five are deliberately fully booked so the guest
can try the waitlist from /booking. Join with fictional contact details and a
seating preference; open /service/waitlist in a second tab of the same browser
to release a simulated seating. The guest may decline (keep waiting), accept
the offered time (converts into a demo reservation), or leave the list. Only
browser storage is used; there is no real notification or restaurant capacity
integration.

### Languages

Use the EN / ES / PT selector in the header throughout the demo. Direct
links such as `/?lang=es` and `/booking?lang=pt` set the language for the
browser tab; navigation keeps that choice. PT is European Portuguese. Demo
storage uses stable IDs and original prices rather than translated labels so
switching language does not alter a reservation, order, table or bill.

### Restaurant operations showcase (browser demo)

The staff view also links to the dining-room floor map, waitlist and menu
availability controls. Use the same browser with two or more tabs to watch
the guest and staff interactions update. Start from the guest booking or
tableside ordering view; the floor plan can assign a confirmed example
booking to a compatible table and check it in, while the kitchen receives
rounds and advances their status. Availability toggles block new drafts
from becoming orders if a dish is marked sold out. Sent rounds remain
unchanged.

The sample allergen tags and pairing suggestions are illustrative only,
not a verified ingredient database or cross-contact assessment. Filters
hide matching sample tags; they never identify a meal as medically safe.
No real allergy or personal details are required.

The tableside checkout supports simulated payment by selected item units,
equal shares, or the remaining balance, including cash at the demo counter.
Amounts are reconciled in cents; the demo locks further ordering once a
partial payment starts to preserve the allocation. Real multi-device
locking, card processing, receipts for tax purposes, POS integration,
authentication, table capacity and allergen verification require a proper
production backend and restaurant-provided information.
