import { validationResult } from 'express-validator';
import CastingCall from '../models/CastingCall.js';
import Application from '../models/Application.js';

// Get all casting calls with advanced filtering
const getAllCastingCalls = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      location,
      ageRange,
      gender,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { status: 'active', isActive: true };

    // Search filter
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    // Location filter
    if (location && location !== 'Any Location') {
      query.location = new RegExp(location, 'i');
    }

    // Age range filter
    if (ageRange && ageRange !== 'Any') {
      query['requirements.ageRange'] = ageRange;
    }

    // Gender filter
    if (gender && gender !== 'Any') {
      query['requirements.gender'] = gender;
    }

    // Only show casting calls with future deadlines
    query.applicationDeadline = { $gte: new Date() };

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const castingCalls = await CastingCall.find(query)
      .populate('castingDirector', 'fullName companyProfile.productionHouseName')
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    // Get total count for pagination
    const total = await CastingCall.countDocuments(query);

    res.json({
      success: true,
      data: {
        castingCalls,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get casting calls error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting casting calls'
    });
  }
};

// Get single casting call
const getCastingCall = async (req, res) => {
  try {
    const castingCall = await CastingCall.findById(req.params.id)
      .populate('castingDirector', 'fullName companyProfile.productionHouseName companyProfile.about');

    if (!castingCall) {
      return res.status(404).json({
        success: false,
        message: 'Casting call not found'
      });
    }

    if (!castingCall.isActive || castingCall.status !== 'active') {
      return res.status(404).json({
        success: false,
        message: 'This casting call is no longer available'
      });
    }

    res.json({
      success: true,
      data: {
        castingCall
      }
    });
  } catch (error) {
    console.error('Get casting call error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting casting call'
    });
  }
};

// Create casting call (Casting Directors only)
const createCastingCall = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const {
      title,
      description,
      company,
      location,
      applicationDeadline,
      auditionDate,
      requirements,
      slotsAvailable,
      questions
    } = req.body;

    const castingCall = new CastingCall({
      title,
      description,
      company,
      location,
      applicationDeadline,
      auditionDate,
      requirements,
      slotsAvailable,
      questions,
      castingDirector: req.user._id
    });

    await castingCall.save();

    // Populate the casting director info
    await castingCall.populate('castingDirector', 'fullName companyProfile.productionHouseName');

    res.status(201).json({
      success: true,
      message: 'Casting call created successfully',
      data: {
        castingCall
      }
    });
  } catch (error) {
    console.error('Create casting call error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating casting call'
    });
  }
};

// Update casting call
const updateCastingCall = async (req, res) => {
  try {
    const castingCall = await CastingCall.findById(req.params.id);

    if (!castingCall) {
      return res.status(404).json({
        success: false,
        message: 'Casting call not found'
      });
    }

    // Check if user owns this casting call
    if (castingCall.castingDirector.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this casting call'
      });
    }

    // Update casting call
    const updatedCastingCall = await CastingCall.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('castingDirector', 'fullName companyProfile.productionHouseName');

    res.json({
      success: true,
      message: 'Casting call updated successfully',
      data: {
        castingCall: updatedCastingCall
      }
    });
  } catch (error) {
    console.error('Update casting call error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating casting call'
    });
  }
};

// Delete casting call
const deleteCastingCall = async (req, res) => {
  try {
    const castingCall = await CastingCall.findById(req.params.id);

    if (!castingCall) {
      return res.status(404).json({
        success: false,
        message: 'Casting call not found'
      });
    }

    // Check if user owns this casting call
    if (castingCall.castingDirector.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this casting call'
      });
    }

    // Soft delete - set isActive to false
    await CastingCall.findByIdAndUpdate(req.params.id, { isActive: false });

    res.json({
      success: true,
      message: 'Casting call deleted successfully'
    });
  } catch (error) {
    console.error('Delete casting call error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error deleting casting call'
    });
  }
};

// Get casting calls by casting director
const getMyCastingCalls = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const castingCalls = await CastingCall.find({
      castingDirector: req.user._id,
      isActive: true
    })
      .populate('applications')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await CastingCall.countDocuments({
      castingDirector: req.user._id,
      isActive: true
    });

    res.json({
      success: true,
      data: {
        castingCalls,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    console.error('Get my casting calls error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting your casting calls'
    });
  }
};

// Get applications for a casting call (CD only)
const getCastingCallApplications = async (req, res) => {
  try {
    const { castingCallId } = req.params;

    // Check if casting call exists and belongs to user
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

    const applications = await Application.find({ castingCall: castingCallId })
      .populate('artist', 'fullName email profile')
      .sort({ submittedAt: -1 });

    res.json({
      success: true,
      data: { applications }
    });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error getting applications'
    });
  }
};

export {
  getAllCastingCalls,
  getCastingCall,
  createCastingCall,
  updateCastingCall,
  deleteCastingCall,
  getMyCastingCalls,
  getCastingCallApplications
};