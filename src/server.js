const express = require("express");
const fsPromises = require("fs/promises");
const path = require("path");
const qrcode = require("qrcode-terminal");
const uploadRouter = require("./uploads");
const { getNetworkInfo } = require("./network");
const { getContentSummary } = require("./content");
const {
  getLibraryFiles,
  resolveLibraryFile,
  deleteLibraryFile
} = require("./library");
const app = express();
const PORT = 3000;

app.use(express.json());


// API info endpoint
app.get("/api", (req, res) => {
  res.json({
    name: "mea",
    version: "0.1.0",
    message: "Your offline content server is running!",
    status: "online"
  });
});


// Health check
app.get("/health", (req, res) => {
  res.json({
    name: "mea",
    status: "healthy",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Free and total space on the disk that holds mea's files
app.get("/api/storage", async (req, res) => {
  try {
    const stats = await fsPromises.statfs(path.join(__dirname, ".."));

    const total = stats.blocks * stats.bsize;
    const free = stats.bavail * stats.bsize;

    res.json({
      success: true,
      storage: { total, free, used: total - free }
    });
  } catch (error) {
    console.error("Storage error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to read storage"
    });
  }
});

// Network information
app.get("/api/network", (req, res) => {
  res.json({
    name: "mea",
    port: PORT,
    network: getNetworkInfo()
  });
});

// Content summary (file counts and sizes)
app.get("/api/content/summary", async (req, res) => {
  try {
    const summary = await getContentSummary();

    res.json({
      success: true,
      content: summary
    });
  } catch (error) {
    console.error("Content scan failed:", error);

    res.status(500).json({
      success: false,
      message: "Unable to scan content"
    });
  }
});

// List files in a library folder
app.get("/api/library/:category", async (req, res) => {
  try {
    const files = await getLibraryFiles(req.params.category);

    res.json({
      success: true,
      category: req.params.category,
      count: files.length,
      files
    });
  } catch (error) {
    if (error.message === "Invalid library category") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Library error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to read library"
    });
  }
});


// Open / stream a file from a library folder
// Example: GET /api/files/media?path=movie.mp4
app.get("/api/files/:category", async (req, res) => {
  try {
    const file = await resolveLibraryFile(
      req.params.category,
      req.query.path
    );

    // sendFile sets the right Content-Type and supports
    // Range requests, so videos can seek without downloading everything.
    res.sendFile(file.fullPath, { dotfiles: "allow" }, (error) => {
      if (error && !res.headersSent) {
        res.status(error.status || 500).json({
          success: false,
          message: "Unable to send file"
        });
      }
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    console.error("File open error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to open file"
    });
  }
});

// Delete a file from a library folder
// Example: DELETE /api/library/media?path=holiday.jpg
app.delete("/api/library/:category", async (req, res) => {
  try {
    const deleted = await deleteLibraryFile(
      req.params.category,
      req.query.path
    );

    console.log(`[DELETE] ${req.params.category}/${deleted.path}`);

    res.json({
      success: true,
      message: "File deleted",
      category: req.params.category,
      file: deleted
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }

    console.error("Delete error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete file"
    });
  }
});

// File uploads
app.use("/api/upload", uploadRouter);

// ---------- Frontend (built React app) ----------
const FRONTEND_DIR = path.join(__dirname, "..", "frontend", "dist");

// Serve the built files (index.html, JS, CSS, icons).
app.use(express.static(FRONTEND_DIR));

// Any other page address loads the React app.
// API routes are skipped so a wrong API URL still returns an error.
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) {
    return next();
  }

  res.sendFile(path.join(FRONTEND_DIR, "index.html"), (error) => {
    if (error) next();
  });
});


// previousNetworkState stores the last detected network configuration.
// getNetworkInfo() retrieves the current interfaces and IP addresses.
// JSON.stringify() converts the network information into a comparable string.
// We compare the current state with the previous state.
// If something changes, mea logs the new network information.
// setInterval() repeats this check every five seconds.

let previousNetworkState = "";

function checkNetworkChanges() {
  const network = getNetworkInfo();

  const currentState = JSON.stringify(network);

  if (currentState !== previousNetworkState) {
    console.log("\n[NETWORK CHANGE DETECTED]");

    console.log(
      "Hotspot:",
      network.hotspot?.url || "Unavailable"
    );

    console.log(
      "Wi-Fi:",
      network.wifi?.url || "Unavailable"
    );
    // Show a QR code for the address phones should open.
    const connectUrl = network.hotspot?.url || network.wifi?.url;

    if (connectUrl) {
      console.log(`\nScan to open mea: ${connectUrl}\n`);
      qrcode.generate(connectUrl, { small: true });
    }
    previousNetworkState = currentState;
  }
}

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log("==============================");
  console.log("          mea SERVER");
  console.log("==============================");
  console.log(`Server running on port ${PORT}`);

  checkNetworkChanges();

  // Check network interfaces every 5 seconds
  setInterval(checkNetworkChanges, 5000);
});
