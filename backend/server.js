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
app.use("/api", require("./src/routes/education.routes"));
app.use("/api", require("./src/routes/eligibility.routes"));
app.use("/api", require("./src/routes/training.routes"));
app.use("/api", require("./src/routes/experience.routes"));
app.use("/api", require("./src/routes/announcements.routes"));
app.use("/api", require("./src/routes/announcementapplications.routes"));
app.use("/api", require("./src/routes/positions.routes"));
app.use("/api/readiness", require("./src/routes/readiness.routes"));
app.use(
  "/api/document-assignments",
  require("./src/routes/documentassignments.routes")
);
app.use(
  "/api/document-action-logs",
  require("./src/routes/documentactionlogs.routes")
);
app.use("/api/achievements", require("./src/routes/achievement.routes"));
app.use("/api/ier", require("./src/routes/ier.routes"));
app.use("/api/announcements", require("./src/routes/announcement.routes"));

// New IPCRF route
app.use("/api/ipcrf", require("./src/routes/ipcrf.routes"));
app.use("/api/readiness", require("./src/routes/readiness.routes"));

const adminRoutes = require("./src/routes/admin.routes");
app.use("/api/admin", adminRoutes);

const usersRoutes = require("./src/routes/users.routes");
app.use("/api/users", usersRoutes);


app.listen(process.env.PORT, () => {
  console.log(`Server running on port ${process.env.PORT}`);
});
