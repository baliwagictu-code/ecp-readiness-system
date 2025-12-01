require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ROUTES
app.use("/api/auth", require("./src/routes/auth.routes"));
app.use("/api/protected", require("./src/routes/protected.routes"));
app.use("/api", require("./src/routes/teacherdocs.routes"));
app.use("/api", require("./src/routes/documenttypes.routes"));

// New IPCRF route
app.use("/api/ipcrf", require("./src/routes/ipcrf.routes"));

app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
