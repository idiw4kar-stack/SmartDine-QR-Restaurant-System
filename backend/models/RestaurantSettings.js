const mongoose = require("mongoose");

const restaurantSettingsSchema = new mongoose.Schema(
  {
    latitude: {
      type: Number,
      required: true
    },

    longitude: {
      type: Number,
      required: true
    },

    radiusMeters: {
      type: Number,
      default: 200,
      min: 1
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "RestaurantSettings",
  restaurantSettingsSchema
);