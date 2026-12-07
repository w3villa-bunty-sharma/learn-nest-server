
const express = require("express");
const router = express.Router();

const authMiddleware = require("../../middleware/authMiddleware");

const {
  getMyTestSeries,
  startTest,
  getTestQuestions,
  saveTestAnswer,
  submitTest,
  getTestResult,
  getSavedAnswers,
} = require("../../controller/userController/testSeriesController");

// Get test series assigned to the student's current plan
router.get("/my-test-series", authMiddleware, getMyTestSeries);

// Start a test
router.post("/start/:testSeriesId", authMiddleware, startTest);

// Get questions for an active test attempt
router.get("/attempt/:attemptId/questions", authMiddleware, getTestQuestions);

// Save or update an answer
router.put(
  "/attempt/:attemptId/answer",
  authMiddleware,
  saveTestAnswer
);

// Submit a test
router.post(
  "/attempt/:attemptId/submit",
  authMiddleware,
  submitTest
);

// Get submitted test result
router.get("/attempt/:attemptId/result", authMiddleware, getTestResult);

router.get(
  "/attempt/:attemptId/saved-answers",
  authMiddleware,
  getSavedAnswers
);

module.exports = router;
