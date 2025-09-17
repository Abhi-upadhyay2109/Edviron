require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");

const authRoutes = require("./routes/authRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const webhookRoutes = require("./routes/webhookRoutes");

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

const PORT = process.env.PORT || 8000;

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log("MongoDB connected"))
.catch(err => {
  console.error("MongoDB connection error:", err);
  process.exit(1);
});

// routes
app.use("/auth", authRoutes);
app.use("/payment", paymentRoutes);
app.use("/transactions", transactionRoutes);
app.use("/webhook", webhookRoutes);

app.get("/", (req, res) => res.send("School Payments Backend is running"));

app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`));