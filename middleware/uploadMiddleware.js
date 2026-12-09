import multer from 'multer';
import cloudinary from '../config/cloudinary.js';
import fs from 'fs';
import path from 'path';
import os from 'os';

const uploadDir = process.env.VERCEL ? path.join(os.tmpdir(), 'uploads') : './uploads';
try {
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
} catch (e) {
  console.warn('Upload directory initialization skipped in serverless environment:', e.message);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
    } catch (e) {}
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${cleanName}`);
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image and video files are permitted'), false);
    }
  }
});

export const uploadToCloudinary = async (req, res, next) => {
  if (!req.file) {
    return next();
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const isMock = !cloudName || cloudName.includes('mock');

  try {
    if (isMock) {
      // In mock mode, keep the file path or return base64/placeholder
      req.fileUrl = `/uploads/${req.file.filename}`;
      return next();
    }

    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: 'appsica',
      use_filename: true,
      unique_filename: true
    });

    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    req.fileUrl = result.secure_url;
    next();
  } catch (error) {
    console.error('Upload to Cloudinary error:', error);
    if (fs.existsSync(req.file.path)) {
      req.fileUrl = `/uploads/${req.file.filename}`;
      return next();
    }
    return res.status(500).json({ message: 'File upload failed', error: error.message });
  }
};

export const uploadMultipleToCloudinary = async (req, res, next) => {
  if (!req.files || Object.keys(req.files).length === 0) {
    return next();
  }

  req.fileUrls = {};
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const isMock = !cloudName || cloudName.includes('mock');

  try {
    for (const fieldname of Object.keys(req.files)) {
      const files = req.files[fieldname];
      req.fileUrls[fieldname] = [];

      for (const file of files) {
        if (isMock) {
          req.fileUrls[fieldname].push(`/uploads/${file.filename}`);
          continue;
        }

        const isVideo = file.mimetype.startsWith('video/');
        const result = await cloudinary.uploader.upload(file.path, {
          folder: 'appsica_kyc',
          resource_type: isVideo ? 'video' : 'image',
          use_filename: true,
          unique_filename: true
        });

        req.fileUrls[fieldname].push(result.secure_url);
        if (fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      }
    }
    next();
  } catch (error) {
    console.error('Multiple upload error:', error);
    // Return mock paths as fallback so KYC doesn't fail
    for (const fieldname of Object.keys(req.files)) {
      req.fileUrls[fieldname] = req.files[fieldname].map(f => `/uploads/${f.filename}`);
    }
    next();
  }
};

export default upload;
