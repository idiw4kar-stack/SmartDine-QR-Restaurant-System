const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true
    },

    customerName: {
      type: String,
      required: true
    },

    tableNumber: {
      type: Number,
      required: true
    },

    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },

    foodRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },

    serviceRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },

    experienceRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null
    },

    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Feedback", feedbackSchema);