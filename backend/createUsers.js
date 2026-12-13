require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function createUsers() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const accounts = [
      {
        username: process.env.ADMIN_USERNAME,
        password: process.env.ADMIN_PASSWORD,
        role: "admin"
      },
      {
        username: process.env.KITCHEN_USERNAME,
        password: process.env.KITCHEN_PASSWORD,
        role: "kitchen"
      }
    ];

    for (const account of accounts) {
      if (!account.username || !account.password) {
        throw new Error("Username or password missing in .env");
      }

      const hashedPassword = await bcrypt.hash(account.password, 12);

      await User.findOneAndUpdate(
        { username: account.username },
        {
          username: account.username,
          password: hashedPassword,
          role: account.role
        },
        { upsert: true }
      );

      console.log(`${account.role} account created`);
    }
  } catch (error) {
    console.error("Account setup failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createUsers();