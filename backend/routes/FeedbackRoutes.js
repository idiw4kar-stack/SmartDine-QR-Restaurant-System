const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

const router = express.Router();

const Feedback = require("../models/Feedback");
const Order = require("../models/Order");
const authMiddleware = require("../middleware/authMiddleware");


// ========================================
// SUBMIT CUSTOMER FEEDBACK
// ========================================

router.post("/", async (req, res) => {
  try {
    const {
      orderId,
      rating,
      foodRating,
      serviceRating,
      experienceRating,
      comment
    } = req.body;

    // 1. Validate Order ID
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    // 2. Validate Overall Rating
    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5"
      });
    }

    // 3. Validate Optional Ratings
    const optionalRatings = {
      foodRating,
      serviceRating,
      experienceRating
    };

    for (const [key, value] of Object.entries(optionalRatings)) {
      if (
        value !== undefined &&
        value !== null &&
        (
          !Number.isInteger(Number(value)) ||
          Number(value) < 1 ||
          Number(value) > 5
        )
      ) {
        return res.status(400).json({
          message: `${key} must be between 1 and 5`
        });
      }
    }

    // 4. Validate Comment
    const cleanComment = String(comment || "").trim();

    if (cleanComment.length > 1000) {
      return res.status(400).json({
        message: "Feedback cannot exceed 1000 characters"
      });
    }

    // 5. Verify Customer Tracking Token
    const token = req.headers["x-order-tracking-token"];

    if (!token || typeof token !== "string") {
      return res.status(401).json({
        message: "Order authorization required"
      });
    }

    // 6. Find Order
    const order = await Order.findById(orderId)
      .select("+trackingToken");

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    // 7. Verify Tracking Token
    const suppliedHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const storedHash = order.trackingToken;

    if (
      !storedHash ||
      !/^[a-f0-9]{64}$/i.test(storedHash) ||
      suppliedHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(
        Buffer.from(suppliedHash, "hex"),
        Buffer.from(storedHash, "hex")
      )
    ) {
      return res.status(403).json({
        message: "Invalid order authorization"
      });
    }

    // ========================================
    // 8. FEEDBACK ELIGIBILITY CHECK
    // ========================================

    // Feedback is allowed only when:
    // Order Status = Completed
    // Payment Status = Paid

    if (
      order.status !== "Completed" ||
      order.paymentStatus !== "Paid"
    ) {
      return res.status(409).json({
        message:
          "Feedback is available after your order is completed and payment is confirmed."
      });
    }

    // ========================================
    // 9. PREVENT DUPLICATE FEEDBACK
    // ========================================

    const existingFeedback = await Feedback.findOne({
      orderId: order._id
    });

    if (existingFeedback) {
      return res.status(409).json({
        message: "Feedback already submitted for this order"
      });
    }

    // ========================================
    // 10. SAVE FEEDBACK
    // ========================================

    const newFeedback = new Feedback({
      orderId: order._id,

      customerName: order.customerName,

      tableNumber: order.tableNumber,

      rating: Number(rating),

      foodRating:
        foodRating == null ? null : Number(foodRating),

      serviceRating:
        serviceRating == null ? null : Number(serviceRating),

      experienceRating:
        experienceRating == null ? null : Number(experienceRating),

      comment: cleanComment
    });

    const savedFeedback = await newFeedback.save();

    return res.status(201).json({
      message: "Thank you for your feedback!",
      feedback: savedFeedback
    });

  } catch (error) {

    // Duplicate feedback protection
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Feedback already submitted for this order"
      });
    }

    console.error("Feedback Error:", error.message);

    return res.status(500).json({
      message: "Failed to submit feedback"
    });
  }
});


// ========================================
// GET ALL FEEDBACK - ADMIN ONLY
// ========================================

router.get("/", authMiddleware("admin"), async (req, res) => {
  try {
    const feedback = await Feedback.find()
      .sort({ createdAt: -1 })
      .limit(200);

    return res.status(200).json(feedback);

  } catch (error) {
    console.error("Fetch Feedback Error:", error.message);

    return res.status(500).json({
      message: "Failed to fetch customer feedback"
    });
  }
});


// ========================================
// FEEDBACK ANALYTICS - ADMIN ONLY
// ========================================

router.get(
  "/summary",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const summary = await Feedback.aggregate([
        {
          $group: {
            _id: null,

            totalFeedback: {
              $sum: 1
            },

            averageRating: {
              $avg: "$rating"
            }
          }
        }
      ]);

      const result = summary[0] || {
        totalFeedback: 0,
        averageRating: 0
      };

      return res.status(200).json({
        totalFeedback: result.totalFeedback,

        averageRating: Number(
          (result.averageRating || 0).toFixed(2)
        )
      });

    } catch (error) {
      console.error("Feedback Summary Error:", error.message);

      return res.status(500).json({
        message: "Failed to fetch feedback summary"
      });
    }
  }
);


module.exports = router;