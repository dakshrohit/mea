
const fs = require("fs/promises");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");

const CATEGORIES = ["media", "documents", "knowledge"];

async function scanFiles(directory, baseDirectory = directory) {
  let results = [];

  let entries;

  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    // Ignore symbolic links.
    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      const nestedFiles = await scanFiles(fullPath, baseDirectory);
      results.push(...nestedFiles);
    } else if (entry.isFile()) {
      const stats = await fs.stat(fullPath);

      results.push({
        name: entry.name,
        path: path.relative(baseDirectory, fullPath).split(path.sep).join("/"),
        size: stats.size,
        modifiedAt: stats.mtime
      });
    }
  }

  return results;
}

async function getLibraryFiles(category) {
  if (!CATEGORIES.includes(category)) {
    throw new Error("Invalid library category");
  }

  const directory = path.join(DATA_DIR, category);
  const files = await scanFiles(directory);

  return files.sort((a, b) => a.name.localeCompare(b.name));
}

module.exports = { getLibraryFiles };
