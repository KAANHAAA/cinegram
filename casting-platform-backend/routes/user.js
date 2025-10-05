import express from 'express';
import { body } from 'express-validator';
import User from '../models/User.js';
import Application from '../models/Application.js';
import CastingCall from '../models/CastingCall.js';
import { authMiddleware } from '../middleware/auth.js';
import { validationResult } from 'express-validator';

const router = express.Router();

// Update user profile
const updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update fields based on user role
    if (user.role === 'artist') {
      const { profile } = req.body;
      if (profile) {
        user.profile = { ...user.profile, ...profile };
      }
    } else if (user.role === 'casting_director') {
      const { companyProfile } = req.body;
      if (companyProfile) {
        user.companyProfile = { ...user.companyProfile, ...companyProfile };
      }
    }

    // Update basic fields
    const { fullName } = req.body;
    if (fullName) {
      user.fullName = fullName;
    }

    await user.save();

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating profile'
    });
  }
};

// Get user applications (for artists)
const getMyApplications = async (req, res) => {
  try {
    if (req.user.role !== 'artist') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This endpoint is for artists only.'
      });
    }

    const { page = 1, limit = 10, status } = req.query;
    
    const query = { artist: req.user._id };
    if (status) {
      query.status = status;
    }

    const applications = await Application.find(query)
      .populate('castingCall', 'title company location applicationDeadline auditionDate status')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await Application.countDocuments(query);

    res.json({
      success: true,
      data: {
        applications,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting applications'
    });
  }
};

// Submit application (for artists)
const submitApplication = async (req, res) => {
  try {
    if (req.user.role !== 'artist') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. This endpoint is for artists only.'
      });
    }

    const { castingCallId, responses } = req.body;

    // Check if casting call exists and is active
    const castingCall = await CastingCall.findById(castingCallId);
    
    if (!castingCall || !castingCall.isActive || castingCall.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'Casting call not found or no longer accepting applications'
      });
    }

    // Check if application deadline has passed
    if (new Date() > castingCall.applicationDeadline) {
      return res.status(400).json({
        success: false,
        message: 'Application deadline has passed'
      });
    }

    // Check if user has already applied
    const existingApplication = await Application.findOne({
      castingCall: castingCallId,
      artist: req.user._id
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: 'You have already applied for this casting call'
      });
    }

    // Create new application
    const application = new Application({
      castingCall: castingCallId,
      artist: req.user._id,
      responses,
      status: 'submitted',
      submittedAt: new Date()
    });

    await application.save();

    // Add application to casting call
    castingCall.applications.push(application._id);
    await castingCall.save();

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      data: { application }
    });
  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error submitting application'
    });
  }
};

// Get single application details
const getApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    
    let query = { _id: applicationId };
    
    // If artist, only show their own applications
    if (req.user.role === 'artist') {
      query.artist = req.user._id;
    } else if (req.user.role === 'casting_director') {
      // If casting director, only show applications for their casting calls
      const application = await Application.findById(applicationId).populate('castingCall');
      if (!application || application.castingCall.castingDirector.toString() !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }
    }

    const application = await Application.findOne(query)
      .populate('castingCall', 'title company location')
      .populate('artist', 'fullName email profile');

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found'
      });
    }

    res.json({
      success: true,
      data: { application }
    });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting application'
    });
  }
};

// Profile validation rules
const profileValidation = [
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Full name must be between 2 and 100 characters'),
  body('profile.phone')
    .optional()
    .isLength({ max: 15 })
    .withMessage('Phone number cannot exceed 15 characters'),
  body('profile.height')
    .optional()
    .isLength({ max: 20 })
    .withMessage('Height cannot exceed 20 characters'),
  body('profile.weight')
    .optional()
    .isLength({ max: 20 })
    .withMessage('Weight cannot exceed 20 characters'),
  body('companyProfile.productionHouseName')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Production house name cannot exceed 100 characters')
];

// Application validation
const applicationValidation = [
  body('castingCallId')
    .notEmpty()
    .isMongoId()
    .withMessage('Valid casting call ID is required'),
  body('responses')
    .isArray({ min: 1 })
    .withMessage('At least one response is required'),
  body('responses.*.question')
    .notEmpty()
    .withMessage('Question is required for each response'),
  body('responses.*.answer')
    .notEmpty()
    .isLength({ max: 1000 })
    .withMessage('Answer is required and cannot exceed 1000 characters')
];

// Routes
router.put('/profile', authMiddleware, profileValidation, updateProfile);
router.get('/applications', authMiddleware, getMyApplications);
router.post('/applications', authMiddleware, applicationValidation, submitApplication);
router.get('/applications/:applicationId', authMiddleware, getApplication);

export default router;
