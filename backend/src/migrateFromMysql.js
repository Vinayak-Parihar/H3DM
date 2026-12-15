// One-time copy of the old XAMPP MySQL data (hotel_menu_db) into MongoDB.
// Usage: npm run migrate            (refuses if MongoDB already has users)
//        npm run migrate -- --wipe (wipes users/hotels/menu items first)
import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import mongoose from "mongoose";
import connectDB from "./db/connection.js";
import { User } from "./models/user.model.js";
import { Hotel } from "./models/hotel.model.js";
import { MenuItem } from "./models/menuItem.model.js";
import { ITEM_TYPES } from "./constants.js";

const force = process.argv.includes("--wipe");

// Old paths look like "HotelAR_Backend/models/x.glb" or "/models/x.glb"; files now live in public/<folder>
const toPublicUrl = (oldPath, folder) => {
  if (!oldPath) return "";
  const fileName = path.basename(oldPath);
  return fs.existsSync(path.join("public", folder, fileName)) ? `/${folder}/${fileName}` : "";
};

const main = async () => {
  await connectDB();

  if (!force && (await User.estimatedDocumentCount()) > 0) {
    throw new Error("MongoDB already has users. Re-run with --wipe to wipe and re-import.");
  }

  const sql = await mysql.createConnection({
    host: process.env.MYSQL_HOST || "localhost",
    user: process.env.MYSQL_USER || "root",
    password: process.env.MYSQL_PASSWORD || "",
    database: process.env.MYSQL_DATABASE || "hotel_menu_db",
  });

  const [users] = await sql.query("SELECT * FROM users");
  const [hotels] = await sql.query("SELECT * FROM hotels");
  const [items] = await sql.query("SELECT * FROM menu_items");
  await sql.end();

  await Promise.all([User.deleteMany({}), Hotel.deleteMany({}), MenuItem.deleteMany({})]);

  // insertMany skips the pre("save") hash hook, so existing bcrypt hashes are kept as-is.
  // PHP writes "$2y$", node bcrypt expects "$2b$" (same algorithm).
  const userIdMap = new Map();
  for (const u of users) {
    // Old app allowed empty emails; ".invalid" is a reserved TLD, so this can never reach a real inbox
    const email = u.email || `${u.username.replace(/\W+/g, "_")}@no-email.invalid`;
    if (!u.email) console.warn(`User #${u.id} "${u.username}" has no email, using ${email}`);

    const [doc] = await User.insertMany([
      {
        username: u.username,
        email,
        phoneNumber: u.phone_number || undefined,
        role: u.role,
        password: u.password_hash.replace(/^\$2y\$/, "$2b$"),
        maxHotels: u.max_hotels ?? 1,
        maxMenuItemsPerHotel: u.max_menu_items_per_hotel ?? 50,
        createdAt: u.created_at,
      },
    ]);
    userIdMap.set(u.id, doc._id);
  }

  const hotelIdMap = new Map();
  for (const h of hotels) {
    const owner = userIdMap.get(h.owner_id);
    if (!owner) {
      console.warn(`Skipped hotel #${h.id} "${h.name}": owner #${h.owner_id} not found`);
      continue;
    }
    const doc = await Hotel.create({
      owner,
      name: h.name,
      address: h.address || undefined,
      contactInfo: h.contact_info || undefined,
      description: h.description || undefined,
    });
    hotelIdMap.set(h.id, doc._id);
  }

  // Hotel categories = the distinct categories its items use, in first-seen order
  for (const [oldId, newId] of hotelIdMap) {
    const categories = [...new Set(items.filter((i) => i.hotel_id === oldId).map((i) => i.category.trim()))];
    await Hotel.updateOne({ _id: newId }, { categories });
  }

  let itemCount = 0;
  for (const i of items) {
    const hotel = hotelIdMap.get(i.hotel_id);
    if (!hotel) {
      console.warn(`Skipped item #${i.id} "${i.item_name}": hotel #${i.hotel_id} not found`);
      continue;
    }
    const modelFile = toPublicUrl(i.model_file, "models");
    if (i.model_file && !modelFile) console.warn(`Item #${i.id} "${i.item_name}": 3D model file missing (${i.model_file})`);

    await MenuItem.create({
      hotel,
      name: i.item_name,
      category: i.category.trim(),
      description: i.description || undefined,
      price: Number(i.price),
      image: toPublicUrl(i.image_url, "images"),
      modelFile,
      type: ITEM_TYPES.includes(i.type) ? i.type : undefined,
      isAvailable: Boolean(i.is_available),
    });
    itemCount++;
  }

  console.log(`\nMigrated: ${userIdMap.size} users, ${hotelIdMap.size} hotels, ${itemCount} menu items`);
};

main()
  .catch((err) => {
    console.error("Migration failed:", err.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
