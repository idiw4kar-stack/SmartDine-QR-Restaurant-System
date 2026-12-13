const mongoose = require("mongoose");

const foodSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Starter",
        "Main Course",
        "Dessert",
        "Drinks"
      ]
    },

    foodType: {
      type: String,
      required: true,
      enum: ["Veg", "Non-Veg"],
      default: "Veg"
    },

    image: {
      type: String,
      default: ""
    },

    available: {
      type: Boolean,
      default: true
    },

    chefSpecial: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.models.Food || mongoose.model("Food", foodSchema);