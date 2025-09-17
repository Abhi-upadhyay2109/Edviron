const express = require("express");
const router = express.Router();
const { getTransactions, getTransactionsBySchool, getTransactionStatus } = require("../controllers/transactionController");
const { protect } = require("../middleware/authMiddleware");

// protect these routes in production; for demo we can allow public
router.get("/", protect, getTransactions);
router.get("/school/:schoolId", protect, getTransactionsBySchool);
router.get("/status/:custom_order_id", protect, getTransactionStatus);

module.exports = router;