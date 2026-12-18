const express = require('express');
const router = express.Router();
const BloodUnit = require('../models/BloodUnit');
const Ledger = require('../models/Ledger');
const { requireAuth, requireRole } = require('../middleware/auth');
const { generateId } = require('../utils/idGenerator');
const {
  validateUnitTransition,
  allocateUnitsForRequest,
  getCompatibleDonorGroups,
} = require('../engine/bloodAllocationEngine');

const STATUS_TO_LEDGER_TYPE = {
  Available: 'RECEIVED',
  Issued: 'ISSUED',
  Discarded: 'DISCARDED',
  Quarantined: 'QUARANTINED',
};

// Add a blood unit (enforces screening-to-status rule on server + records Ledger entry)
router.post('/add', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const screeningStatus = req.body.screeningStatus || 'Pending';
    const initialStatus = screeningStatus === 'Passed' ? 'Available' : 'Quarantined';

    const unit = new BloodUnit({
      ...req.body,
      unitId: req.body.unitId || generateId('BU'),
      screeningStatus,
      status: initialStatus,
    });

    await unit.save();

    await Ledger.create({
      transactionId: generateId('TXN'),
      unitId: unit.unitId,
      bloodGroup: unit.bloodGroup,
      transactionType: initialStatus === 'Available' ? 'RECEIVED' : 'QUARANTINED',
      quantity: 1,
      remarks: `Unit registered (${unit.component}, screening: ${unit.screeningStatus})`,
      performedBy: req.user?.name || req.user?.role || 'Staff',
    });

    res.status(201).json({
      success: true,
      message: 'Blood unit added successfully',
      unit,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
});

// Get all blood units
router.get('/', requireAuth, requireRole('Admin', 'Staff', 'Doctor'), async (req, res) => {
  try {
    const units = await BloodUnit.find().sort({ createdAt: -1 });
    res.json(units);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Find compatible FEFO-ordered blood units for a recipient blood group
router.get('/match/:bloodGroup', requireAuth, requireRole('Admin', 'Staff', 'Doctor'), async (req, res) => {
  try {
    const bloodGroup = decodeURIComponent(req.params.bloodGroup);
    const compatibleGroups = getCompatibleDonorGroups(bloodGroup);
    if (compatibleGroups.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid blood group' });
    }

    const units = await BloodUnit.find({ status: 'Available', screeningStatus: 'Passed' });
    const countNeeded = Math.max(1, Number(req.query.units) || 1);
    const plan = allocateUnitsForRequest(bloodGroup, countNeeded, units);

    res.json({
      success: true,
      recipientBloodGroup: bloodGroup,
      compatibleDonorGroups: compatibleGroups,
      ...plan,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Update unit status with state-machine & screening guards + automatic Ledger entry
router.patch('/:id/status', requireAuth, requireRole('Admin', 'Staff'), async (req, res) => {
  try {
    const unit = await BloodUnit.findById(req.params.id);
    if (!unit) {
      return res.status(404).json({ success: false, message: 'Blood unit not found' });
    }

    if (req.body.screeningStatus && ['Pending', 'Passed', 'Failed'].includes(req.body.screeningStatus)) {
      unit.screeningStatus = req.body.screeningStatus;
    }

    const nextStatus = req.body.status;
    const check = validateUnitTransition(unit, nextStatus);
    if (!check.valid) {
      return res.status(400).json({ success: false, message: check.reason });
    }

    unit.status = nextStatus;
    await unit.save();

    const ledgerType = STATUS_TO_LEDGER_TYPE[nextStatus];
    if (ledgerType) {
      await Ledger.create({
        transactionId: generateId('TXN'),
        unitId: unit.unitId,
        bloodGroup: unit.bloodGroup,
        transactionType: ledgerType,
        quantity: 1,
        remarks: `Inventory status changed to ${nextStatus}`,
        performedBy: req.user?.name || req.user?.role || 'Staff',
      });
    }

    res.json({ success: true, unit });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
