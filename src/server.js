


const express = require("express");
const uploadRouter = require("./uploads");
const {getNetworkInfo} = require("./network");
const { getContentSummary } = require("./content");
const app = express();
const PORT = 3000;
const { getLibraryFiles } = require("./library");
app.use(express.json());

// Main endpoint
app.get("/", (req, res) => {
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

// Network information
app.get("/api/network", (req, res) => {
  res.json({
    name: "mea",
    port: PORT,
    network: getNetworkInfo()
  });
});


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

app.use("/api/upload", uploadRouter);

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

