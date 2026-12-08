
const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");

const CATEGORIES = ["media", "documents", "knowledge"];

const storage = multer.diskStorage({
  destination: (req, file, callback) => {
    const category = req.params.category;

    if (!CATEGORIES.includes(category)) {
      return callback(new Error("Invalid upload category"));
    }

    const destination = path.join(DATA_DIR, category);

    fs.mkdir(destination, { recursive: true }, (error) => {
      callback(error, destination);
    });
  },

  filename: (req, file, callback) => {
    const originalName = path.basename(
      file.originalname.replace(/\\/g, "/")
    );

    const safeName = originalName
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 150);

    const uniqueId = crypto.randomBytes(4).toString("hex");

    callback(
      null,
      `${Date.now()}-${uniqueId}-${safeName || "upload"}`
    );
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 1024 * 1024 * 1024, // 1 GB
    files: 1
  }
});

router.post("/:category", (req, res, next) => {
  if (!CATEGORIES.includes(req.params.category)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category"
    });
  }

  upload.single("file")(req, res, (error) => {
    if (error) {
      if (error instanceof multer.MulterError) {
        return res.status(400).json({
          success: false,
          message:
            error.code === "LIMIT_FILE_SIZE"
              ? "File exceeds the 1 GB upload limit"
              : error.message
        });
      }

      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file was uploaded"
      });
    }

    res.status(201).json({
      success: true,
      message: "File uploaded successfully",
      file: {
        name: req.file.originalname,
        filename: req.file.filename,
        category: req.params.category,
        size: req.file.size
      }
    });
  });
});

module.exports = router;
