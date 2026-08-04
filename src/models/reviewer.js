const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    institution: {
      type: String,
      required: true
    },
    specialization: {
      type: String,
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
    topicInterests: {
      type: [String],
      required: true
    },
    biografi: {
      type: String,
      required: true
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('Reviewer', paymentSchema)
