
import { useRef, useState } from "react";
import { Upload, File, CheckCircle2, AlertCircle, X } from "lucide-react";

type Category = "media" | "documents" | "knowledge";

interface UploadItem {
  id: string;
  name: string;
  progress: number;
  status: "uploading" | "success" | "error";
  message?: string;
}

export default function UploadPanel() {
  const [category, setCategory] = useState<Category>("media");
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function updateUpload(id: string, updates: Partial<UploadItem>) {
    setUploads((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...updates } : item
      )
    );
  }

  function uploadFile(file: File) {
   // const id = crypto.randomUUID();  works only on https or localhost and not on http
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    setUploads((current) => [
      {
        id,
        name: file.name,
        progress: 0,
        status: "uploading"
      },
      ...current
    ]);

    const request = new XMLHttpRequest();

    request.open("POST", `/api/upload/${category}`);

    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        updateUpload(id, {
          progress: Math.round((event.loaded / event.total) * 100)
        });
      }
    };

    request.onload = () => {
      try {
        const response = JSON.parse(request.responseText);

        if (request.status >= 200 && request.status < 300 && response.success) {
          updateUpload(id, {
            progress: 100,
            status: "success"
          });

          window.dispatchEvent(new Event("mea-content-updated"));
        } else {
          updateUpload(id, {
            status: "error",
            message: response.message || "Upload failed"
          });
        }
      } catch {
        updateUpload(id, {
          status: "error",
          message: "Invalid server response"
        });
      }
    };

    request.onerror = () => {
      updateUpload(id, {
        status: "error",
        message: "Network error"
      });
    };

    request.onabort = () => {
      updateUpload(id, {
        status: "error",
        message: "Upload cancelled"
      });
    };

    const formData = new FormData();
    formData.append("file", file);

    request.send(formData);
  }

  function handleFiles(files: FileList | null) {
    if (!files) return;

    Array.from(files).forEach(uploadFile);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function clearCompleted() {
    setUploads((current) =>
      current.filter((item) => item.status === "uploading")
    );
  }

  return (
    <section className="upload-panel" id="uploads">
      <div className="upload-heading">
        <div>
          <h2>Upload files</h2>
          <p>Add content to your local mea library.</p>
        </div>
      </div>

      <div className="upload-category">
        <label htmlFor="upload-category">Destination</label>

        <select
          id="upload-category"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as Category)
          }
        >
          <option value="media">Media</option>
          <option value="documents">Documents</option>
          <option value="knowledge">Knowledge</option>
        </select>
      </div>

      <div
        className={`upload-dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(event.dataTransfer.files);
        }}
      >
        <div className="upload-icon">
          <Upload size={25} />
        </div>

        <h3>Drop files here</h3>
        <p>or choose files from your device</p>

        <button
          type="button"
          className="upload-button"
          onClick={() => inputRef.current?.click()}
        >
          Choose files
        </button>

        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(event) => handleFiles(event.target.files)}
        />

        <span>Maximum file size: 1 GB per file</span>
      </div>

      {uploads.length > 0 && (
        <div className="upload-queue">
          <div className="upload-queue-heading">
            <h3>Upload activity</h3>

            <button type="button" onClick={clearCompleted}>
              Clear completed
            </button>
          </div>

          {uploads.map((item) => (
            <div className="upload-item" key={item.id}>
              <div className="upload-file-icon">
                <File size={19} />
              </div>

              <div className="upload-file-info">
                <div className="upload-file-name">
                  <span>{item.name}</span>

                  {item.status === "success" && (
                    <CheckCircle2 size={17} />
                  )}

                  {item.status === "error" && (
                    <AlertCircle size={17} />
                  )}
                </div>

                <div className="upload-progress-track">
                  <div
                    className={`upload-progress-fill ${item.status}`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>

                <p>
                  {item.status === "uploading"
                    ? `${item.progress}% uploaded`
                    : item.status === "success"
                      ? "Upload complete"
                      : item.message || "Upload failed"}
                </p>
              </div>

              {item.status !== "uploading" && (
                <button
                  type="button"
                  className="upload-remove"
                  onClick={() =>
                    setUploads((current) =>
                      current.filter((upload) => upload.id !== item.id)
                    )
                  }
                  aria-label="Remove upload"
                >
                  <X size={17} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
