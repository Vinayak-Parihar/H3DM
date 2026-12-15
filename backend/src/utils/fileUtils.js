import fs from "node:fs/promises";
import path from "node:path";

const PUBLIC_DIR = path.resolve("public");

// "/images/x.png" -> public/images/x.png; ignores anything outside public/
export const removePublicFile = async (publicUrl) => {
  if (!publicUrl) return;
  const filePath = path.resolve(PUBLIC_DIR, `.${publicUrl}`);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return;
  await fs.unlink(filePath).catch(() => {});
};

// multer file -> "/images/x.png"
export const toPublicUrl = (file) => (file ? `/${file.destination.split("/").pop()}/${file.filename}` : undefined);
