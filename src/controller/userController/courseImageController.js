
const cloudinary = require("../../config/cloudinary");

// Generate secure signature for course image upload
const getCourseImageSignature = (req, res) => {
  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "learnnest/course-images";

    const paramsToSign = {
      folder,
      timestamp,
    };

    const cloudinaryConfig = cloudinary.config();

    const signature = cloudinary.utils.api_sign_request(
      paramsToSign,
      cloudinaryConfig.api_secret,
    );

    return res.json({
      success: true,
      signature,
      timestamp,
      folder,
      apiKey: cloudinaryConfig.api_key,
      cloudName: cloudinaryConfig.cloud_name,
    });
  } catch (error) {
    console.error("Course image signature error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not prepare course image upload.",
    });
  }
};

module.exports = { getCourseImageSignature };
