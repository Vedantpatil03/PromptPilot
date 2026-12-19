import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import toast from "react-hot-toast";
import Button from "../common/Button";
import { fetchPrivateBlob } from "../../services/api";
import { resolveGeneratedFileUrl } from "../../utils/generatedFileUtils";

export default function DownloadButton({
  file = null,
  demoMode = true,
  disabled = false,
  size = "sm",
  className = "",
}) {
  const [isDownloading, setIsDownloading] = useState(false);
  const activeRequestRef = useRef(null);
  const mountedRef = useRef(false);
  const downloadUrl = resolveGeneratedFileUrl(file?.download_url);
  const fileName = (typeof file?.file_name === "string" && file.file_name ? file.file_name : "generated_file")
    .replace(/[\\/\x00-\x1f]/g, "_");
  const isDemo = demoMode || file?.is_demo === true;

  useEffect(() => {
    mountedRef.current = true;
    setIsDownloading(false);
    return () => {
      mountedRef.current = false;
      activeRequestRef.current?.abort();
      activeRequestRef.current = null;
    };
  }, [downloadUrl]);

  async function handleDownload() {
    if (disabled || isDemo || !downloadUrl || activeRequestRef.current) return;
    const controller = new AbortController();
    activeRequestRef.current = controller;
    setIsDownloading(true);
    let objectUrl = null;
    let link = null;
    try {
      const blob = await fetchPrivateBlob(downloadUrl, { signal: controller.signal });
      if (blob.size === 0) throw new Error("The downloaded file is empty.");
      if (!mountedRef.current || controller.signal.aborted || activeRequestRef.current !== controller) return;
      objectUrl = URL.createObjectURL(blob);
      link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      toast.success("File download started.");
    } catch (error) {
      if (mountedRef.current && !controller.signal.aborted && error?.name !== "AbortError" && error?.status !== 401) {
        toast.error(error?.message || "Unable to download the file.");
      }
    } finally {
      link?.remove();
      if (objectUrl) {
        const url = objectUrl;
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      }
      if (activeRequestRef.current === controller) {
        activeRequestRef.current = null;
        if (mountedRef.current) setIsDownloading(false);
      }
    }
  }

  const isUnavailable = isDemo || !downloadUrl;
  const title = isDemo ? "Downloads are unavailable in demo mode."
    : !downloadUrl ? "A valid download URL is unavailable." : `Download ${fileName}`;

  return (
    <Button type="button" variant="secondary" size={size} icon={Download}
      loading={isDownloading} disabled={disabled || isUnavailable || isDownloading}
      onClick={handleDownload} title={title} aria-label={`Download ${fileName}`}
      className={className}>
      {isDownloading ? "Downloading..." : "Download"}
    </Button>
  );
}
