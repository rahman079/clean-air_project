/**
 * Runs schema.sql then seed.sql against the configured database.
 * Usage: npm run seed
 */
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function run() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true
  });

  const schema = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'schema.sql'), 'utf8');
  const seed = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'seed.sql'), 'utf8');

  console.log('Applying schema...');
  await connection.query(schema);
  console.log('Applying seed data...');
  await connection.query(seed);

  console.log('Done. Database ready.');
  await connection.end();
}

run().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
