const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    tableNumber: {
      type: Number,
      required: true
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 50
    },

    whatsappNumber: {
      type: String,
      required: true,
      trim: true
    },

    trackingToken: {
      type: String,
      required: true,
      select: false
    },

    items: [
      {
        foodId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Food",
          required: true
        },
        name: String,
        price: Number,
        quantity: Number
      }
    ],

    totalAmount: {
      type: Number,
      required: true
    },

    // ORDER STATUS
    status: {
      type: String,
      enum: ["Pending", "Preparing", "Ready", "Completed"],
      default: "Pending"
    },

    // PAYMENT METHOD
    paymentMethod: {
      type: String,
      enum: [
        "UPI_DEMO",
        "CARD_DEMO",
        "PAY_AT_TABLE",
        "PAY_AT_COUNTER"
      ],
      default: null
    },

    // PAYMENT STATUS
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Pending", "Paid", "Failed"],
      default: "Unpaid"
    },

    // PAYMENT DATE
    paymentDate: {
      type: Date,
      default: null
    },

    // DUMMY TRANSACTION REFERENCE
    paymentReference: {
      type: String,
      default: null
    },

    // RECEIPT STATUS
    receiptStatus: {
      type: String,
      enum: ["NotGenerated", "Generated", "SharedDemo"],
      default: "NotGenerated"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Order", orderSchema);