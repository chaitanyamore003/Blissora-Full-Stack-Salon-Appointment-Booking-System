const express = require("express");
const router = express.Router();

router.get("/", (req, res) => {
  res
    .status(200)
    .json({ success: true, message: "API is working fine", data: {} });
});

module.exports = router;
