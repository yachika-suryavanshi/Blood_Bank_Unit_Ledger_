const mongoose = require('mongoose');

const LedgerSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      unique: true,
      required: true,
    },
    unitId: {
      type: String,
      required: [true, 'Unit ID is required'],
      trim: true,
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    transactionType: {
      type: String,
      required: [true, 'Transaction type is required'],
      enum: ['RECEIVED', 'ISSUED', 'DISCARDED', 'QUARANTINED'],
    },
    quantity: {
      type: Number,
      default: 1,
      min: [1, 'Quantity must be at least 1'],
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    performedBy: {
      type: String,
      default: 'Staff',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Ledger', LedgerSchema);
