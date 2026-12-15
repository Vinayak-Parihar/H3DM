import mongoose, { Schema } from "mongoose";

const hotelSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 255,
    },
    // Public URL key (/menu/<slug>). Set once from the name and never changed,
    // so printed QR codes and shared links keep working after a rename.
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    contactInfo: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    description: {
      type: String,
      trim: true,
    },
    logo: String, // "/images/x.png"
    // Customer menu accent colour, e.g. "#3b533b"; empty = app default
    themeColor: {
      type: String,
      match: [/^#[0-9a-f]{6}$/i, "Theme colour must look like #3b533b"],
    },
    // Customer menu settings: which food-type filter buttons to show
    showVegFilter: { type: Boolean, default: true },
    showNonVegFilter: { type: Boolean, default: true },
    // Menu categories in display order; menu items must use one of these
    categories: {
      type: [{ type: String, trim: true, maxlength: 50 }],
      default: [],
    },
  },
  { timestamps: true }
);

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "hotel";

// "mh15", "mh15-2", "mh15-3"... picks the first free one
hotelSchema.pre("validate", async function () {
  if (this.slug) return;
  let base = slugify(this.name || "");
  if (base === "mine") base = "mine-hotel"; // /api/hotels/mine is a route
  const taken = await this.constructor
    .find({ slug: new RegExp(`^${base}(-\\d+)?$`) })
    .select("slug")
    .lean();
  const used = new Set(taken.map((h) => h.slug));
  let slug = base;
  for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
  this.slug = slug;
});

export const Hotel = mongoose.model("Hotel", hotelSchema);
