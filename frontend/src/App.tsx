
import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
Trash2,
  RadioTower,
  Wifi,
  Film,
  BookOpen,
  FileText,
  HardDrive,
  Activity,
  Upload,
  Settings,
  Menu,
  ArrowUpRight,
  RefreshCw,
  FolderOpen,
  File,
  ChevronLeft,
} from "lucide-react";

import UploadPanel from "./components/UploadPanel";
import MediaViewer, { getFileKind, fileUrl } from "./components/MediaViewer";
import "./App.css";

type Category = "media" | "documents" | "knowledge";
type Page = Category | "uploads";

interface NetworkEntry {
  interface: string;
  ip: string;
  url: string;
}

interface StorageInfo {
  total: number;
  free: number;
  used: number;
}

interface NetworkResponse {
  hotspot: NetworkEntry | null;
  wifi: NetworkEntry | null;
  other: NetworkEntry[];
}

interface ContentCategory {
  count: number;
  totalSize: number;
}

interface ContentSummary {
  media: ContentCategory;
  documents: ContentCategory;
  knowledge: ContentCategory;
}

interface LibraryFile {
  name: string;
  path: string;
  size: number;
  modifiedAt: string;
}

const categoryDetails = {
  media: {
    title: "Media",
    icon: Film,
    description: "Your movies and videos",
  },
  documents: {
    title: "Documents",
    icon: FileText,
    description: "Books, PDFs and files",
  },
  knowledge: {
    title: "Knowledge",
    icon: BookOpen,
    description: "Your offline knowledge library",
  },
};

function formatSize(bytes: number) {
  if (bytes === 0) return "0 Bytes";

  const units = ["Bytes", "KB", "MB", "GB", "TB"];
  const index = Math.floor(Math.log(bytes) / Math.log(1024));

  return `${(bytes / Math.pow(1024, index)).toFixed(2)} ${units[index]}`;
}

function App() {
  const [network, setNetwork] = useState<NetworkResponse | null>(null);
  const [serverOnline, setServerOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState<ContentSummary | null>(null);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<Page | null>(null);
  const [files, setFiles] = useState<LibraryFile[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [libraryError, setLibraryError] = useState("");
  const [deletingPath, setDeletingPath] = useState<string | null>(null);
  const [viewingFile, setViewingFile] = useState<LibraryFile | null>(null);
  const [storage, setStorage] = useState<StorageInfo | null>(null);


  async function fetchStatus() {
    try {
      const [health, networkResponse] = await Promise.all([
        fetch("/health"),
        fetch("/api/network"),
      ]);

      if (!health.ok || !networkResponse.ok) {
        throw new Error("Server unavailable");
      }

      const data = await networkResponse.json();

      setNetwork(data.network);
      setServerOnline(true);
      setLastChecked(new Date());
    } catch {
      setServerOnline(false);
      setNetwork(null);
    } finally {
      setLoading(false);
    }

  }



  async function fetchStorage() {
    try {
      const response = await fetch("/api/storage");
      const data = await response.json();

      if (data.success) {
        setStorage(data.storage);
      }
    } catch (error) {
      console.error("Storage error:", error);
    }
  }



  async function fetchContent() {
fetchStorage();
    try {
      const response = await fetch("/api/content/summary");

      if (!response.ok) {
        throw new Error("Unable to fetch content");
      }

      const data = await response.json();

      if (data.success) {
        setContent(data.content);
      }
    } catch (error) {
      console.error("Content summary error:", error);
    }
  }

  async function fetchLibrary(category: Category) {
    setFilesLoading(true);
    setLibraryError("");

    try {
      const response = await fetch(`/api/library/${category}`);

      if (!response.ok) {
        throw new Error("Unable to load files");
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || "Library error");
      }

      setFiles(data.files);
    } catch (error) {
      setFiles([]);
      setLibraryError(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setFilesLoading(false);
    }
  }


  async function deleteFile(file: LibraryFile) {
    if (!selectedCategory || selectedCategory === "uploads") return;

    const confirmed = window.confirm(
      `Delete "${file.name}"?\n\nThis permanently removes it from the tablet.`
    );

    if (!confirmed) return;

    setDeletingPath(file.path);

    try {
      const response = await fetch(
        `/api/library/${selectedCategory}?path=${encodeURIComponent(file.path)}`,
        { method: "DELETE" }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Unable to delete file");
      }

      // Remove it from the list straight away, then refresh counts.
      setFiles((current) => current.filter((item) => item.path !== file.path));
      window.dispatchEvent(new Event("mea-content-updated"));
    } catch (error) {
      alert(error instanceof Error ? error.message : "Unable to delete file");
    } finally {
      setDeletingPath(null);
    }
  }


  function openCategory(category: Category) {
    setSelectedCategory(category);
    fetchLibrary(category);
  }

  function openUploads() {
    setSelectedCategory("uploads");
  }

  function goHome() {
    setSelectedCategory(null);
  }

  useEffect(() => {
    fetchStatus();
    fetchContent();

    const interval = setInterval(() => {
      fetchStatus();
      fetchContent();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Refresh library information after a successful upload.
  useEffect(() => {
    function handleContentUpdate() {
      fetchContent();

      if (
        selectedCategory &&
        selectedCategory !== "uploads"
      ) {
        fetchLibrary(selectedCategory);
      }
    }

    window.addEventListener("mea-content-updated", handleContentUpdate);

    return () => {
      window.removeEventListener(
        "mea-content-updated",
        handleContentUpdate
      );
    };
  }, [selectedCategory]);


 //  const hotspotUrl = network?.hotspot?.url;
  const usedPercent =
    storage && storage.total > 0
      ? Math.round((storage.used / storage.total) * 100)
      : 0;
  // Prefer the hotspot address; fall back to Wi-Fi.
  const connectUrl = network?.hotspot?.url || network?.wifi?.url;
  const connectVia = network?.hotspot ? "hotspot" : "Wi-Fi network";

  const breadcrumb =
    selectedCategory === "uploads"
      ? "Uploads"
      : selectedCategory
        ? categoryDetails[selectedCategory].title
        : "Overview";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <RadioTower size={19} />
          </div>
          <span>mea</span>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav>
          <button
            className={`nav-item ${!selectedCategory ? "active" : ""}`}
            onClick={goHome}
          >
            <Activity size={17} />
            Overview
          </button>

          {(["media", "knowledge", "documents"] as Category[]).map(
            (category) => {
              const Icon = categoryDetails[category].icon;

              return (
                <button
                  key={category}
                  className={`nav-item ${
                    selectedCategory === category ? "active" : ""
                  }`}
                  onClick={() => openCategory(category)}
                >
                  <Icon size={17} />
                  {categoryDetails[category].title}
                </button>
              );
            }
          )}

          <button
            className={`nav-item ${
              selectedCategory === "uploads" ? "active" : ""
            }`}
            onClick={openUploads}
          >
            <Upload size={17} />
            Uploads
          </button>
        </nav>

        <div className="sidebar-bottom">
          <button
            className="nav-item"
            onClick={() => alert("Settings coming later")}
          >
            <Settings size={17} />
            Settings
          </button>

          <div className="version">mea v0.1.0</div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Menu">
            <Menu size={20} />
          </button>

          <span className="breadcrumb">
            Workspace / {breadcrumb}
          </span>

          <div className="topbar-right">
            <span className={`status-dot ${serverOnline ? "online" : ""}`} />
            <span>
              {loading
                ? "Checking..."
                : serverOnline
                  ? "System online"
                  : "Offline"}
            </span>
          </div>
        </header>

        <section className="content">
          {selectedCategory === "uploads" ? (
            <>
              <div className="page-heading">
                <div>
                  <button className="back-button" onClick={goHome}>
                    <ChevronLeft size={16} />
                    Back to overview
                  </button>

                  <div className="eyebrow">CONTENT MANAGEMENT</div>
                  <h1>Uploads</h1>
                  <p>Add files to your local mea library.</p>
                </div>
              </div>

              <UploadPanel />
            </>
          ) : selectedCategory ? (
            <>
              <div className="page-heading">
                <div>
                  <button className="back-button" onClick={goHome}>
                    <ChevronLeft size={16} />
                    Back to overview
                  </button>

                  <div className="eyebrow">YOUR LIBRARY</div>
                  <h1>{categoryDetails[selectedCategory].title}</h1>
                  <p>{categoryDetails[selectedCategory].description}</p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => fetchLibrary(selectedCategory)}
                  disabled={filesLoading}
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>

              <div className="section-heading">FILES</div>

              <div className="library-summary">
                <FolderOpen size={18} />
                <span>{files.length} files</span>
                <span className="summary-muted">
                  {formatSize(
                    files.reduce((total, file) => total + file.size, 0)
                  )}
                </span>
              </div>

              {filesLoading ? (
                <div className="empty-state">Loading files...</div>
              ) : libraryError ? (
                <div className="empty-state">{libraryError}</div>
              ) : files.length === 0 ? (
                <div className="empty-state">
                  <FolderOpen size={32} />
                  <h3>This folder is empty</h3>
                  <p>Add files to data/{selectedCategory} on your tablet.</p>
                </div>
              ) : (
                <div className="file-list">
                  {files.map((file) => (
                                        <div
                      className={`file-row ${
                        deletingPath === file.path ? "deleting" : ""
                      }`}
                      key={file.path}
                      onClick={() => setViewingFile(file)}
                    >
                      <div className="file-icon">
                        {getFileKind(file.name) === "image" ? (
                          <img
                            className="file-thumb"
                            src={fileUrl(selectedCategory, file.path)}
                            alt=""
                            loading="lazy"
                          />
                        ) : getFileKind(file.name) === "video" ? (
                          <Film size={19} />
                        ) : (
                          <File size={19} />
                        )}
                      </div>

                      <div className="file-info">
                        <div className="file-name">{file.name}</div>
                        <div className="file-path">{file.path}</div>
                      </div>

                      <div className="file-meta">
                        <span>{formatSize(file.size)}</span>
                        <span>
                                                         {new Date(file.modifiedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="file-delete"
                        onClick={(event) => {
                          event.stopPropagation();
                          deleteFile(file);
                        }}
                        disabled={deletingPath !== null}
                        aria-label={`Delete ${file.name}`}
                        title="Delete file"
                      >
                        <Trash2 size={16} />
                      </button>

                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="page-heading">
                <div>
                  <div className="eyebrow">YOUR PERSONAL NETWORK</div>
                  <h1>Overview</h1>
                  <p>Your content. Your devices. Your space.</p>
                </div>

                <button
                  className="refresh-button"
                  onClick={() => {
                    fetchStatus();
                    fetchContent();
                  }}
                >
                  <RefreshCw size={15} />
                  Refresh
                </button>
              </div>

              <div className="section-heading">SYSTEM STATUS</div>

              <div className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Server status</span>
                    <Activity size={18} />
                  </div>
                  <div className="stat-value">
                    {loading
                      ? "Checking"
                      : serverOnline
                        ? "Online"
                        : "Offline"}
                  </div>
                  <div className="stat-description">
                    {serverOnline
                      ? "API responding normally"
                      : "Cannot reach backend"}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Hotspot</span>
                    <Wifi size={18} />
                  </div>
                  <div className="stat-value">
                    {network?.hotspot ? "Available" : "Unavailable"}
                  </div>
                  <div className="stat-description">
                    {network?.hotspot?.ip || "No hotspot address detected"}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Wi-Fi</span>
                    <RadioTower size={18} />
                  </div>
                  <div className="stat-value">
                    {network?.wifi ? "Connected" : "Disconnected"}
                  </div>
                  <div className="stat-description">
                    {network?.wifi?.ip || "No Wi-Fi address detected"}
                  </div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Storage</span>
                    <HardDrive size={18} />
                  </div>
                                    <div className="stat-value">
                    {storage ? `${formatSize(storage.free)} free` : "Checking"}
                  </div>
                  <div className="stat-description">
                    {storage
                      ? `of ${formatSize(storage.total)} · ${usedPercent}% used`
                      : "Reading tablet storage"}
                  </div>

                  {storage && (
                    <div className="storage-bar">
                      <div
                        className={`storage-bar-fill ${
                          usedPercent >= 90 ? "critical" : ""
                        }`}
                        style={{ width: `${usedPercent}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="section-heading">YOUR LIBRARY</div>

              <div className="library-grid">
                {(["media", "knowledge", "documents"] as Category[]).map(
                  (category) => {
                    const Icon = categoryDetails[category].icon;
                    const stats = content?.[category];

                    return (
                      <button
                        className="library-card"
                        key={category}
                        onClick={() => openCategory(category)}
                      >
                        <div className="library-icon">
                          <Icon size={21} />
                        </div>

                        <div>
                          <h3>{categoryDetails[category].title}</h3>
                          <p>{stats?.count ?? 0} files</p>
                          <p>{formatSize(stats?.totalSize ?? 0)}</p>
                        </div>

                        <ArrowUpRight size={17} className="card-arrow" />
                      </button>
                    );
                  }
                )}
              </div>

              <div className="section-heading">CONNECTION</div>

 {/*  <div className="connection-card">
                <div>
                  <div className="connection-title">
                    <Wifi size={18} />
                    Hotspot connection
                  </div>

                  <p>Connect another device to your tablet's hotspot.</p>

                  <div className="connection-address">
                    {hotspotUrl || "Hotspot unavailable"}
                  </div>
                </div>

                <div className="connection-status">
                  <span className={`status-dot ${hotspotUrl ? "online" : ""}`} />
                  {hotspotUrl ? "Ready" : "Unavailable"}
                </div>
              </div>
*/}

              <div className="connection-card">
                <div className="connection-details">
                  <div className="connection-title">
                    <Wifi size={18} />
                    Connect a device
                  </div>

                  <p>
                    Join this tablet's {connectVia}, then scan the code with
                    your phone camera to open mea.
                  </p>

                  <div className="connection-address">
                    {connectUrl || "No network address detected"}
                  </div>

                  <div className="connection-status">
                    <span className={`status-dot ${connectUrl ? "online" : ""}`} />
                    {connectUrl ? "Ready" : "Unavailable"}
                  </div>
                </div>

                {connectUrl && (
                  <div className="qr-box">
                    <QRCodeSVG
                      value={connectUrl}
                      size={148}
                      level="M"
                      marginSize={2}
                      bgColor="#ffffff"
                      fgColor="#09090b"
                    />
                  </div>
                )}
              </div>
              <footer>
                <span>mea · Your personal offline space</span>
                <span>
                  Last checked:{" "}
                  {lastChecked
                    ? lastChecked.toLocaleTimeString()
                    : "--"}
                </span>
              </footer>
            </>
          )}
        </section>
      </main>
      {viewingFile && selectedCategory && selectedCategory !== "uploads" && (
        <MediaViewer
          file={viewingFile}
          category={selectedCategory}
          onClose={() => setViewingFile(null)}
        />
      )}
    </div>
  );
}

export default App;
