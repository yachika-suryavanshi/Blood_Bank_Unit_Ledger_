const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');

// CREATE BLOOD REQUEST
router.post('/create', async (req, res) => {
  try {
    console.log('Incoming recipient data:', req.body);

    const request = new BloodRequest({
      requestId: `REQ-${Date.now()}`,
      patientName: req.body.patientName,
      patientAge: req.body.patientAge === '' || req.body.patientAge == null
        ? undefined
        : Number(req.body.patientAge),
      patientGender: req.body.patientGender,
      contactNumber: String(req.body.contactNumber || ''),
      hospitalName: req.body.hospitalName,
      bloodGroup: req.body.bloodGroup,
      unitsRequired: Number(req.body.unitsRequired),
      urgency: req.body.urgency || 'Medium',
      notes: req.body.notes || '',
      status: 'Pending'
    });

    await request.save();

    console.log('Saved recipient data:', {
      patientAge: request.patientAge,
      patientGender: request.patientGender,
      contactNumber: request.contactNumber
    });

    res.status(201).json({
      success: true,
      message: 'Blood request created successfully',
      request
    });
  } catch (error) {
    console.error('Recipient save error:', error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

// GET ALL REQUESTS
router.get('/', async (req, res) => {
  try {
    const requests = await BloodRequest.find().sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// UPDATE REQUEST STATUS
router.patch('/:id/status', async (req, res) => {
  try {
    const request = await BloodRequest.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    res.json({
      success: true,
      message: 'Request status updated',
      request
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
