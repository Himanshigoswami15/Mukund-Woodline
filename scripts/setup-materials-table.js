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
      status VARCHAR(32) DEFAULT 'Active',
      show_in_hero BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `;
  console.log('✓ wood_materials table created/verified in Neon Postgres');

  const countRes = await sql`SELECT COUNT(*)::int as count FROM wood_materials`;
  console.log(`Current wood_materials in Neon: ${countRes[0].count}`);

  if (countRes[0].count === 0) {
    console.log('Seeding default timber materials into Neon...');
    const { DEFAULT_MATERIALS } = await import('../src/data/materials.js');

    for (const m of DEFAULT_MATERIALS) {
      await sql`
        INSERT INTO wood_materials (
          id, category, name, spec, description, status, show_in_hero
        ) VALUES (
          ${m.id},
          ${m.category},
          ${m.name},
          ${m.spec || ''},
          ${m.description || ''},
          ${m.status || 'Active'},
          ${m.showInHero !== false}
        ) ON CONFLICT (id) DO NOTHING;
      `;
    }
    console.log(`✓ Seeded ${DEFAULT_MATERIALS.length} default materials to Neon Postgres!`);
  }

  const rows = await sql`SELECT id, category, name, status, show_in_hero FROM wood_materials ORDER BY created_at ASC`;
  console.log('Wood materials in Neon:', rows);
}

setupMaterials().catch(err => {
  console.error('Setup failed:', err);
  process.exit(1);
});
