import { neon } from '@neondatabase/serverless';
import fs from 'fs';

// Read .env.local
let databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl && fs.existsSync('.env.local')) {
  const envContent = fs.readFileSync('.env.local', 'utf-8');
  const match = envContent.match(/DATABASE_URL="([^"]+)"/);
  if (match) databaseUrl = match[1];
}

if (!databaseUrl) {
  console.error('No DATABASE_URL found in environment or .env.local');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function setupMaterials() {
  console.log('Setting up Neon Postgres wood_materials table...');

  await sql`
    CREATE TABLE IF NOT EXISTS wood_materials (
      id VARCHAR(128) PRIMARY KEY,
      category VARCHAR(32) NOT NULL,
      name TEXT NOT NULL,
      spec TEXT DEFAULT '',
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      status VARCHAR(32) DEFAULT 'Active',
      show_in_hero BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;
  await sql`ALTER TABLE wood_materials ADD COLUMN IF NOT EXISTS image TEXT DEFAULT '';`;
  console.log('✓ wood_materials table created/verified in Neon Postgres');

  const countRes = await sql`SELECT COUNT(*)::int as count FROM wood_materials`;
  console.log(`Current wood_materials in Neon: ${countRes[0].count}`);

  const { DEFAULT_MATERIALS } = await import('../src/data/materials.js');
  for (let i = 0; i < DEFAULT_MATERIALS.length; i++) {
    const m = DEFAULT_MATERIALS[i];
    const createdAt = new Date(Date.now() - (DEFAULT_MATERIALS.length - i) * 60 * 60 * 1000);
    await sql`
      INSERT INTO wood_materials (
        id, category, name, spec, description, image, status, show_in_hero, created_at
      ) VALUES (
        ${m.id},
        ${m.category},
        ${m.name},
        ${m.spec || ''},
        ${m.description || ''},
        ${m.image || ''},
        ${m.status || 'Active'},
        ${m.showInHero !== false},
        ${createdAt}
      ) ON CONFLICT (id) DO UPDATE SET
        image = COALESCE(NULLIF(wood_materials.image, ''), EXCLUDED.image);
    `;
  }
  console.log('✓ Verified default materials in Neon Postgres!');

  const rows = await sql`SELECT id, category, name, status, show_in_hero FROM wood_materials ORDER BY created_at ASC`;
  console.log('Wood materials in Neon:', rows);
}

setupMaterials().catch(err => {
  console.error('Setup failed:', err);
  process.exit(1);
});
