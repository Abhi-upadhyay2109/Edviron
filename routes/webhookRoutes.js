const express = require("express");
const router = express.Router();
const { webhookHandler } = require("../controllers/webhookController");

router.post("/", webhookHandler);

module.exports = router;