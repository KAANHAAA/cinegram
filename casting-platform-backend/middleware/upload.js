import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Multer configuration for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let uploadPath;
    
    if (file.fieldname === 'photos' || file.fieldname === 'profileImage' || file.fieldname === 'poster') {
      uploadPath = path.join(__dirname, '../uploads/images');
    } else if (file.fieldname === 'videos' || file.fieldname === 'showreel') {
      uploadPath = path.join(__dirname, '../uploads/videos');
    } else {
      uploadPath = path.join(__dirname, '../uploads');
    }
    
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    // Create unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const baseName = file.fieldname + '-' + uniqueSuffix + extension;
    cb(null, baseName);
  }
});

// File filter function
const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'photos' || file.fieldname === 'profileImage' || file.fieldname === 'poster') {
    // Image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for photos'), false);
    }
  } else if (file.fieldname === 'videos' || file.fieldname === 'showreel') {
    // Video files
    if (file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only video files are allowed for videos'), false);
    }
  } else {
    cb(new Error('Unknown field'), false);
  }
};

// Multer instance
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
    files: 10 // Maximum 10 files
  },
  fileFilter: fileFilter
});

// Upload configurations
const uploadConfigs = {
  // For application media (photos + videos)
  applicationMedia: upload.fields([
    { name: 'photos', maxCount: 5 },
    { name: 'videos', maxCount: 3 }
  ]),
  
  // For profile images
  profileImage: upload.single('profileImage'),
  
  // For casting call posters
  poster: upload.single('poster'),
  
  // For showreel videos
  showreel: upload.array('showreel', 5)
};

// Error handling middleware for multer
const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size is 100MB per file.'
      });
    } else if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Maximum allowed files exceeded.'
      });
    } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field in file upload.'
      });
    }
    
    return res.status(400).json({
      success: false,
      message: 'File upload error: ' + error.message
    });
  } else if (error) {
    return res.status(400).json({
      success: false,
      message: error.message
    });
  }
  
  next();
};

export { uploadConfigs, handleMulterError };