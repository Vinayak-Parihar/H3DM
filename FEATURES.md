# H3DM feature roadmap

Status: ✅ done · ⬜ planned

**Progress:** 8 of 17 done (1, 2, 3, 4, 5, 8, 11, 17)

## Customer menu

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 1 | Search box | ✅ | Find an item by name |
| 2 | Veg / non-veg filter | ✅ | Icon buttons: tap the green or red mark to show only veg or only non-veg |
| 3 | Hotel info on the menu | ✅ | Description, address (opens Google Maps) and phone/email (tap to call or mail) under the heading |
| 4 | Language toggle (English / Marathi / Hindi) | ✅ | Owner fills Marathi/Hindi name and description in the item form; EN / मराठी / हिंदी buttons appear on the menu once any item has them. Empty fields fall back to English; category names stay as entered |
| 5 | "Bestseller" / "Chef's special" tag | ✅ | Tag dropdown in the item form; badge above the item name on the menu |
| 17 | Responsive layout | ✅ | 1 column on phones, 2 on laptops, 3 on large screens; centred header with logo |

## Ordering

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 6 | Table QR codes and ordering | ⬜ | `/menu/:hotelSlug?table=5`, cart, live orders on the owner dashboard |
| 7 | Call waiter / ask for bill | ⬜ | Button on the menu, alert on the dashboard |

## Owner dashboard

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 8 | One-click out of stock | ✅ | Out of stock / In stock button on each item in Menu items; hidden items show a red "Out of stock" label |
| 9 | Reorder items | ⬜ | Drag to arrange items inside a category |
| 10 | Scan analytics | ⬜ | Menu opens per day, most viewed 3D/AR items |
| 11 | Hotel logo and theme colour | ✅ | Set in My Hotels → edit. Logo shows at the top of the menu; colour replaces the green on chips, 3D buttons and prices |

## 3D / AR

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 12 | Photo from the 3D model | ⬜ | Generate a thumbnail when an item has no photo |
| 13 | Compress model files | ⬜ | Smaller `.glb` on upload so phones load faster |

## Technical / security

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 14 | Owner "forgot password" | ⬜ | Reset link by email or OTP |
| 15 | Cloud storage for images and models | ⬜ | Cloudinary or S3, needed before deploying |
| 16 | Live deploy | ⬜ | Public domain with a real HTTPS certificate, so QR codes work anywhere |

## Already built

- 3D models with markerless AR (`<model-viewer>`)
- Hotel slugs in all URLs
- Admin: owners with their hotels, reset owner password, edit limits, delete owner
- Per-hotel categories
- Veg / non-veg symbols on the customer menu
- Menu QR code with the hotel name, download and copy link
