const mongoose = require('mongoose');

const bloodUnitSchema = new mongoose.Schema(
  {
    unitId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },
    component: {
      type: String,
      required: [true, 'Blood component is required'],
      enum: ['Whole Blood', 'Red Blood Cells', 'Platelets', 'Plasma'],
    },
    collectionDate: {
      type: Date,
      required: [true, 'Collection date is required'],
    },
    expiryDate: {
      type: Date,
      required: [true, 'Expiry date is required'],
      validate: {
        validator(val) {
          if (!this.collectionDate || !val) return true;
          return new Date(val).getTime() > new Date(this.collectionDate).getTime();
        },
        message: 'Expiry date must be later than collection date',
      },
    },
    screeningStatus: {
      type: String,
      enum: ['Pending', 'Passed', 'Failed'],
      default: 'Pending',
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Issued', 'Discarded', 'Quarantined'],
      default: 'Quarantined',
      validate: {
        validator(val) {
          if (['Available', 'Reserved', 'Issued'].includes(val)) {
            return this.screeningStatus === 'Passed';
          }
          return true;
        },
        message: 'Only units with Passed screening status can be Available, Reserved, or Issued',
      },
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('BloodUnit', bloodUnitSchema);
