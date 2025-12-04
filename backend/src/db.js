const { Pool } = require("pg");

const pool = new Pool({
  user: process.env.DB_USER || "postgres",
  host: process.env.DB_HOST || "localhost",
  database: process.env.DB_NAME || "ecp_readiness",
  password: process.env.DB_PASS || "2211109",
  port: process.env.DB_PORT || 5432,
});

// Allow calling db.query(...) in controllers
const query = (text, params) => pool.query(text, params);

module.exports = {
  query,
  pool
};
