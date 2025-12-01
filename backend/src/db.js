const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "ecp_readiness",
  password: process.env.DB_PASS || "your_password",
  port: process.env.DB_PORT || 5432,
});

module.exports = pool;
