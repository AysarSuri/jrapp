import "../server/load-env";
import pg from "pg";

async function main() {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS code text;
    `);
    await pool.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS dinar_per_dollar numeric NOT NULL DEFAULT 0;
    `);
    await pool.query(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS material_type text NOT NULL DEFAULT '';
    `);
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS products_code_unique
      ON products (code)
      WHERE code IS NOT NULL;
    `);
    await pool.query(`
      UPDATE products
      SET code = id::text
      WHERE code IS NULL OR btrim(code) = '';
    `);
    const r = await pool.query(`
      SELECT COUNT(*)::int AS count,
             MIN(code) AS min_code,
             MAX(code) AS max_code
      FROM products
    `);
    console.log("PRODUCT_CODES", JSON.stringify(r.rows[0]));
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("MIGRATE_FAILED:", err.message);
  process.exitCode = 1;
});
