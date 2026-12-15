import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";

// field name -> folder under public/ and allowed extensions
const UPLOAD_RULES = {
  image: { folder: "public/images", extensions: [".png", ".jpg", ".jpeg", ".webp"] },
  logo: { folder: "public/images", extensions: [".png", ".jpg", ".jpeg", ".webp"] },
  modelFile: { folder: "public/models", extensions: [".glb"] },
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_RULES[file.fieldname].folder),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-z0-9_-]+/gi, "_")
      .slice(0, 40);
    cb(null, `${base}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const rule = UPLOAD_RULES[file.fieldname];
  const ext = path.extname(file.originalname).toLowerCase();
  if (rule?.extensions.includes(ext)) return cb(null, true);
  cb(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 50 * 1024 * 1024 }, // 3D models can be large
});

export const hotelLogoUpload = upload.single("logo");

export const menuItemUpload = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "modelFile", maxCount: 1 },
]);
