import express from 'express';
import { uploadConfigs, handleMulterError } from '../middleware/upload.js';
import { authMiddleware } from '../middleware/auth.js';
import Application from '../models/Application.js';
import User from '../models/User.js';
import CastingCall from '../models/CastingCall.js';

const router = express.Router();

// Upload application media (photos and videos)
router.post('/application/:applicationId', 
  authMiddleware,
  uploadConfigs.applicationMedia,
  handleMulterError,
  async (req, res) => {
    try {
      const { applicationId } = req.params;
      
      // Check if application exists and belongs to user
      const application = await Application.findOne({
        _id: applicationId,
        artist: req.user._id
      });

      if (!application) {
        return res.status(404).json({
          success: false,
          message: 'Application not found or access denied'
        });
      }

      const mediaFiles = {
        photos: [],
        videos: []
      };

      // Process uploaded photos
      if (req.files.photos) {
        req.files.photos.forEach(file => {
          mediaFiles.photos.push({
            filename: file.filename,
            originalName: file.originalname,
            url: `/uploads/images/${file.filename}`,
            uploadDate: new Date()
          });
        });
      }

      // Process uploaded videos
      if (req.files.videos) {
        req.files.videos.forEach(file => {
          mediaFiles.videos.push({
            filename: file.filename,
            originalName: file.originalname,
            url: `/uploads/videos/${file.filename}`,
            uploadDate: new Date()
          });
        });
      }

      // Update application with media files
      application.media.photos = [...application.media.photos, ...mediaFiles.photos];
      application.media.videos = [...application.media.videos, ...mediaFiles.videos];
      
      await application.save();

      res.json({
        success: true,
        message: 'Media files uploaded successfully',
        data: {
          uploadedFiles: mediaFiles,
          totalPhotos: application.media.photos.length,
          totalVideos: application.media.videos.length
        }
      });
    } catch (error) {
      console.error('Upload application media error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error uploading media files'
      });
    }
  }
);

// Upload profile image
router.post('/profile-image', 
  authMiddleware,
  uploadConfigs.profileImage,
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No image file provided'
        });
      }

      const user = await User.findById(req.user._id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Update user profile image
      if (user.role === 'artist') {
        user.profile.profileImage = `/uploads/images/${req.file.filename}`;
      } else {
        // For casting directors, we can add a profileImage field if needed
        user.profileImage = `/uploads/images/${req.file.filename}`;
      }

      await user.save();

      res.json({
        success: true,
        message: 'Profile image uploaded successfully',
        data: {
          imageUrl: `/uploads/images/${req.file.filename}`
        }
      });
    } catch (error) {
      console.error('Upload profile image error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error uploading profile image'
      });
    }
  }
);

// Upload casting call poster
router.post('/poster/:castingCallId', 
  authMiddleware,
  uploadConfigs.poster,
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No poster image provided'
        });
      }

      const { castingCallId } = req.params;
      
      // Import CastingCall model dynamically
      const castingCall = await CastingCall.findOne({
        _id: castingCallId,
        castingDirector: req.user._id
      });

      if (!castingCall) {
        return res.status(404).json({
          success: false,
          message: 'Casting call not found or access denied'
        });
      }

      // Update casting call poster
      castingCall.poster = `/uploads/images/${req.file.filename}`;
      await castingCall.save();

      res.json({
        success: true,
        message: 'Poster uploaded successfully',
        data: {
          posterUrl: `/uploads/images/${req.file.filename}`
        }
      });
    } catch (error) {
      console.error('Upload poster error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error uploading poster'
      });
    }
  }
);

// Upload showreel videos
router.post('/showreel', 
  authMiddleware,
  uploadConfigs.showreel,
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'No video files provided'
        });
      }

      const user = await User.findById(req.user._id);
      
      if (!user || user.role !== 'artist') {
        return res.status(404).json({
          success: false,
          message: 'User not found or not an artist'
        });
      }

      const videoUrls = req.files.map(file => `/uploads/videos/${file.filename}`);
      
      // Add to user's showreel
      if (!user.profile.showreel) {
        user.profile.showreel = [];
      }
      user.profile.showreel = [...user.profile.showreel, ...videoUrls];

      await user.save();

      res.json({
        success: true,
        message: 'Showreel videos uploaded successfully',
        data: {
          uploadedVideos: videoUrls,
          totalVideos: user.profile.showreel.length
        }
      });
    } catch (error) {
      console.error('Upload showreel error:', error);
      res.status(500).json({
        success: false,
        message: 'Server error uploading showreel videos'
      });
    }
  }
);

export default router;