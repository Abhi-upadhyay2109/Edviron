// routes/paymentRoutes.js
const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const { createCollectRequest, checkCollectStatus,paymentWebhook ,getPaymentStatus} = require("../controllers/paymentController");

router.post("/create-collect-request", protect, createCollectRequest);
router.get("/collect-request/:collect_request_id", protect, checkCollectStatus);
router.post("/webhook", paymentWebhook);
router.get("/payment/status/:collect_request_id", getPaymentStatus);

module.exports = router;
