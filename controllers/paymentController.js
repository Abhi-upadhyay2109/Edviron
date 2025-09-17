// controllers/paymentController.js
const jwt = require("jsonwebtoken");
const axios = require("axios");
const Order = require("../models/Order");
const OrderStatus = require("../models/OrderStatus");
exports.createCollectRequest = async (req, res) => {
  try {
    const { amount, student_info } = req.body;
    if (!amount) return res.status(400).json({ message: "amount required" });
    

    // 1️⃣ Create local order
    const custom_order_id = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const order = await Order.create({
      custom_order_id,
      school_id: process.env.SCHOOL_ID,
      trustee_id: req.user ? String(req.user._id) : "NA",
      student_info,
      gateway_name: "Edviron"
    });

    // 2️⃣ Prepare payload (⚠️ only one callback_url allowed by Edviron)
    const callbackUrl = `${process.env.FRONTEND_URL}/payment-return?order_id=${custom_order_id}`;

    const payload = {
  school_id: process.env.SCHOOL_ID,
  amount: String(amount),
  callback_url: `${process.env.FRONTEND_URL}/payment-return?order_id=${custom_order_id}`, // ngrok public URL
  
};


    // 3️⃣ Sign payload with PG_KEY
    const sign = jwt.sign(payload, process.env.PG_KEY);

    // 4️⃣ Call Edviron API
    const paymentApiUrl = "https://dev-vanilla.edviron.com/erp/create-collect-request";

    const response = await axios.post(
      paymentApiUrl,
      { ...payload, sign },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.API_KEY}`
        }
      }
    );

    const data = response.data || {};
    const collect_request_id = data.collect_request_id || `collect-${Date.now()}`;

    // 5️⃣ Save status in DB
    await OrderStatus.create({
      collect_id: collect_request_id,
      order_ref: order._id,
      order_amount: Number(amount),
      status: "created",
      gateway: "Edviron",
      payment_message: "collect request created"
    });

    // 6️⃣ Return payment URL to frontend
    return res.json({
      message: "Collect request created",
      collect_request_id,
      payment_url: data.Collect_request_url || data.collect_request_url,
      raw: data
    });

  } catch (err) {
    console.error("createCollectRequest error:", err.response?.data || err.message);
    return res.status(500).json({
      message: "Payment creation failed",
      error: err.response?.data || err.message
    });
  }
};


// controllers/paymentController.js (same file or export separately)
exports.checkCollectStatus = async (req, res) => {
  try {
    const { collect_request_id } = req.params; // from route param
    if (!collect_request_id) return res.status(400).json({ message: "collect_request_id required" });

    // sign payload for status check
    const payload = {
      school_id: process.env.SCHOOL_ID,
      collect_request_id: collect_request_id
    };
    const sign = jwt.sign(payload, process.env.PG_KEY);

    // GET URL
    const url = `https://dev-vanilla.edviron.com/erp/collect-request/${collect_request_id}?school_id=${process.env.SCHOOL_ID}&sign=${encodeURIComponent(sign)}`;

    const response = await axios.get(url, {
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.API_KEY}` }
    });

    // response example: { status: "SUCCESS", amount: 100, details:{...}, jwt: "<token>" }
    const data = response.data || {};

    // update local OrderStatus if needed
    await OrderStatus.findOneAndUpdate(
      { collect_id: collect_request_id },
      {
        status: data.status || "unknown",
        transaction_amount: data.amount || undefined,
        payment_message: JSON.stringify(data.details || {}),
        updatedAt: new Date()
      },
      { upsert: false }
    );

    return res.json({ message: "Checked status", data });
  } catch (err) {
    console.error("checkCollectStatus error:", err.response?.data || err.message);
    return res.status(500).json({ message: "Status check failed", error: err.response?.data || err.message });
  }
};

// new webhook endpoint
exports.paymentWebhook = async (req, res) => {
  try {
    const { collect_request_id, status, amount, details } = req.body;

    await OrderStatus.findOneAndUpdate(
      { collect_id: collect_request_id },
      {
        status: status,
        transaction_amount: amount,
        payment_message: JSON.stringify(details || {}),
        payment_time: new Date()
      },
      { new: true }
    );

    console.log("Webhook updated for", collect_request_id, "status:", status);

    res.json({ message: "Webhook received" });
  } catch (err) {
    console.error("Webhook error:", err.message);
    res.status(500).json({ message: "Webhook failed", error: err.message });
  }
};
exports.getPaymentStatus = async (req, res) => {
  try {
    const { collect_request_id } = req.params;
    const statusDoc = await OrderStatus.findOne({ collect_id: collect_request_id });

    if (!statusDoc) return res.status(404).json({ message: "Not found" });

    // normalize
    let normalized = "pending";
    if (statusDoc.status) {
      const s = statusDoc.status.toLowerCase();
      if (["success", "succeeded"].includes(s)) normalized = "success";
      else if (["fail", "failed", "error"].includes(s)) normalized = "failed";
      else normalized = "pending";
    }

    res.json({
      collect_request_id: statusDoc.collect_id,
      order_amount: statusDoc.order_amount,
      transaction_amount: statusDoc.transaction_amount,
      status: normalized, // normalized lowercase
      raw: statusDoc       // keep raw for debugging
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch", error: err.message });
  }
};
