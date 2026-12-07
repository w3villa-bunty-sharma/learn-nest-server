const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getAllCourses = require("../../controller/adminController/getAllCourses");
const createCourse = require("../../controller/adminController/createCourse");
const updateCourse = require("../../controller/adminController/updateCourse");
const deactivateCourse = require("../../controller/adminController/deactivateCourse");
const activateCourse = require("../../controller/adminController/activateCourse");
const { getCourseImageSignature } = require("../../controller/userController/courseImageController");

router.get("/courses", authMiddleware, adminMiddleware, getAllCourses);
router.get("/courses/image-signature", authMiddleware, adminMiddleware, getCourseImageSignature);
router.post("/courses", authMiddleware, adminMiddleware, createCourse);
router.put("/courses/:id", authMiddleware, adminMiddleware, updateCourse);
router.delete("/courses/:id", authMiddleware, adminMiddleware, deactivateCourse);
router.patch("/courses/:id/activate", authMiddleware, adminMiddleware, activateCourse);
module.exports = router;
