import { useEffect, useRef, useState } from "react";
import { BarChart3, ImageOff, Loader2, RefreshCw } from "lucide-react";
import Button from "../common/Button";
import { fetchPrivateBlob } from "../../services/api";
import { resolveGeneratedFileUrl } from "../../utils/generatedFileUtils";
import { canPreviewImage, startImagePreview } from "../../services/imagePreview";

const panelClass = "flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-5 text-center";

function UnavailablePreview({ message, demo = false, onRetry }) {
  const Icon = demo ? BarChart3 : ImageOff;
  return (
    <div className={panelClass}>
      <Icon size={36} className={demo ? "text-primary-500" : "text-muted"} aria-hidden="true" />
      <p className="max-w-sm text-sm leading-relaxed text-muted" role="status">{message}</p>
      {onRetry && (
        <Button type="button" variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
          Retry Preview
        </Button>
      )}
    </div>
  );
}

function ImageLoading() {
  return (
    <div role="status" aria-live="polite"
      className="flex min-h-[180px] flex-col items-center justify-center gap-3">
      <Loader2 size={30} className="text-primary-500 motion-safe:animate-spin" aria-hidden="true" />
      <p className="text-xs text-muted">Loading generated image...</p>
    </div>
  );
}

function previewErrorMessage(error) {
  if (error?.status === 401) return "Your session has expired. Please sign in again.";
  if (error?.status === 403 || error?.status === 404) return "This image is unavailable.";
  if (error?.name === "AbortError") return "The image preview was canceled.";
  return error?.message || "Unable to load the generated image.";
}

// Each keyed attempt owns its request and its object URL. The URL is
// never kept in global state, a storage API, or the backend endpoint.
function PreviewAttempt({ fileUrl, fileName, alt, onRetry }) {
  const [preview, setPreview] = useState({ status: "loading", url: null, error: "" });
  const requestRef = useRef(null);

  useEffect(() => {
    setPreview({ status: "loading", url: null, error: "" });
    const request = startImagePreview({
      fileUrl,
      fileName,
      fetchBlob: fetchPrivateBlob,
      onReady: (url) => setPreview({ status: "decoding", url, error: "" }),
      onError: (error) => setPreview({
        status: "error", url: null, error: previewErrorMessage(error),
      }),
    });
    requestRef.current = request;
    return () => {
      request.dispose();
      if (requestRef.current === request) requestRef.current = null;
    };
  }, [fileUrl, fileName]);

  function handleDecodeError() {
    requestRef.current?.dispose();
    setPreview({ status: "error", url: null, error: "The browser could not decode the image." });
  }

  if (preview.status === "error") {
    return <UnavailablePreview message={preview.error} onRetry={onRetry} />;
  }

  return (
    <div className="relative min-w-0">
      {preview.status !== "loaded" && <ImageLoading />}
      {preview.url && (
        <img
          src={preview.url}
          alt={alt}
          onLoad={() => setPreview((current) =>
            current.url === preview.url ? { ...current, status: "loaded" } : current
          )}
          onError={handleDecodeError}
          className={`mx-auto h-auto max-h-[600px] w-full rounded-lg bg-white object-contain ${
            preview.status === "loaded" ? "block" : "hidden"
          }`}
        />
      )}
    </div>
  );
}

// A source change unmounts the entire previous preview before loading
// the new one. A retry does the same for the individual attempt.
function ImageRequest({ fileUrl, fileName, alt }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <PreviewAttempt
      key={attempt}
      fileUrl={fileUrl}
      fileName={fileName}
      alt={alt}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}

export default function AuthenticatedImagePreview({
  file,
  demoMode = false,
  enabled = true,
  alt,
}) {
  const isDemo = demoMode || file?.is_demo === true ||
    (typeof file?.task_id === "string" && file.task_id.startsWith("demo-history-"));
  if (isDemo) {
    return <UnavailablePreview demo message="Demo metadata only. The actual image is unavailable." />;
  }
  if (!enabled) return <UnavailablePreview message="Image preview is temporarily unavailable." />;
  const fileUrl = resolveGeneratedFileUrl(file?.download_url);
  if (!fileUrl || !canPreviewImage(file)) {
    return <UnavailablePreview message="A valid PNG or JPEG preview is unavailable." />;
  }

  return (
    <ImageRequest
      key={JSON.stringify([fileUrl, file.file_name])}
      fileUrl={fileUrl}
      fileName={file.file_name}
      alt={alt || `Generated image: ${file.file_name}`}
    />
  );
}
