const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const {getCourseImageSignature} = require("../controller/courseImageController");

const {
  getDashboardStats,
  getAllStudents,
  getStudentById,
  updateStudentStatus,
  getAllCourses,
  createCourse,
  updateCourse,
  deactivateCourse,
  activateCourse,
  getAllEnrollments,
} = require("../controller/adminController");

// Dashboard statistics
router.get("/dashboard", authMiddleware, adminMiddleware, getDashboardStats);

// Get all students
router.get("/students", authMiddleware, adminMiddleware, getAllStudents);

// Get student details by ID
router.get("/students/:id", authMiddleware, adminMiddleware, getStudentById);

// Get all courses
router.get("/courses", authMiddleware, adminMiddleware, getAllCourses);

// Get all enrollments
router.get("/enrollments", authMiddleware, adminMiddleware, getAllEnrollments);

// Generate Cloudinary signature for course image upload
router.get(
  "/courses/image-signature",
  authMiddleware,
  adminMiddleware,
  getCourseImageSignature,
);

// Create a new course
router.post("/courses", authMiddleware, adminMiddleware, createCourse);

// Activate or deactivate student
router.patch(
  "/students/:id/status",
  authMiddleware,
  adminMiddleware,
  updateStudentStatus,
);

// Update an existing course
router.put(
  "/courses/:id",
  authMiddleware,
  adminMiddleware,
  updateCourse,
);

// Deactivate course (Soft Delete)
router.delete(
  "/courses/:id",
  authMiddleware,
  adminMiddleware,
  deactivateCourse,
);

// Activate course
router.patch(
  "/courses/:id/activate",
  authMiddleware,
  adminMiddleware,
  activateCourse,
);

module.exports = router;
