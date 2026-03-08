const express = require('express');
const router = express.Router();
const Beat = require('../models/Beat');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const path = require('path');

// Helper to build file URL
const getFileUrl = (req, filePath) => {
  return `${req.protocol}://${req.get('host')}/${filePath.replace(/\\/g, '/')}`;
};

// @route   GET /api/beats
// @desc    Get all published beats (public - for store)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { genre, mood, bpm_min, bpm_max, search, sort = '-createdAt', limit = 20, page = 1 } = req.query;

    const query = { status: 'published' };

    if (genre) query.genre = genre;
    if (mood) query.mood = mood;
    if (bpm_min || bpm_max) {
      query.bpm = {};
      if (bpm_min) query.bpm.$gte = Number(bpm_min);
      if (bpm_max) query.bpm.$lte = Number(bpm_max);
    }
    if (search) {
      query.$text = { $search: search };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Beat.countDocuments(query);
    const beats = await Beat.find(query)
      .populate('producer', 'name producerTag avatar')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      beats,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/beats/dashboard
// @desc    Get all beats for authenticated producer
// @access  Private
router.get('/dashboard', protect, async (req, res) => {
  try {
    const { status, sort = '-createdAt' } = req.query;
    const query = { producer: req.user._id };
    if (status) query.status = status;

    const beats = await Beat.find(query).sort(sort);
    res.json({ success: true, beats });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   GET /api/beats/:id
// @desc    Get single beat
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id).populate('producer', 'name producerTag avatar bio socialLinks');
    if (!beat) return res.status(404).json({ success: false, message: 'Beat not found' });

    // Increment play count
    await Beat.findByIdAndUpdate(req.params.id, { $inc: { plays: 1 } });

    res.json({ success: true, beat });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   POST /api/beats
// @desc    Upload new beat
// @access  Private
router.post('/', protect, upload.fields([
  { name: 'audio', maxCount: 1 },
  { name: 'image', maxCount: 1 }
]), async (req, res) => {
  try {
    if (!req.files || !req.files.audio) {
      return res.status(400).json({ success: false, message: 'Audio file is required' });
    }

    const audioFile = req.files.audio[0];
    const imageFile = req.files.image ? req.files.image[0] : null;

    const audioUrl = getFileUrl(req, audioFile.path);
    const imageUrl = imageFile ? getFileUrl(req, imageFile.path) : null;

    // Parse licenses from JSON string
    let licenses = [];
    if (req.body.licenses) {
      try {
        licenses = JSON.parse(req.body.licenses);
      } catch (e) {
        licenses = [];
      }
    }

    // Parse tags
    let tags = [];
    if (req.body.tags) {
      try {
        tags = JSON.parse(req.body.tags);
      } catch (e) {
        tags = req.body.tags.split(',').map(t => t.trim());
      }
    }

    const beat = await Beat.create({
      title: req.body.title,
      producer: req.user._id,
      audioUrl,
      audioPublicId: audioFile.filename,
      imageUrl,
      imagePublicId: imageFile ? imageFile.filename : null,
      genre: req.body.genre,
      bpm: req.body.bpm ? Number(req.body.bpm) : undefined,
      key: req.body.key || 'Unknown',
      mood: req.body.mood || undefined,
      tags,
      licenses,
      status: req.body.status || 'published',
      duration: req.body.duration ? Number(req.body.duration) : undefined
    });

    res.status(201).json({ success: true, beat });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
});

// @route   PUT /api/beats/:id
// @desc    Update beat
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);
    if (!beat) return res.status(404).json({ success: false, message: 'Beat not found' });
    if (beat.producer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const { title, genre, bpm, key, mood, tags, licenses, status, featured } = req.body;

    const updateData = { title, genre, bpm, key, mood, status, featured };
    if (tags) updateData.tags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    if (licenses) updateData.licenses = typeof licenses === 'string' ? JSON.parse(licenses) : licenses;

    const updated = await Beat.findByIdAndUpdate(req.params.id, updateData, { new: true });
    res.json({ success: true, beat: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   DELETE /api/beats/:id
// @desc    Delete beat
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);
    if (!beat) return res.status(404).json({ success: false, message: 'Beat not found' });
    if (beat.producer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Beat.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Beat deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @route   PATCH /api/beats/:id/feature
// @desc    Toggle featured status
// @access  Private
router.patch('/:id/feature', protect, async (req, res) => {
  try {
    const beat = await Beat.findById(req.params.id);
    if (!beat) return res.status(404).json({ success: false, message: 'Beat not found' });
    beat.featured = !beat.featured;
    await beat.save();
    res.json({ success: true, beat });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
