
const fs = require("fs/promises");
const path = require("path");
const DATA_DIR = path.join(__dirname, "..", "data");

const CATEGORIES = ["media", "documents", "knowledge"];

async function scanDirectory(directory) {
  let count = 0;
  let totalSize = 0;

  let entries;

  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      return { count, totalSize };
    }
    throw error;
  }

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    // Ignore symbolic links for safety.
    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      const nested = await scanDirectory(fullPath);
      count += nested.count;
      totalSize += nested.totalSize;
    } else if (entry.isFile()) {
      const stats = await fs.stat(fullPath);
      count++;
      totalSize += stats.size;
    }
  }

  return { count, totalSize };
}

async function getContentSummary() {
  const summary = {};

  for (const category of CATEGORIES) {
    const directory = path.join(DATA_DIR, category);
    summary[category] = await scanDirectory(directory);
  }

  return summary;
}

module.exports = { getContentSummary };
