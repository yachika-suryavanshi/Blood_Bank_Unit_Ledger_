const mongoose = require('mongoose');

const donorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Donor name is required'],
      trim: true,
      minlength: [2, 'Donor name must be at least 2 characters'],
    },

    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [18, 'Donor must be at least 18 years old'],
      max: [65, 'Donor age cannot exceed 65 years'],
    },

    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: ['Male', 'Female', 'Other'],
        message: 'Gender must be Male, Female, or Other',
      },
    },

    bloodGroup: {
      type: String,
      required: [true, 'Blood group is required'],
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    },

    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[0-9]{10}$/, 'Phone number must be a valid 10-digit number'],
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      validate: {
        validator(val) {
          if (!val) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
        },
        message: 'Invalid email address format',
      },
    },

    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },

    lastDonation: {
      type: Date,
      default: null,
      validate: {
        validator(val) {
          if (!val) return true;
          return new Date(val).getTime() <= Date.now();
        },
        message: 'Last donation date cannot be in the future',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Donor', donorSchema);
