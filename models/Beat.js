const mongoose = require('mongoose');

const LicenseSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['basic', 'premium', 'exclusive', 'unlimited'],
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  label: String,
  description: String,
  terms: [String]
});

const BeatSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Beat title is required'],
    trim: true
  },
  producer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  audioUrl: {
    type: String,
    required: [true, 'Audio file is required']
  },
  audioPublicId: String,
  imageUrl: {
    type: String,
    default: null
  },
  imagePublicId: String,
  genre: {
    type: String,
    required: [true, 'Genre is required'],
    enum: [
      'Hip-Hop', 'Trap', 'Drill', 'R&B', 'Pop', 'Afrobeats',
      'Dancehall', 'House', 'Electronic', 'Lo-Fi', 'Boom Bap',
      'Gospel', 'Latin', 'Reggaeton', 'Other'
    ]
  },
  bpm: {
    type: Number,
    min: 40,
    max: 300
  },
  key: {
    type: String,
    enum: [
      'C Major', 'C# Major', 'D Major', 'D# Major', 'E Major', 'F Major',
      'F# Major', 'G Major', 'G# Major', 'A Major', 'A# Major', 'B Major',
      'C Minor', 'C# Minor', 'D Minor', 'D# Minor', 'E Minor', 'F Minor',
      'F# Minor', 'G Minor', 'G# Minor', 'A Minor', 'A# Minor', 'B Minor',
      'Unknown'
    ],
    default: 'Unknown'
  },
  mood: {
    type: String,
    enum: [
      'Dark', 'Aggressive', 'Chill', 'Energetic', 'Romantic', 'Melancholic',
      'Hype', 'Emotional', 'Motivational', 'Mysterious', 'Happy', 'Sad'
    ]
  },
  tags: [{ type: String, trim: true }],
  licenses: [LicenseSchema],
  plays: { type: Number, default: 0 },
  downloads: { type: Number, default: 0 },
  sales: { type: Number, default: 0 },
  revenue: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published'
  },
  duration: Number, // in seconds
  waveformData: [Number],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

BeatSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Index for search
BeatSchema.index({ title: 'text', tags: 'text' });
BeatSchema.index({ genre: 1, status: 1 });
BeatSchema.index({ producer: 1 });

module.exports = mongoose.model('Beat', BeatSchema);
