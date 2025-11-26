require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Import routes
const authRoutes = require("./src/routes/auth.routes");
app.use("/api/auth", authRoutes);

const protectedRoutes = require("./src/routes/protected.routes");
app.use("/api/protected", protectedRoutes);


// Start server
app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
