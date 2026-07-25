# Charleston Donuts Ordering V2

Parallel development repository for Theresa's new menu and paid Order Ahead workflow.

## Safety controls

- This repository contains **no CNAME file** and therefore is not connected to `charleston-donuts.com`.
- The original `.git` history was removed before packaging.
- Order submission, Formspree, POS and payment processing are disabled.
- The yellow TEST MODE banner must remain visible until the production launch is approved.

## Test page

The repository root (`index.html`) opens the V2 ordering menu.

## New V2 files

- `index.html` — test ordering page
- `menu-v2.css` — V2-specific appearance and responsive layout
- `menu-v2-data.js` — structured menu, parent items and modifier hierarchy
- `menu-v2.js` — filtering, configurable products, donut-box builder, cart and test review
- `original-home.html` — preserved copy of the prior homepage

## Current development scope

- Category filtering and search
- Product cards using current website aesthetics
- Required modifier validation
- Dozen and half-dozen quantity builders
- Flavor and size choices
- Cart totals and estimated tax
- Test-only order review

## Items requiring verification

Options marked in the interface as pending must be compared with the nested Grubhub selections before launch. Current Grubhub prices should also be reconciled to Theresa's approved website prices.

## GitHub Pages

Publish from the repository's `main` branch and root folder. Do not add a custom domain during testing.
