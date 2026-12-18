const express = require('express');
const router = express.Router();
const Donor = require('../models/Donor');
const { requireAuth, requireRole } = require('../middleware/auth');

// CREATE - Register a new donor
router.post('/register', requireAuth, requireRole('Admin', 'Staff', 'Donor'), async (req, res) => {
  try {
    const donor = new Donor(req.body);
    await donor.save();

    res.status(201).json({
      success: true,
      message: 'Donor registered successfully!',
      donor,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// READ - Get all donors
router.get('/', requireAuth, requireRole('Admin', 'Staff', 'Donor'), async (req, res) => {
  try {
    const donors = await Donor.find().sort({ createdAt: -1 });
    res.status(200).json(donors);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// READ - Get one donor by ID
router.get('/:id', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const donor = await Donor.findById(req.params.id);

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found',
      });
    }

    res.status(200).json(donor);
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Invalid donor ID',
    });
  }
});

// UPDATE - Edit donor details
router.put('/:id', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const donor = await Donor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Donor updated successfully!',
      donor,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// DELETE - Remove donor
router.delete('/:id', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const donor = await Donor.findByIdAndDelete(req.params.id);

    if (!donor) {
      return res.status(404).json({
        success: false,
        message: 'Donor not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Donor deleted successfully!',
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Invalid donor ID',
    });
  }
});

module.exports = router;
