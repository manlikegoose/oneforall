
import { cloudinary } from "./cloudinary.js";
import { fileTypeFromBuffer } from "file-type";

const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export async function uploadProductImage(file: Express.Multer.File) {
  const detectedType = await fileTypeFromBuffer(file.buffer);

  if (!detectedType || !allowedTypes.includes(detectedType.mime)) {
    throw new Error("The uploaded file is not a supported image.");
  }

  return new Promise<{
    url: string;
    storageKey: string;
  }>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "oneforall/products",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp", "avif"],
        transformation: [
          { width: 2400, height: 2400, crop: "limit" },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error("Image upload failed."));
          return;
        }

        resolve({
          url: result.secure_url,
          storageKey: result.public_id,
        });
      }
    );

    stream.end(file.buffer);
  });
}
