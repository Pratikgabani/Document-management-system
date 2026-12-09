const crypto = require('crypto');
const os = require('os');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { MAX_FILE_SIZE_BYTES, validateFileType } = require('../utils/fileValidation');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, os.tmpdir());
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    // Never use user-provided filename in storage path to prevent path traversal
    cb(null, `dms-upload-${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const validation = validateFileType(file.originalname, file.mimetype);
  if (!validation.valid) {
    return cb(new ApiError(400, validation.reason));
  }
  req.fileValidation = validation;
  return cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter,
});

module.exports = upload;
