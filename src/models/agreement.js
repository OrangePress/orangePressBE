const mongoose = require('mongoose')

const agreementSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    agreementUrl: String
  },
  { timestamps: true }
)

module.exports = mongoose.model('Agreement', agreementSchema)
