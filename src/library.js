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

// ---------- Shared helpers ----------

function libraryError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function isInside(parent, child) {
  const relative = path.relative(parent, child);
  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(".." + path.sep) &&
    !path.isAbsolute(relative)
  );
}

// Checks a requested file is safely inside its library folder
// and returns its full path. Used by both "open" and "delete".
async function resolveLibraryFile(category, relativePath) {
  if (!CATEGORIES.includes(category)) {
    throw libraryError(400, "Invalid library category");
  }

  if (typeof relativePath !== "string" || relativePath.trim() === "") {
    throw libraryError(400, "File path is required");
  }

  const categoryDir = path.join(DATA_DIR, category);
  const fullPath = path.resolve(categoryDir, relativePath);

  // 1. Block "../" tricks and absolute paths.
  if (!isInside(categoryDir, fullPath)) {
    throw libraryError(400, "Invalid file path");
  }

  // 2. Block symlinked folders that point outside data/.
  let realCategoryDir;
  let realParentDir;

  try {
    realCategoryDir = await fs.realpath(categoryDir);
    realParentDir = await fs.realpath(path.dirname(fullPath));
  } catch (error) {
    if (error.code === "ENOENT") throw libraryError(404, "File not found");
    throw error;
  }

  if (
    realParentDir !== realCategoryDir &&
    !isInside(realCategoryDir, realParentDir)
  ) {
    throw libraryError(400, "Invalid file path");
  }

  // 3. Only allow regular files (never folders or symlinks).
  let stats;

  try {
    stats = await fs.lstat(fullPath);
  } catch (error) {
    if (error.code === "ENOENT") throw libraryError(404, "File not found");
    throw error;
  }

  if (!stats.isFile()) {
    throw libraryError(400, "Not a file");
  }

  return { fullPath, categoryDir, stats };
}

// ---------- File deletion ----------

async function deleteLibraryFile(category, relativePath) {
  const { fullPath, categoryDir, stats } = await resolveLibraryFile(
    category,
    relativePath
  );

  await fs.unlink(fullPath);

  // Tidy up sub-folders left empty (never the category folder itself).
  let directory = path.dirname(fullPath);

  while (isInside(categoryDir, directory)) {
    try {
      await fs.rmdir(directory); // fails if the folder isn't empty
    } catch {
      break;
    }
    directory = path.dirname(directory);
  }

  return {
    path: path.relative(categoryDir, fullPath).split(path.sep).join("/"),
    size: stats.size
  };
}

module.exports = { getLibraryFiles, resolveLibraryFile, deleteLibraryFile };
