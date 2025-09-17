const mongoose = require("mongoose");

const orderStatusSchema = new mongoose.Schema({
  collect_id: { type: String, required: true, index: true }, // store collect/transaction id string
  order_ref: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
  order_amount: Number,
  transaction_amount: Number,
  payment_mode: String,
  payment_details: String,
  bank_reference: String,
  payment_message: Object,
  status: String,
  error_message: String,
  payment_time: { type: Date, default: Date.now },
  gateway: String,
  updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("OrderStatus", orderStatusSchema);