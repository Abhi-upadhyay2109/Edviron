const mongoose = require("mongoose");

const webhookLog = new mongoose.Schema({
  payload: {},
  receivedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("WebhookLog", webhookLog);
