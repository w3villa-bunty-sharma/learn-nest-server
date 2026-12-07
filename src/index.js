
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");


const { pool, connectDB } = require("./config/db");

const authRoutes = require("./routes/userRoutes/authRoutes");
const adminDashboardRoutes = require("./routes/adminRoutes/dashboardRoutes");
const adminStudentRoutes = require("./routes/adminRoutes/studentRoutes");
const adminCourseRoutes = require("./routes/adminRoutes/courseRoutes");
const adminEnrollmentRoutes = require("./routes/adminRoutes/enrollmentRoutes");
const adminSubscriptionPlanRoutes = require("./routes/adminRoutes/subscriptionPlanRoutes");
const adminTestSeriesRoutes = require("./routes/adminRoutes/testSeriesRoutes");
const profileRoutes = require("./routes/userRoutes/profileRoutes");
const locationRoutes = require("./routes/userRoutes/locationRoutes");
const courseRoutes = require("./routes/userRoutes/courseRoutes");
const paymentRoutes = require("./routes/userRoutes/paymentRoutes");
const subscriptionRoutes = require("./routes/userRoutes/subscriptionRoutes");
const testSeriesRoutes = require("./routes/userRoutes/testSeriesRoutes");
const { handleRazorpayWebhook } = require("./controller/userController/paymentController");

const passport = require("./config/passport");

const app = express();

app.use(helmet());

const configuredOrigins = [
  process.env.CLIENT_URL,
  ...(process.env.CORS_ORIGINS || "").split(","),
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
].filter((origin) => typeof origin === "string" && origin.trim())
  .map((origin) => origin.trim().replace(/\/$/, ""));

const corsOptions = {
  origin: configuredOrigins,
  credentials: true,
};



app.use(cors(corsOptions));


app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  handleRazorpayWebhook,
);


app.use(express.json());
app.use(cookieParser());
app.use(passport.initialize());
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminDashboardRoutes);
app.use("/api/admin", adminStudentRoutes);
app.use("/api/admin", adminCourseRoutes);
app.use("/api/admin", adminEnrollmentRoutes);
app.use("/api/admin", adminSubscriptionPlanRoutes);
app.use("/api/admin", adminTestSeriesRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/subscription", subscriptionRoutes);
app.use("/api/test-series", testSeriesRoutes);


app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Learn-nest API is running",
  });
});






const PORT = Number(process.env.PORT) || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
