import { useEffect, useState } from "react";
import { X, Download, ExternalLink, File as FileIcon } from "lucide-react";

export type FileKind = "image" | "video" | "audio" | "other";

const EXTENSIONS: Record<Exclude<FileKind, "other">, string[]> = {
  image: ["jpg", "jpeg", "png", "gif", "webp", "bmp", "avif", "svg"],
  video: ["mp4", "webm", "m4v", "mov", "ogv"],
  audio: ["mp3", "m4a", "aac", "wav", "ogg", "oga", "flac", "opus"],
};

// Works out what kind of file this is from its extension.
export function getFileKind(name: string): FileKind {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  if (EXTENSIONS.image.includes(extension)) return "image";
  if (EXTENSIONS.video.includes(extension)) return "video";
  if (EXTENSIONS.audio.includes(extension)) return "audio";
  return "other";
}

// Builds the backend address that streams this file.
export function fileUrl(category: string, path: string) {
  return `/api/files/${category}?path=${encodeURIComponent(path)}`;
}

interface MediaViewerProps {
  file: { name: string; path: string };
  category: string;
  onClose: () => void;
}

export default function MediaViewer({ file, category, onClose }: MediaViewerProps) {
  const [playbackFailed, setPlaybackFailed] = useState(false);

  const kind = getFileKind(file.name);
  const url = fileUrl(category, file.path);

  // Close with the Escape key, and stop the page behind from scrolling.
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  const showFallback = kind === "other" || playbackFailed;

  return (
    <div className="viewer-backdrop" onClick={onClose}>
      <div className="viewer" onClick={(event) => event.stopPropagation()}>
        <header className="viewer-header">
          <span className="viewer-title">{file.name}</span>

          <a
            className="viewer-action"
            href={url}
            download={file.name}
            aria-label="Download"
            title="Download"
          >
            <Download size={18} />
          </a>

          <button
            type="button"
            className="viewer-action"
            onClick={onClose}
            aria-label="Close"
            title="Close"
          >
            <X size={18} />
          </button>
        </header>

        <div className="viewer-body">
          {showFallback ? (
            <div className="viewer-fallback">
              <FileIcon size={36} />
              <p>
                {playbackFailed
                  ? "Your browser can't play this format. MP4 and WebM work best."
                  : "No preview for this file type."}
              </p>

              <div className="viewer-buttons">
                <a href={url} target="_blank" rel="noreferrer">
                  <ExternalLink size={15} /> Open
                </a>
                <a href={url} download={file.name}>
                  <Download size={15} /> Download
                </a>
              </div>
            </div>
          ) : kind === "image" ? (
            <img src={url} alt={file.name} />
          ) : kind === "video" ? (
            <video
              src={url}
              controls
              autoPlay
              playsInline
              preload="metadata"
              onError={() => setPlaybackFailed(true)}
            />
          ) : (
            <audio
              src={url}
              controls
              autoPlay
              onError={() => setPlaybackFailed(true)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
