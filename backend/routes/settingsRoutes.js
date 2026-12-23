const express = require("express");
const router = express.Router();

const RestaurantSettings = require("../models/RestaurantSettings");
const authMiddleware = require("../middleware/authMiddleware");

// GET RESTAURANT LOCATION
router.get("/location", async (req, res) => {
  try {
    const settings = await RestaurantSettings.findOne();

    if (!settings) {
      return res.status(404).json({
        message: "Restaurant location not configured"
      });
    }

    res.status(200).json({
      latitude: settings.latitude,
      longitude: settings.longitude,
      radiusMeters: settings.radiusMeters
    });

  } catch (error) {
    console.error("Get Location Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch restaurant location"
    });
  }
});

// UPDATE RESTAURANT LOCATION - ADMIN ONLY
router.put("/location", authMiddleware("admin"), async (req, res) => {
  try {
    const { latitude, longitude, radiusMeters } = req.body;

    const lat = Number(latitude);
    const lng = Number(longitude);
    const radius = Number(radiusMeters ?? 200);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        message: "Invalid latitude or longitude"
      });
    }

    if (!Number.isFinite(radius) || radius < 1 || radius > 5000) {
      return res.status(400).json({
        message: "Radius must be between 1 and 5000 metres"
      });
    }

    let settings = await RestaurantSettings.findOne();

    if (!settings) {
      settings = new RestaurantSettings();
    }

    settings.latitude = lat;
    settings.longitude = lng;
    settings.radiusMeters = radius;

    await settings.save();

    res.status(200).json({
      message: "Restaurant location saved successfully",
      settings: {
        latitude: settings.latitude,
        longitude: settings.longitude,
        radiusMeters: settings.radiusMeters
      }
    });

  } catch (error) {
    console.error("Update Location Error:", error.message);

    res.status(500).json({
      message: "Failed to save restaurant location"
    });
  }
});

module.exports = router;