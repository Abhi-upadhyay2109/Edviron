// controllers/webhookController.js
const WebhookLog = require("../models/WebhookLog");
const OrderStatus = require("../models/OrderStatus");
const Order = require("../models/Order");

exports.webhookHandler = async (req, res) => {
  try {
    // 1️⃣ Log raw payload for auditing
    await WebhookLog.create({ payload: req.body });

    const { order_info } = req.body;
    if (!order_info || !order_info.order_id) {
      return res.status(400).json({ message: "Invalid webhook payload" });
    }

    const collectId = order_info.order_id; // collect_id/transaction_id
    const paymentTime = order_info.payment_time ? new Date(order_info.payment_time) : new Date();

    // 2️⃣ Prepare update object
    const updateData = {
      order_amount: order_info.order_amount,
      transaction_amount: order_info.transaction_amount,
      gateway: order_info.gateway,
      bank_reference: order_info.bank_reference || "NA",
      status: order_info.status || "success",
      payment_mode: order_info.payment_mode || "NA",
      payment_details: order_info.payemnt_details || order_info.payment_details || "NA",
      payment_message: order_info.Payment_message || order_info.payment_message || "Payment processed",
      payment_time: paymentTime,
      error_message: order_info.error_message || "NA",
      updatedAt: new Date()
    };

    // 3️⃣ Update or create OrderStatus
    const orderStatus = await OrderStatus.findOneAndUpdate(
      { collect_id: collectId },
      updateData,
      { upsert: true, new: true }
    );

    // 4️⃣ Link to Order if custom_order_id is provided
    if (order_info.custom_order_id) {
      const orderDoc = await Order.findOne({ custom_order_id: order_info.custom_order_id });
      if (orderDoc && !orderStatus.order_ref) {
        orderStatus.order_ref = orderDoc._id;
        await orderStatus.save();
      }
    }

    return res.json({ message: "Webhook processed", orderStatus });
  } catch (err) {
    console.error("webhook error:", err);
    return res.status(500).json({ message: "Webhook failed", error: err.message });
  }
};
