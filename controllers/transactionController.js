const Order = require("../models/Order");
const OrderStatus = require("../models/OrderStatus");
const mongoose = require("mongoose");

// GET /transactions  (with pagination & sorting)
exports.getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sortField = req.query.sort || "payment_time";
    const order = req.query.order === "asc" ? 1 : -1;
    const skip = (page - 1) * limit;

    const pipeline = [
      {
        $lookup: {
          from: "orderstatuses",
          localField: "_id",
          foreignField: "order_ref",
          as: "statuses",
        },
      },
      { $unwind: { path: "$statuses", preserveNullAndEmptyArrays: true } },

      {
        $project: {
          collect_id: "$statuses.collect_id",
          student_name: "$student_info.name",
          phone_number: "$student_info.phone_number",
          school_id: "$school_id",
          school_name: "$student_info.school_name",   // ✅ ab schema se aa jayega
          gateway: "$statuses.gateway",
          order_amount: "$statuses.order_amount",
          transaction_amount: "$statuses.transaction_amount",
          payment_mode: "$statuses.payment_message",
          status: "$statuses.status",
          custom_order_id: "$custom_order_id",
          payment_time: "$statuses.payment_time",
        },
      },
      { $sort: { [sortField]: order } },
      { $skip: skip },
      { $limit: limit },
    ];

    const data = await Order.aggregate(pipeline);
    const total = await Order.countDocuments();

    res.json({ page, limit, total, data });
  } catch (err) {
    console.error("getTransactions:", err);
    res.status(500).json({
      message: "Failed to fetch transactions",
      error: err.message,
    });
  }
};
  
exports.getTransactionsBySchool = async (req, res) => {
  try {
    const { schoolId } = req.params;
    const orders = await Order.aggregate([
      { $match: { school_id: schoolId } },
      {
        $lookup: {
          from: "orderstatuses",
          localField: "_id",
          foreignField: "order_ref",
          as: "statuses"
        }
      },
      { $unwind: { path: "$statuses", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          collect_id: "$statuses.collect_id",
          school_id: "$school_id",
          gateway: "$statuses.gateway",
          order_amount: "$statuses.order_amount",
          transaction_amount: "$statuses.transaction_amount",
          status: "$statuses.status",
          custom_order_id: "$custom_order_id",
          payment_time: "$statuses.payment_time"
        }
      }
    ]);
    res.json({ data: orders });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
};

exports.getTransactionStatus = async (req, res) => {
  try {
    const { custom_order_id } = req.params;
    const order = await Order.findOne({ custom_order_id });
    if (!order) return res.status(404).json({ message: "Order not found" });

    const status = await OrderStatus.findOne({ order_ref: order._id });
    res.json({ custom_order_id, status });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch status", error: err.message });
  }
};