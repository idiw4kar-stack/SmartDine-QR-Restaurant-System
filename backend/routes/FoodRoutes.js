const mongoose = require("mongoose");
const Food = require("../models/Food");
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

// ADD FOOD - ADMIN ONLY
router.post("/add", authMiddleware("admin"), async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category,
      image,
      available,
      foodType,
      chefSpecial
    } = req.body;

    // Required field validation
    if (
      !name?.trim() ||
      price === undefined ||
      price === null ||
      !category?.trim()
    ) {
      return res.status(400).json({
        message: "Name, price and category are required"
      });
    }

    // Price validation
    if (!Number.isFinite(Number(price)) || Number(price) < 0) {
      return res.status(400).json({
        message: "Invalid food price"
      });
    }

    const food = new Food({
      name: name.trim(),
      description: description || "",
      price: Number(price),
      category: category.trim(),
      image: image || "",
      available: available ?? true,
      foodType: foodType || "Veg",
      chefSpecial: chefSpecial ?? false
    });

    const savedFood = await food.save();

    return res.status(201).json({
      message: "Food Added Successfully!",
      food: savedFood
    });

  } catch (error) {
    console.error("Add Food Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to add food"
    });
  }
});


// EDIT FOOD - ADMIN ONLY
router.put("/:id", authMiddleware("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid food ID"
      });
    }

    const {
      name,
      description,
      price,
      category,
      image,
      foodType,
      chefSpecial
    } = req.body;

    if (
      !name?.trim() ||
      !category?.trim() ||
      price === undefined ||
      price === null ||
      !Number.isFinite(Number(price)) ||
      Number(price) < 0
    ) {
      return res.status(400).json({
        message: "Name, valid price and category are required"
      });
    }

    const updatedFood = await Food.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        description: description || "",
        price: Number(price),
        category: category.trim(),
        image: image || "",
        foodType: foodType || "Veg",
        chefSpecial: chefSpecial ?? false
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedFood) {
      return res.status(404).json({
        message: "Food not found"
      });
    }

    return res.status(200).json({
      message: "Food updated successfully!",
      food: updatedFood
    });

  } catch (error) {
    console.error("Edit Food Error:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Failed to update food"
    });
  }
});


// DELETE FOOD - ADMIN ONLY
router.delete("/:id", authMiddleware("admin"), async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid food ID"
      });
    }

    const deletedFood = await Food.findByIdAndDelete(id);

    if (!deletedFood) {
      return res.status(404).json({
        message: "Food not found"
      });
    }

    return res.status(200).json({
      message: "Food deleted successfully!",
      food: deletedFood
    });

  } catch (error) {
    console.error("Delete Food Error:", error);

    return res.status(500).json({
      message: "Failed to delete food"
    });
  }
});


// TOGGLE FOOD AVAILABILITY - ADMIN ONLY
router.patch("/:id/availability", authMiddleware("admin"), async (req, res) => {
  try {
    const { id } = req.params;
    const { available } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid food ID"
      });
    }

    if (typeof available !== "boolean") {
      return res.status(400).json({
        message: "Availability must be true or false"
      });
    }

    const updatedFood = await Food.findByIdAndUpdate(
      id,
      { available },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedFood) {
      return res.status(404).json({
        message: "Food not found"
      });
    }

    return res.status(200).json({
      message: "Food availability updated successfully",
      food: updatedFood
    });

  } catch (error) {
    console.error("Availability Update Error:", error);

    return res.status(500).json({
      message: "Failed to update food availability"
    });
  }
});


// GET ALL FOODS - PUBLIC ACCESS
router.get("/", async (req, res) => {
  try {
    const foods = await Food.find().sort({ createdAt: -1 });

    return res.status(200).json(foods);

  } catch (error) {
    console.error("Fetch Foods Error:", error);

    return res.status(500).json({
      message: "Failed to fetch foods"
    });
  }
});

module.exports = router;