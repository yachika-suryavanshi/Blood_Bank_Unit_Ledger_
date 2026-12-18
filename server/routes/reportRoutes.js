const express = require('express');
const router = express.Router();
const Donor = require('../models/Donor');
const BloodUnit = require('../models/BloodUnit');
const BloodRequest = require('../models/BloodRequest');
const Ledger = require('../models/Ledger');
const { requireAuth, requireRole } = require('../middleware/auth');
const { computeStockOverview, rankPendingRequests } = require('../engine/bloodAllocationEngine');

router.get('/summary', requireAuth, requireRole('Admin', 'Staff', 'Doctor'), async (req, res) => {
  try {
    const [donorCount, units, requests, transactions] = await Promise.all([
      Donor.countDocuments(),
      BloodUnit.find(),
      BloodRequest.find(),
      Ledger.find(),
    ]);

    const stockByGroup = computeStockOverview(units);
    const availableUnits = stockByGroup.reduce((sum, g) => sum + g.available, 0);

    const unitStatusCounts = {
      Available: units.filter((u) => u.status === 'Available').length,
      Reserved: units.filter((u) => u.status === 'Reserved').length,
      Issued: units.filter((u) => u.status === 'Issued').length,
      Quarantined: units.filter((u) => u.status === 'Quarantined').length,
      Discarded: units.filter((u) => u.status === 'Discarded').length,
    };

    const requestStatusCounts = {
      Pending: requests.filter((r) => r.status === 'Pending').length,
      Fulfilled: requests.filter((r) => r.status === 'Fulfilled').length,
      Cancelled: requests.filter((r) => r.status === 'Cancelled').length,
    };

    const transactionTypes = ['RECEIVED', 'ISSUED', 'DISCARDED', 'QUARANTINED'];
    const transactionSummary = transactionTypes.map((type) => ({
      type,
      count: transactions.filter((t) => (t.transactionType || '').toUpperCase() === type).length,
    }));

    const prioritizedPending = rankPendingRequests(requests).slice(0, 5);

    res.json({
      counts: {
        registeredDonors: donorCount,
        totalUnits: units.length,
        availableUnits,
        pendingRequests: requestStatusCounts.Pending,
        fulfilledRequests: requestStatusCounts.Fulfilled,
        quarantinedUnits: unitStatusCounts.Quarantined,
        issuedUnits: unitStatusCounts.Issued,
        discardedUnits: unitStatusCounts.Discarded,
        totalRequests: requests.length,
        totalTransactions: transactions.length,
      },
      stockByGroup,
      transactionSummary,
      prioritizedPending,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
