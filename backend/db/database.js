const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  user: String(process.env.PG_USER),
  host: String(process.env.PG_HOST),
  database: String(process.env.PG_DATABASE),
  password: String(process.env.PG_PASSWORD),
  port: Number(process.env.PG_PORT),
});

pool.connect()
  .then(() => console.log("✅ DB connected successfully"))
  .catch(err => console.error("❌ Failed to connect to DB:", err));

module.exports = pool;
