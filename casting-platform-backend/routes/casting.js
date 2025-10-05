import express from 'express';
import { body } from 'express-validator';
import {
  getAllCastingCalls,
  getCastingCall,
  createCastingCall,
  updateCastingCall,
  deleteCastingCall,
  getMyCastingCalls,
  getCastingCallApplications
} from '../controllers/castingController.js';
import { authMiddleware, authorize } from '../middleware/auth.js';

const router = express.Router();

// Validation rules for casting call creation
const castingCallValidation = [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage('Description must be between 20 and 2000 characters'),
  body('company')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Company name must be between 2 and 100 characters'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Location must be between 2 and 100 characters'),
  body('applicationDeadline')
    .isISO8601()
    .toDate()
    .custom((value) => {
      if (value <= new Date()) {
        throw new Error('Application deadline must be in the future');
      }
      return true;
    }),
  body('auditionDate')
    .isISO8601()
    .toDate(),
  body('requirements.ageRange')
    .isIn(['Any', '15-25', '25-35', '35-45', '45+', '15-35', '25-45'])
    .withMessage('Invalid age range'),
  body('requirements.gender')
    .isIn(['Any', 'Male', 'Female', 'Other'])
    .withMessage('Invalid gender requirement'),
  body('questions')
    .optional()
    .isArray()
    .withMessage('Questions must be an array')
];

// Public routes
router.get('/calls', getAllCastingCalls);
router.get('/calls/:id', getCastingCall);

// Private routes for casting directors
router.post('/calls', 
  authMiddleware, 
  authorize('casting_director'), 
  castingCallValidation, 
  createCastingCall
);

router.put('/calls/:id', 
  authMiddleware, 
  authorize('casting_director'), 
  castingCallValidation, 
  updateCastingCall
);

router.delete('/calls/:id', 
  authMiddleware, 
  authorize('casting_director'), 
  deleteCastingCall
);

router.get('/my-calls', 
  authMiddleware, 
  authorize('casting_director'), 
  getMyCastingCalls
);

router.get('/calls/:castingCallId/applications', 
  authMiddleware, 
  authorize('casting_director'), 
  getCastingCallApplications
);

export default router;
