const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  custom_order_id: { type: String, unique: true, required: true },
  school_id: { type: String, required: true, index: true },
  school_name: { type: String },   // ✅ add school_name directly
  trustee_id: String,
  student_info: {
    name: String,
    id: String,
    email: String,
    phone_number: String,
    school_name: String
  },
  gateway_name: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Order", orderSchema)