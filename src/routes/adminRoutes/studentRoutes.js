const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getAllStudents = require("../../controller/adminController/getAllStudents");
const getStudentsWithPagination = require("../../controller/adminController/getStudentsWithPagination");
const getStudentById = require("../../controller/adminController/getStudentById");
const updateStudentStatus = require("../../controller/adminController/updateStudentStatus");

router.get("/students", authMiddleware, adminMiddleware, getAllStudents);
router.get("/students/pagination", authMiddleware, adminMiddleware, getStudentsWithPagination);
router.get("/students/:id", authMiddleware, adminMiddleware, getStudentById);
router.patch("/students/:id/status", authMiddleware, adminMiddleware, updateStudentStatus);
module.exports = router;
