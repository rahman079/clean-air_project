/**
 * Cloudinary wrapper. If credentials are not configured (hackathon/local demo
 * without a Cloudinary account), falls back to storing images on local disk
 * under /uploads and serving them statically, so uploads still work end-to-end.
 */
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const hasCloudinaryConfig =
  process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;

let cloudinarySdk = null;
if (hasCloudinaryConfig) {
  cloudinarySdk = require('cloudinary').v2;
  cloudinarySdk.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
}

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

async function uploadBuffer(buffer, folder = 'complaints') {
  if (cloudinarySdk) {
    return new Promise((resolve, reject) => {
      const stream = cloudinarySdk.uploader.upload_stream({ folder }, (err, result) => {
        if (err) return reject(err);
        resolve({ url: result.secure_url, publicId: result.public_id });
      });
      stream.end(buffer);
    });
  }

  // Local fallback
  const filename = `${crypto.randomUUID()}.jpg`;
  const filepath = path.join(UPLOAD_DIR, filename);
  fs.writeFileSync(filepath, buffer);
  const baseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
  return { url: `${baseUrl}/uploads/${filename}`, publicId: filename };
}

module.exports = { uploadBuffer };
