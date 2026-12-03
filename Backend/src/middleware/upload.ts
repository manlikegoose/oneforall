
import multer from "multer";

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB per image
    files: 8, // Maximum 8 images per upload
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedImageTypes.includes(file.mimetype)) {
      callback(
        new Error("Only JPEG, PNG, WebP and AVIF images are allowed.")
      );
      return;
    }

    callback(null, true);
  },
});

export const productImageUpload = upload.array("images", 8);
