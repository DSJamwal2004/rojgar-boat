// Image uploads. Uses Cloudinary when configured; otherwise stores files on local
// disk under backend/uploads (fine for local development, not for production hosting).
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { config } = require("../config/env");
const { bad } = require("./validate");

const UPLOAD_DIR = path.join(__dirname, "..", "uploads");
const ALLOWED = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED[file.mimetype]) return cb(bad("Only JPG, PNG or WEBP photos are allowed"));
    cb(null, true);
  },
});

// Check magic bytes so a renamed non-image file is rejected.
function looksLikeImage(buf) {
  if (!buf || buf.length < 12) return false;
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const webp = buf.slice(0, 4).toString() === "RIFF" && buf.slice(8, 12).toString() === "WEBP";
  return jpg || png || webp;
}

async function storeImage(file, folder) {
  if (!file) throw bad("Please choose a photo");
  if (!looksLikeImage(file.buffer)) throw bad("That file is not a valid image");

  if (config.cloudinaryEnabled) {
    const cloudinary = require("../config/cloudinary");
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, transformation: [{ width: 800, height: 800, crop: "limit", quality: "auto", fetch_format: "auto" }] },
        (err, r) => (err ? reject(err) : resolve(r))
      );
      stream.end(file.buffer);
    });
    return result.secure_url;
  }

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const name = crypto.randomBytes(16).toString("hex") + ALLOWED[file.mimetype];
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}

module.exports = { upload, storeImage, UPLOAD_DIR };
