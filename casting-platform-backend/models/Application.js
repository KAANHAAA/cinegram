import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  castingCall: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CastingCall',
    required: [true, 'Casting call is required']
  },
  artist: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Artist is required']
  },
  responses: [{
    question: {
      type: String,
      required: true
    },
    answer: {
      type: String,
      required: true,
      maxlength: [1000, 'Answer cannot exceed 1000 characters']
    }
  }],
  media: {
    photos: [{
      filename: String,
      originalName: String,
      url: String,
      uploadDate: {
        type: Date,
        default: Date.now
      }
    }],
    videos: [{
      filename: String,
      originalName: String,
      url: String,
      duration: Number,
      uploadDate: {
        type: Date,
        default: Date.now
      }
    }]
  },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'under_review', 'shortlisted', 'selected', 'rejected'],
    default: 'draft'
  },
  submittedAt: {
    type: Date
  },
  reviewedAt: {
    type: Date
  },
  reviewNotes: {
    type: String,
    maxlength: [500, 'Review notes cannot exceed 500 characters']
  },
  rating: {
    type: Number,
    min: 1,
    max: 5
  }
}, {
  timestamps: true
});

// Prevent duplicate applications
applicationSchema.index({ castingCall: 1, artist: 1 }, { unique: true });

// Set submittedAt date when status changes to submitted
applicationSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'submitted' && !this.submittedAt) {
    this.submittedAt = new Date();
  }
  next();
});

export default mongoose.model('Application', applicationSchema);