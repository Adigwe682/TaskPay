const errorHandler = (err, req, res, next) => {
  console.error("TaskPay error:", err.message);

  // Malformed JSON body from client
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ success: false, message: "Invalid JSON in request body" });
  }
  if (err.status === 400) {
    return res.status(400).json({ success: false, message: err.message || "Bad request" });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({ success: false, message: "File upload failed: " + err.message });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, message: Object.values(err.errors).map((e) => e.message).join(", ") });
  }
  if (err.code === 11000) {
    return res.status(409).json({ success: false, message: "Duplicate value provided" });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, message: "Invalid identifier" });
  }

  res.status(500).json({ success: false, message: "Something went wrong, please try again" });
};

export default errorHandler;
