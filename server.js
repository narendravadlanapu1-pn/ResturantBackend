const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");

// Import Models
const User = require("./models/User");
const Menu = require("./models/menu");
const Order = require("./models/Order");

const app = express();
app.use(cors());
app.use(express.json());

// ------------------- MongoDB Connection -------------------
mongoose
  .connect(
    "mongodb+srv://vadlanapunarendra9_db_user:LeZOIpNeLW7VYy4M@resturantcluster001.lpdzji1.mongodb.net/ResturantDB?retryWrites=true&w=majority"
  )
  .then(() => console.log("✅ MongoDB Connected Successfully"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// ------------------- Root Route -------------------
app.get("/", (req, res) => {
  res.send("🍽️ Restaurant API is Running...");
});

// ------------------- User Routes -------------------
app.post("/register", async (req, res) => {
  try {
    const { username, password, confirmPassword } = req.body;

    if (!username || !password || !confirmPassword)
      return res.status(400).json({ message: "All fields are required" });

    if (password !== confirmPassword)
      return res.status(400).json({ message: "Passwords do not match" });

    const existingUser = await User.findOne({ username });
    if (existingUser)
      return res.status(400).json({ message: "Username already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, password: hashedPassword });
    await newUser.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    console.error("❌ Error during registration:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password)
      return res.status(400).json({ message: "All fields required" });

    const user = await User.findOne({ username });
    if (!user)
      return res.status(400).json({ message: "Invalid username or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid username or password" });

    res.status(200).json({ message: "Login successful", username: user.username });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ------------------- Menu Routes -------------------
app.get("/menu", async (req, res) => {
  try {
    const items = await Menu.find();
    res.status(200).json(items);
  } catch (err) {
    console.error("❌ Error fetching menu:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.post("/menu", async (req, res) => {
  try {
    const { name, image, description, price, category } = req.body;
    if (!name || !image || !description || !price)
      return res.status(400).json({ message: "All fields are required" });

    const newItem = new Menu({ name, image, description, price, category });
    await newItem.save();
    res.status(201).json({ message: "Menu item added successfully", item: newItem });
  } catch (err) {
    console.error("❌ Error adding menu item:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get("/menu/:id", async (req, res) => {
  try {
    const item = await Menu.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Food item not found" });
    res.status(200).json(item);
  } catch (err) {
    console.error("❌ Error fetching food item:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.get("/menu/:id/recommendations", async (req, res) => {
  try {
    const currentFood = await Menu.findById(req.params.id);
    if (!currentFood)
      return res.status(404).json({ message: "Food item not found" });

    const recommended = await Menu.find({
      category: currentFood.category,
      _id: { $ne: currentFood._id },
    }).limit(4);

    res.status(200).json(recommended);
  } catch (err) {
    console.error("❌ Error fetching recommendations:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

app.delete("/menu/:id", async (req, res) => {
  try {
    const deletedItem = await Menu.findByIdAndDelete(req.params.id);
    if (!deletedItem)
      return res.status(404).json({ message: "Menu item not found" });

    res.status(200).json({ message: "Menu item deleted successfully" });
  } catch (err) {
    console.error("❌ Error deleting menu item:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ------------------- Order Routes -------------------
app.post("/order", async (req, res) => {
  try {
    const { userName, foodId, foodName, quantity, pricePerItem, paymentMethod } =
      req.body;

    if (!userName || !foodId || !foodName || !quantity || !pricePerItem || !paymentMethod)
      return res.status(400).json({ message: "Missing required fields" });

    const totalPrice = pricePerItem * quantity;

    const newOrder = new Order({
      userName,
      foodId,
      foodName,
      quantity,
      pricePerItem,
      totalPrice,
      paymentMethod,
      paymentStatus: "Success",
    });

    await newOrder.save();
    res.status(201).json({ message: "Order placed successfully", order: newOrder });
  } catch (error) {
    console.error("❌ Error placing order:", error);
    res.status(500).json({ message: "Failed to place order" });
  }
});

app.get("/orders/:userName", async (req, res) => {
  try {
    const userOrders = await Order.find({ userName: req.params.userName });
    if (!userOrders || userOrders.length === 0)
      return res.status(404).json({ message: "No orders found for this user" });
    res.status(200).json(userOrders);
  } catch (err) {
    console.error("❌ Error fetching user orders:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ------------------- Start Server -------------------
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
