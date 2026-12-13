const foodRoutes = require("./routes/foodRoutes");
const orderRoutes = require("./routes/OrderRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");

require("dotenv").config();

const app = express();


// ========================================
// MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());


// ========================================
// API ROUTES
// ========================================

app.use("/api/foods", foodRoutes);

app.use("/api/orders", orderRoutes);

app.use("/api/auth", authRoutes);

app.use("/api/feedback", feedbackRoutes);


// ========================================
// TEST ROUTE
// ========================================

app.get("/", (req, res) => {
  res.send("SmartDine Backend is Running!");
});


// ========================================
// MONGODB CONNECTION
// ========================================

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected Successfully!");
  })
  .catch((error) => {
    console.error(
      "MongoDB Connection Failed:",
      error.message
    );
  });


// ========================================
// SERVER
// ========================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});