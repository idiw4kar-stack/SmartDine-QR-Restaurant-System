const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const crypto = require("crypto");

const Order = require("../models/Order");
const Food = require("../models/Food");
const RestaurantSettings = require("../models/RestaurantSettings");
const authMiddleware = require("../middleware/authMiddleware");
// CALCULATE DISTANCE BETWEEN CUSTOMER AND RESTAURANT
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;

  const toRadians = (degree) => degree * Math.PI / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};
// Only Admin and Kitchen can access staff APIs
const staffOnly = (req, res, next) => {
  if (!["admin", "kitchen"].includes(req.user?.role)) {
    return res.status(403).json({
      message: "Access denied"
    });
  }

  next();
};


// PAYMENT METHODS
const allowedPaymentMethods = [
  "UPI_DEMO",
  "CARD_DEMO",
  "PAY_AT_TABLE",
  "PAY_AT_COUNTER"
];


// ============================================
// CREATE NEW ORDER - CUSTOMER ACCESS
// ============================================

router.post("/place", async (req, res) => {
  try {
   const {
  tableNumber,
  customerName,
  whatsappNumber,
  items,
  paymentMethod,
  demoPaymentSuccess,
  customerLocation
} = req.body;
// ========================================
// CUSTOMER GPS VERIFICATION
// ========================================

const customerLat = Number(customerLocation?.latitude);
const customerLng = Number(customerLocation?.longitude);
const customerAccuracy = Number(customerLocation?.accuracy);
const locationTimestamp = Number(customerLocation?.timestamp);
const locationAge = Date.now() - locationTimestamp;

if (
  !customerLocation ||
  !Number.isFinite(customerLat) ||
  !Number.isFinite(customerLng) ||
  customerLat < -90 ||
  customerLat > 90 ||
  customerLng < -180 ||
customerLng > 180 ||
!Number.isFinite(customerAccuracy) ||
customerAccuracy <= 0 ||
customerAccuracy > 100 ||
!Number.isFinite(locationTimestamp) ||
locationAge < 0 ||
locationAge > 60000
) {
  return res.status(400).json({
    message: "Valid customer GPS location is required."
  });
}

// FETCH RESTAURANT LOCATION
const restaurantSettings = await RestaurantSettings.findOne();

if (!restaurantSettings) {
  return res.status(403).json({
    message: "Restaurant location is not configured yet."
  });
}

// CALCULATE DISTANCE
const distance = calculateDistance(
  restaurantSettings.latitude,
  restaurantSettings.longitude,
  customerLat,
  customerLng
);

if (distance > restaurantSettings.radiusMeters) {
  return res.status(403).json({
    message: "You are outside the restaurant's allowed ordering area.",
    distance: Math.round(distance),
    allowedRadius: restaurantSettings.radiusMeters
  });
}
    const selectedPayment =
      paymentMethod || "PAY_AT_TABLE";

    // Validate payment method
    if (!allowedPaymentMethods.includes(selectedPayment)) {
      return res.status(400).json({
        message: "Invalid payment method"
      });
    }

    // Validate table number
    if (
      !Number.isInteger(Number(tableNumber)) ||
      Number(tableNumber) < 1 ||
      Number(tableNumber) > 10
    ) {
      return res.status(400).json({
        message: "Invalid table number"
      });
    }

    // Validate customer name
    const cleanName = String(customerName || "").trim();

    if (cleanName.length < 2 || cleanName.length > 50) {
      return res.status(400).json({
        message: "Please enter a valid customer name"
      });
    }

    // Validate WhatsApp number
    const cleanWhatsApp = String(whatsappNumber || "")
      .replace(/[\s()-]/g, "");

    if (!/^\+?[1-9]\d{9,14}$/.test(cleanWhatsApp)) {
      return res.status(400).json({
        message: "Please enter a valid WhatsApp number"
      });
    }

    // Validate cart items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Please add items to your order"
      });
    }

    for (const item of items) {
      if (
        !item.foodId ||
        !mongoose.Types.ObjectId.isValid(item.foodId)
      ) {
        return res.status(400).json({
          message: "Invalid food ID"
        });
      }

      if (
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > 99
      ) {
        return res.status(400).json({
          message: "Invalid food quantity"
        });
      }
    }

    // Check food availability
    const foodIds = items.map(item => item.foodId);

    const foods = await Food.find({
      _id: { $in: foodIds },
      available: true
    });

    if (foods.length !== new Set(foodIds.map(String)).size) {
      return res.status(400).json({
        message: "One or more food items are unavailable"
      });
    }

    // Prepare order items using database prices
    const orderItems = items.map(item => {
      const food = foods.find(
        f => f._id.toString() === item.foodId.toString()
      );

      return {
        foodId: food._id,
        name: food.name,
        price: food.price,
        quantity: Number(item.quantity)
      };
    });

    // Calculate total amount
    const totalAmount = orderItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );


    // ========================================
    // DUMMY PAYMENT PROCESSING
    // ========================================

    const isDemoPayment = [
      "UPI_DEMO",
      "CARD_DEMO"
    ].includes(selectedPayment);

    // Demo payment simulation
    if (isDemoPayment && demoPaymentSuccess !== true) {
      return res.status(402).json({
        message: "Demo payment failed or cancelled",
        paymentStatus: "Failed"
      });
    }

    const paymentStatus = isDemoPayment
      ? "Paid"
      : "Unpaid";

    const paymentDate = isDemoPayment
      ? new Date()
      : null;

    const paymentReference = isDemoPayment
      ? `DEMO-${crypto.randomBytes(6).toString("hex").toUpperCase()}`
      : null;


    // ========================================
    // SECURE TRACKING TOKEN
    // ========================================

    const trackingToken = crypto.randomBytes(32).toString("hex");

    const trackingTokenHash = crypto
      .createHash("sha256")
      .update(trackingToken)
      .digest("hex");


    // ========================================
    // CREATE NEW ORDER
    // ========================================

    const newOrder = new Order({
      tableNumber: Number(tableNumber),

      customerName: cleanName,

      whatsappNumber: cleanWhatsApp,

      trackingToken: trackingTokenHash,

      items: orderItems,

      totalAmount,

      // PAYMENT DETAILS
      paymentMethod: selectedPayment,
      paymentStatus,
      paymentDate,
      paymentReference
    });

    const savedOrder = await newOrder.save();

    res.status(201).json({
      message: "Order placed successfully!",
      order: savedOrder,
      trackingToken
    });

  } catch (error) {
    console.error("Place Order Error:", error.message);

    res.status(500).json({
      message: "Failed to place order"
    });
  }
});


// ============================================
// GET ALL ORDERS - ADMIN AND KITCHEN ONLY
// ============================================

router.get("/", authMiddleware(), staffOnly, async (req, res) => {
  try {
    const orders = await Order.find().sort({
      createdAt: -1
    });

    res.status(200).json(orders);

  } catch (error) {
    console.error("Fetch Orders Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch orders"
    });
  }
});


// ============================================
// SALES ANALYTICS - ADMIN ONLY
// ============================================

router.get(
  "/analytics",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      const completedOrders = await Order.find({
        status: "Completed",

        $or: [
          { paymentStatus: "Paid" },
          { paymentStatus: { $exists: false } }
        ]
      });

      const totalRevenue = completedOrders.reduce(
        (total, order) => total + Number(order.totalAmount || 0),
        0
      );

      const totalOrders = completedOrders.length;

      const averageOrderValue =
        totalOrders > 0
          ? totalRevenue / totalOrders
          : 0;

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const todaysOrders = completedOrders.filter(order => {
        return new Date(order.createdAt) >= today;
      });

      const todaySales = todaysOrders.reduce(
        (total, order) => total + Number(order.totalAmount || 0),
        0
      );

      res.status(200).json({
        totalRevenue,
        totalOrders,
        averageOrderValue,
        todaySales,
        todayOrders: todaysOrders.length
      });

    } catch (error) {
      console.error("Analytics Error:", error.message);

      res.status(500).json({
        message: "Failed to fetch sales analytics"
      });
    }
  }
);


// ============================================
// SECURE CUSTOMER ORDER TRACKING
// ============================================

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const token = req.headers["x-order-tracking-token"];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    if (!token || typeof token !== "string") {
      return res.status(401).json({
        message: "Tracking authorization required"
      });
    }

    const order = await Order.findById(id).select("+trackingToken");

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    const suppliedHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const storedHash = order.trackingToken;

    if (
      !storedHash ||
      suppliedHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(
        Buffer.from(suppliedHash, "hex"),
        Buffer.from(storedHash, "hex")
      )
    ) {
      return res.status(403).json({
        message: "Invalid tracking token"
      });
    }

    res.status(200).json({
      _id: order._id,
      tableNumber: order.tableNumber,
      items: order.items,
      totalAmount: order.totalAmount,
      status: order.status,

      // PAYMENT DETAILS
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,

      createdAt: order.createdAt
    });

  } catch (error) {
    console.error("Secure Tracking Error:", error.message);

    res.status(500).json({
      message: "Failed to fetch order status"
    });
  }
});


// ============================================
// ADMIN PAYMENT CONFIRMATION
// ============================================

router.put(
  "/:id/payment",
  authMiddleware("admin"),
  async (req, res) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return res.status(400).json({
          message: "Invalid order ID"
        });
      }

      const order = await Order.findById(req.params.id);

      if (!order) {
        return res.status(404).json({
          message: "Order not found"
        });
      }

      if (
        !["PAY_AT_TABLE", "PAY_AT_COUNTER"].includes(
          order.paymentMethod
        )
      ) {
        return res.status(400).json({
          message: "Invalid manual payment method"
        });
      }

      if (order.paymentStatus === "Paid") {
        return res.status(400).json({
          message: "Payment already completed"
        });
      }

      order.paymentStatus = "Paid";

      order.paymentDate = new Date();

      order.paymentReference =
        `MANUAL-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

      await order.save();

      res.status(200).json({
        message: "Payment confirmed successfully",
        order
      });

    } catch (error) {
      console.error("Payment Update Error:", error.message);

      res.status(500).json({
        message: "Failed to update payment"
      });
    }
  }
);


// ============================================
// UPDATE ORDER STATUS - ADMIN AND KITCHEN ONLY
// ============================================

router.put("/:id/status", authMiddleware(), staffOnly, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID"
      });
    }

    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Preparing",
      "Ready",
      "Completed"
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status"
      });
    }

    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true
      }
    );

    if (!updatedOrder) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order: updatedOrder
    });

  } catch (error) {
    console.error("Update Status Error:", error.message);

    res.status(500).json({
      message: "Failed to update order status"
    });
  }
});


module.exports = router;