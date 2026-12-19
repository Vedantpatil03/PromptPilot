/** Validate and manage temporary image URLs for authenticated file previews. */

export const MAX_PREVIEW_BYTES = 20 * 1024 * 1024;

const PNG_HEADER = [137, 80, 78, 71, 13, 10, 26, 10];
const JPEG_HEADER = [255, 216, 255];

function imageTypeForName(fileName) {
  if (typeof fileName !== "string" || !fileName.includes(".")) return null;
  const extension = fileName.split(".").pop().toLowerCase();
  if (extension === "png") return "image/png";
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  return null;
}

export function canPreviewImage(file) {
  return Boolean(imageTypeForName(file?.file_name));
}

export async function validatePreviewBlob(blob, fileName) {
  const expected = imageTypeForName(fileName);
  if (!expected) throw new Error("Only PNG and JPEG images can be previewed.");
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error("The generated image is empty or unavailable.");
  }
  if (blob.size > MAX_PREVIEW_BYTES) {
    throw new Error("The image is too large to preview. Download it instead.");
  }
  const type = blob.type.split(";")[0].trim().toLowerCase();
  if (type !== expected) {
    throw new Error("The server did not return the expected image type.");
  }
  const signature = expected === "image/png" ? PNG_HEADER : JPEG_HEADER;
  const bytes = new Uint8Array(await blob.slice(0, signature.length).arrayBuffer());
  if (bytes.length !== signature.length || !signature.every((byte, index) => bytes[index] === byte)) {
    throw new Error("The returned file is not a valid preview image.");
  }
  return blob;
}

/**
 * Begin one authenticated image request. The supplied fetchBlob is the
 * application's private binary transport, NOT a raw browser fetch.
 *
 * dispose() cancels the request, prevents late callbacks and releases
 * any object URL created by this attempt. Call it on unmount, retry,
 * session changes or source changes.
 */
export function startImagePreview({
  fileUrl,
  fileName,
  fetchBlob,
  onReady,
  onError,
  createObjectURL = (blob) => URL.createObjectURL(blob),
  revokeObjectURL = (url) => URL.revokeObjectURL(url),
}) {
  const controller = new AbortController();
  let active = true;
  let objectUrl = null;

  function dispose() {
    active = false;
    controller.abort();
    if (objectUrl !== null) {
      revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  }

  const done = (async () => {
    try {
      const blob = await fetchBlob(fileUrl, { signal: controller.signal });
      if (!active) return;
      await validatePreviewBlob(blob, fileName);
      if (!active) return;
      objectUrl = createObjectURL(blob);
      onReady(objectUrl);
    } catch (error) {
      if (!active) return;
      // Release the URL even if a consumer unexpectedly throws.
      if (objectUrl !== null) {
        revokeObjectURL(objectUrl);
        objectUrl = null;
      }
      onError(error);
    }
  })();

  return { dispose, done };
}
