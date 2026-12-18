const express = require('express');
const router = express.Router();
const Ledger = require('../models/Ledger');
const BloodUnit = require('../models/BloodUnit');
const { requireAuth, requireRole } = require('../middleware/auth');
const { generateId } = require('../utils/idGenerator');

// Create a ledger transaction (verifies unitId exists & bloodGroup matches)
router.post('/add', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const unitId = String(req.body.unitId || '').trim();
    if (!unitId) {
      return res.status(400).json({
        success: false,
        message: 'Unit ID is required.',
      });
    }

    const existingUnit = await BloodUnit.findOne({ unitId });
    if (!existingUnit) {
      return res.status(404).json({
        success: false,
        message: `Blood unit "${unitId}" does not exist in inventory. Register the unit in Blood Inventory first.`,
      });
    }

    if (req.body.bloodGroup && req.body.bloodGroup !== existingUnit.bloodGroup) {
      return res.status(400).json({
        success: false,
        message: `Blood group mismatch: unit "${unitId}" is ${existingUnit.bloodGroup}, not ${req.body.bloodGroup}.`,
      });
    }

    const transaction = new Ledger({
      ...req.body,
      unitId,
      bloodGroup: existingUnit.bloodGroup,
      transactionId: generateId('TXN'),
      performedBy: req.body.performedBy || req.user?.name || 'Staff',
    });

    await transaction.save();

    res.status(201).json({
      success: true,
      message: 'Ledger transaction recorded successfully',
      transaction,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all ledger transactions
router.get('/', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const transactions = await Ledger.find().sort({ createdAt: -1 });
    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get transactions for a specific blood unit
router.get('/unit/:unitId', requireAuth, requireRole('Admin', 'Staff', 'Doctor'), async (req, res) => {
  try {
    const transactions = await Ledger.find({
      unitId: req.params.unitId,
    }).sort({ createdAt: 1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
