import mongoose from 'mongoose';

const castingCallSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Casting call title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [100, 'Location cannot exceed 100 characters']
  },
  applicationDeadline: {
    type: Date,
    required: [true, 'Application deadline is required']
  },
  auditionDate: {
    type: Date,
    required: [true, 'Audition date is required']
  },
  requirements: {
    ageRange: {
      type: String,
      required: [true, 'Age range is required'],
      enum: ['Any', '15-25', '25-35', '35-45', '45+', '15-35', '25-45']
    },
    gender: {
      type: String,
      required: [true, 'Gender requirement is required'],
      enum: ['Any', 'Male', 'Female', 'Other']
    }
  },
  slotsAvailable: {
    type: String,
    default: 'Open'
  },
  poster: String,
  questions: [String],
  castingDirector: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Casting director is required']
  },
  applications: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application'
  }],
  status: {
    type: String,
    enum: ['active', 'closed', 'draft'],
    default: 'active'
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

export default mongoose.model('CastingCall', castingCallSchema);