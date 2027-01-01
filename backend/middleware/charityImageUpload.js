import multer from "multer";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

class UnsupportedImageError extends Error {}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 6,
    fieldSize: 20 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    if (!allowedTypes.has(file.mimetype)) {
      callback(
        new UnsupportedImageError("Only JPG, PNG, and WEBP images are allowed."),
      );
      return;
    }

    callback(null, true);
  },
});

const uploadCharityImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (!error) {
      if (req.file && req.file.size === 0) {
        return res.status(400).json({
          success: false,
          message: "Choose a non-empty image file.",
        });
      }
      next();
      return;
    }

    if (
      !(error instanceof multer.MulterError) &&
      !(error instanceof UnsupportedImageError)
    ) {
      next(error);
      return;
    }

    const isFileTooLarge =
      error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    const message = isFileTooLarge
      ? "Charity images must be 5 MB or smaller."
      : error.message;
    const status = isFileTooLarge ? 413 : 400;

    return res.status(status).json({ success: false, message });
  });
};

export default uploadCharityImage;
