const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    packageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true
    },
    bankName: {
      type: String,
      required: true
    },
    accountNumber: {
      type: String,
      required: true
    },
    accountHolder: {
      type: String,
      required: true
    },
    paymentProofUrl: {
      type: String,
      required: true
    },
    status: {
      type: String,
      default: 'Pending'
    }
  },
  { timestamps: true }
)

module.exports = mongoose.model('Payment', paymentSchema)
