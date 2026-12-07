const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getAllEnrollments = require("../../controller/adminController/getAllEnrollments");

router.get("/enrollments", authMiddleware, adminMiddleware, getAllEnrollments);
module.exports = router;
