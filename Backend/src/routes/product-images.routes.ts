
import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAdmin } from "../middleware/auth.js";
import { productImageUpload } from "../middleware/upload.js";
import { uploadProductImage } from "../lib/upload-image.js";
import { cloudinary } from "../lib/cloudinary.js";

const router = Router();

router.use(requireAdmin);

type UploadedImage = {
  url: string;
  storageKey: string;
};

// UPLOAD multiple images for a product
router.post("/:productId", productImageUpload, async (req, res, next) => {
  const uploadedPublicIds: string[] = [];

  try {
    const productId = String(req.params.productId);

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true },
    });

    if (!product) {
      res.status(404).json({ message: "Product not found." });
      return;
    }

    const files = req.files as Express.Multer.File[];

    if (!files || files.length === 0) {
      res.status(400).json({ message: "Please select at least one image." });
      return;
    }

    const existingImages = await prisma.productImage.count({
      where: { productId: product.id },
    });

    if (existingImages + files.length > 8) {
      res.status(400).json({
        message: "A product can have a maximum of 8 images.",
      });
      return;
    }

    const uploadedImages: UploadedImage[] = [];

    for (const file of files) {
      const uploaded = await uploadProductImage(file);
      uploadedPublicIds.push(uploaded.storageKey);
      uploadedImages.push(uploaded);
    }

    const images = await prisma.$transaction(async (tx) => {
      const created = [];

      for (let index = 0; index < uploadedImages.length; index++) {
        const uploaded = uploadedImages[index];

        const image = await tx.productImage.create({
          data: {
            productId: product.id,
            url: uploaded.url,
            storageKey: uploaded.storageKey,
            altText: `ONEFORALL product image ${existingImages + index + 1}`,
            isCover: existingImages === 0 && index === 0,
            position: existingImages + index,
          },
        });

        created.push(image);
      }

      return created;
    });

    res.status(201).json({
      message: "Product images uploaded successfully.",
      images,
    });
  } catch (error) {
    await Promise.all(
      uploadedPublicIds.map((publicId) =>
        cloudinary.uploader
          .destroy(publicId, { resource_type: "image" })
          .catch(() => null)
      )
    );

    next(error);
  }
});

// SET COVER IMAGE
router.patch("/:productId/:imageId/cover", async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const imageId = String(req.params.imageId);

    const image = await prisma.productImage.findFirst({
      where: { id: imageId, productId },
      select: { id: true },
    });

    if (!image) {
      res.status(404).json({ message: "Product image not found." });
      return;
    }

    await prisma.$transaction([
      prisma.productImage.updateMany({
        where: { productId },
        data: { isCover: false },
      }),
      prisma.productImage.update({
        where: { id: imageId },
        data: { isCover: true },
      }),
    ]);

    res.json({ message: "Cover image updated successfully." });
  } catch (error) {
    next(error);
  }
});

// REORDER IMAGES
router.patch("/:productId/reorder", async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const { imageIds } = req.body;

    if (
      !Array.isArray(imageIds) ||
      imageIds.length > 8 ||
      !imageIds.every((id) => typeof id === "string") ||
      new Set(imageIds).size !== imageIds.length
    ) {
      res.status(400).json({ message: "Invalid image order." });
      return;
    }

    const existingImages = await prisma.productImage.findMany({
      where: { productId },
      select: { id: true },
    });

    if (
      existingImages.length !== imageIds.length ||
      !existingImages.every((image) => imageIds.includes(image.id))
    ) {
      res.status(400).json({
        message: "The image list must include every product image exactly once.",
      });
      return;
    }

    await prisma.$transaction(
      imageIds.map((id: string, position: number) =>
        prisma.productImage.update({
          where: { id },
          data: { position },
        })
      )
    );

    res.json({ message: "Product images reordered successfully." });
  } catch (error) {
    next(error);
  }
});

// DELETE AN IMAGE
router.delete("/:productId/:imageId", async (req, res, next) => {
  try {
    const productId = String(req.params.productId);
    const imageId = String(req.params.imageId);

    const image = await prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      res.status(404).json({ message: "Product image not found." });
      return;
    }

    const remainingImages = await prisma.productImage.findMany({
      where: {
        productId,
        id: { not: imageId },
      },
      orderBy: { position: "asc" },
    });

    await prisma.$transaction(async (tx) => {
      await tx.productImage.delete({
        where: { id: imageId },
      });

      for (let index = 0; index < remainingImages.length; index++) {
        await tx.productImage.update({
          where: { id: remainingImages[index].id },
          data: {
            position: index,
            isCover: index === 0,
          },
        });
      }
    });

    try {
      await cloudinary.uploader.destroy(image.storageKey, {
        resource_type: "image",
      });
    } catch (storageError) {
      console.error("Cloudinary deletion failed:", storageError);
    }

    res.json({ message: "Product image deleted successfully." });
  } catch (error) {
    next(error);
  }
});

export default router;
