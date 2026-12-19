import {
  BarChart3,
  Image,
  Info,
} from "lucide-react";

import Card from "../common/Card";

import DownloadButton from "./DownloadButton";
import AuthenticatedImagePreview from "./AuthenticatedImagePreview";

import {
  isImageFile,
  getGeneratedFileSize,
} from "../../utils/generatedFileUtils";


// ========================================
// INDIVIDUAL CHART PREVIEW
// ========================================

function ChartPreview({
  file,
  demoMode,
}) {

  const isDemo = demoMode || file?.is_demo === true ||
    (typeof file?.task_id === "string" && file.task_id.startsWith("demo-history-"));

  return (
    <div
      className="min-w-0 overflow-hidden
                 rounded-xl border
                 border-border bg-background"
    >

      {/* ================================
          CHART HEADER
      ================================ */}

      <div
        className="flex flex-wrap
                   items-center
                   justify-between gap-3
                   border-b border-border p-4"
      >

        <div
          className="flex min-w-0
                     flex-1 items-center gap-3"
        >

          <div
            className="flex h-10 w-10
                       shrink-0 items-center
                       justify-center rounded-lg
                       bg-blue-500/10
                       text-blue-500"
          >

            <Image
              size={21}
              aria-hidden="true"
            />

          </div>

          <div className="min-w-0">

            <p
              className="break-all text-sm
                         font-semibold
                         text-foreground"
            >

              {file.file_name}

            </p>

            <p className="mt-1 text-xs text-muted">

              {getGeneratedFileSize(file)}

            </p>

          </div>

        </div>


        <DownloadButton

          file={file}

          demoMode={isDemo}

        />

      </div>


      {/* ================================
          CHART PREVIEW AREA
      ================================ */}

      <div className="p-3 sm:p-4">

        <AuthenticatedImagePreview
          file={file}
          demoMode={isDemo}
          alt={`Generated chart: ${file.file_name}`}
        />

      </div>

    </div>
  );

}


// ========================================
// CHART VIEWER COMPONENT
// ========================================

export default function ChartViewer({
  files = [],
  demoMode = true,
}) {

  const chartFiles = Array.isArray(files)

    ? files.filter(isImageFile)

    : [];


  if (chartFiles.length === 0) {
    return null;
  }


  return (
    <Card

      title="Generated Charts"

      description="Visual outputs produced by the workflow."

      icon={BarChart3}

    >

      <div className="space-y-4">

        {chartFiles.map((file, index) => (

          <ChartPreview

            key={`${file.download_url || file.file_name}-${index}`}

            file={file}

            demoMode={demoMode}

          />

        ))}


        <div
          className="flex items-start gap-2
                     rounded-lg
                     bg-surface-hover/50
                     p-3"
        >

          <Info

            size={16}

            className="mt-0.5 shrink-0
                       text-primary-500"

            aria-hidden="true"

          />

          <p
            className="text-xs
                       leading-relaxed
                       text-muted"
          >

            Generated charts are displayed
            as image files. Download the
            original image for use in reports
            and presentations.

          </p>

        </div>

      </div>

    </Card>
  );

}
