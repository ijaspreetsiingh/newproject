/**
 * Reads a photo chosen from the device, resizes it in the browser and returns
 * a compact JPEG data URL. Storing the compressed photo on the record (instead
 * of uploading huge originals) keeps the record small and lets the backend PDF
 * renderer print it directly.
 */
export async function imageFileToDataUrl(file: File, maxDimension = 1600): Promise<string> {
  if (!/^image\/(png|jpe?g|webp|gif|bmp)$/i.test(file.type)) {
    throw new Error("Choose a JPG, PNG or WebP image");
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error("This image is larger than 12 MB — choose a smaller photo");
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Could not read this image file"));
      element.src = objectUrl;
    });
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error("Could not read this image size");
    const scale = Math.min(1, maxDimension / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Image resizing is not supported in this browser");
    // Transparent PNGs are flattened onto white so the printed photo has no black edges.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
