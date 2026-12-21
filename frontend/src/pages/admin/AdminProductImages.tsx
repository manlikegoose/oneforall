
import { useEffect, useState } from "react";

type ProductImage = {
  id: string;
  url: string;
  altText?: string | null;
  isCover: boolean;
  position: number;
};

type Props = {
  productId: string;
  initialImages?: ProductImage[];
};

const API = `${
  import.meta.env.VITE_API_URL || "http://localhost:5000"
}/api/admin/product-images`;

const MAX_IMAGES = 8;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
];

export default function AdminProductImages({
  productId,
  initialImages = [],
}: Props) {
  const [images, setImages] = useState<ProductImage[]>(initialImages);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const remainingSlots = Math.max(
    0,
    MAX_IMAGES - images.length - files.length
  );

  // Clean up temporary preview URLs when they are replaced or removed.
  useEffect(() => {
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview));
    };
  }, [previews]);

  function selectFiles(selected: FileList | null) {
    if (!selected) return;

    setMessage("");

    const selectedFiles = Array.from(selected);

    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of selectedFiles) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        errors.push(`${file.name}: unsupported image format.`);
        continue;
      }

      if (file.size > MAX_FILE_SIZE) {
        errors.push(`${file.name}: exceeds the 8MB limit.`);
        continue;
      }

      validFiles.push(file);
    }

    const availableSlots = Math.max(
      0,
      MAX_IMAGES - images.length - files.length
    );

    const acceptedFiles = validFiles.slice(0, availableSlots);

    if (validFiles.length > availableSlots) {
      errors.push(
        `Only ${availableSlots} additional image(s) can be selected.`
      );
    }

    if (acceptedFiles.length > 0) {
      const combined = [...files, ...acceptedFiles];

      setFiles(combined);
      setPreviews(
        combined.map((file) => URL.createObjectURL(file))
      );
    }

    if (errors.length > 0) {
      setMessage(errors.join(" "));
    } else if (acceptedFiles.length > 0) {
      setMessage(`${acceptedFiles.length} image(s) ready to upload.`);
    }
  }

  async function uploadImages() {
    if (!files.length || loading) return;

    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();

      files.forEach((file) => {
        formData.append("images", file);
      });

      const response = await fetch(`${API}/${productId}`, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Image upload failed.");
      }

      const uploadedImages: ProductImage[] = data.images || [];

      setImages((current) => [...current, ...uploadedImages]);

      setFiles([]);
      setPreviews([]);

      setMessage("Images uploaded successfully.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Upload failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function setCover(imageId: string) {
    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${productId}/${imageId}/cover`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update cover image.");
      }

      setImages((current) =>
        current.map((image) => ({
          ...image,
          isCover: image.id === imageId,
        }))
      );

      setMessage("Cover image updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not update cover."
      );
    } finally {
      setLoading(false);
    }
  }

  async function removeImage(imageId: string) {
    if (loading) return;

    if (!window.confirm("Remove this image?")) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${productId}/${imageId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not remove image.");
      }

      setImages((current) =>
        current
          .filter((image) => image.id !== imageId)
          .map((image, index) => ({
            ...image,
            position: index,
          }))
      );

      setMessage("Image removed.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not remove image."
      );
    } finally {
      setLoading(false);
    }
  }

  async function moveImage(index: number, direction: -1 | 1) {
    if (loading) return;

    const nextIndex = index + direction;

    if (nextIndex < 0 || nextIndex >= images.length) return;

    const reordered = [...images];

    [reordered[index], reordered[nextIndex]] = [
      reordered[nextIndex],
      reordered[index],
    ];

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch(`${API}/${productId}/reorder`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageIds: reordered.map((image) => image.id),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not reorder images.");
      }

      setImages(
        reordered.map((image, position) => ({
          ...image,
          position,
        }))
      );

      setMessage("Image order updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not reorder images."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="admin-image-manager">
      <div className="admin-form-section">
        <h3>Product photography</h3>

        <p>
          Upload up to 8 images. JPG, PNG, WEBP or AVIF.
          Maximum 8MB per image.
        </p>

        <p>
          {images.length + files.length} of {MAX_IMAGES} images selected.
        </p>

        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          multiple
          disabled={loading || remainingSlots === 0}
          onChange={(event) => {
            selectFiles(event.target.files);
            event.currentTarget.value = "";
          }}
        />

        {previews.length > 0 && (
          <div className="admin-image-grid">
            {previews.map((preview, index) => (
              <div className="admin-image-item" key={preview}>
                <img
                  src={preview}
                  alt={`Upload preview ${index + 1}`}
                />
                <span>New image {index + 1}</span>
              </div>
            ))}
          </div>
        )}

        {files.length > 0 && (
          <button
            type="button"
            className="admin-button"
            onClick={uploadImages}
            disabled={loading}
          >
            {loading
              ? "Uploading..."
              : `Upload ${files.length} image(s)`}
          </button>
        )}
      </div>

      {images.length > 0 && (
        <div className="admin-form-section">
          <h3>Uploaded images ({images.length})</h3>

          <div className="admin-image-grid">
            {images.map((image, index) => (
              <div className="admin-image-item" key={image.id}>
                <img
                  src={image.url}
                  alt={image.altText || "Product image"}
                />

                {image.isCover && <strong>Cover image</strong>}

                <div className="admin-image-actions">
                  {!image.isCover && (
                    <button
                      type="button"
                      onClick={() => setCover(image.id)}
                      disabled={loading}
                    >
                      Set cover
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => moveImage(index, -1)}
                    disabled={loading || index === 0}
                  >
                    Move left
                  </button>

                  <button
                    type="button"
                    onClick={() => moveImage(index, 1)}
                    disabled={loading || index === images.length - 1}
                  >
                    Move right
                  </button>

                  <button
                    type="button"
                    onClick={() => removeImage(image.id)}
                    disabled={loading}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {message && (
        <p role="status" aria-live="polite">
          {message}
        </p>
      )}
    </section>
  );
}
