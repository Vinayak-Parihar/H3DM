# H3DM: 3D / AR restaurant menu

Customers scan a hotel's menu, tap a dish and see it in 3D on their table (markerless AR).
Owners manage hotels and menu items (photo + `.glb` model); admins manage owners.

| Part | Stack |
|---|---|
| `frontend/` | React 19, Vite, Tailwind CSS, React Router, axios, `<model-viewer>` |
| `backend/` | Node.js, Express 5, MongoDB (Mongoose), JWT (httpOnly cookie), bcrypt, multer |

## Setup

```bash
cd backend
npm install
cp .env.example .env    # set MONGODB_URL and ACCESS_TOKEN_SECRET
npm run dev             # http://localhost:3000

cd ../frontend
npm install
npm run dev             # https://localhost:5173 (self-signed cert, proxies /api, /images, /models)
```

Phones on the same Wi-Fi can open `https://<pc-ip>:5173`; AR needs HTTPS.

Uploaded photos and models are stored in `backend/public/images` and `backend/public/models` (not in git).

## Pages

- `/menu/:hotelSlug`: customer menu (slug is made from the hotel name once, e.g. `/menu/mh28`, and does not change on rename)
- `/ar/:itemId`: 3D / AR view
- `/login`: admin and owner login
- `/admin/owners`, `/admin/users/new`: admin
- `/owner/hotels`, `/owner/hotels/:hotelSlug/menu`: owner

## Creating an admin

```bash
cd backend
npm run seed:admin   # asks for username, email and password (hidden)
```

Entering an existing username resets that user's password and makes them admin.

## Migrating the old MySQL data

With XAMPP MySQL running and the old `.glb`/image files copied into `backend/public/`:

```bash
cd backend
npm run migrate            # refuses if MongoDB already has users
npm run migrate -- --wipe # wipe and re-import
```
