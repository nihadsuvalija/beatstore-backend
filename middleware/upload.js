const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directories if they don't exist
const uploadDirs = ['uploads/audio', 'uploads/images'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Local disk storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'audio') {
      cb(null, 'uploads/audio');
    } else {
      cb(null, 'uploads/images');
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'audio') {
    const audioTypes = /mp3|wav|flac|aac|ogg/;
    const mimetype = /audio/.test(file.mimetype);
    const extname = audioTypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) return cb(null, true);
    cb(new Error('Only audio files (MP3, WAV, FLAC, AAC, OGG) are allowed'));
  } else if (file.fieldname === 'image') {
    const imageTypes = /jpeg|jpg|png|gif|webp/;
    const mimetype = /image/.test(file.mimetype);
    const extname = imageTypes.test(path.extname(file.originalname).toLowerCase());
    if (mimetype && extname) return cb(null, true);
    cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'));
  } else {
    cb(new Error('Unexpected field'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 100 * 1024 * 1024 // 100MB max
  }
});

module.exports = upload;
