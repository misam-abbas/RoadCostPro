const pool = require('../config/database');
const bcrypt = require('bcryptjs');

async function seed() {
  const client = await pool.connect();
  try {
    console.log('Seeding database...');
    await client.query('BEGIN');

    // Users
    const passwordHash = await bcrypt.hash('Admin@123', 10);
    await client.query(`
      INSERT INTO users (name, email, password_hash, role, company) VALUES
      ('Admin User', 'admin@roadcost.com', $1, 'admin', 'Road Cost Systems'),
      ('Ahmed Khan', 'ahmed@civileng.com', $1, 'engineer', 'Civil Engineering Ltd'),
      ('Sara Malik', 'sara@constructpk.com', $1, 'contractor', 'Construct Pakistan')
      ON CONFLICT (email) DO NOTHING
    `, [passwordHash]);

    // Material types
    await client.query(`
      INSERT INTO material_types (name, category, unit, description) VALUES
      ('Asphalt (Hot Mix)', 'Pavement', 'ton', 'Hot mix asphalt for road surfacing'),
      ('Aggregate (Crushed Stone)', 'Base', 'ton', 'Crushed stone for base course'),
      ('Portland Cement', 'Binding', 'bag (50kg)', 'OPC cement for concrete roads'),
      ('Sand (Fine)', 'Fill', 'cubic meter', 'Fine sand for construction'),
      ('Gravel (Coarse)', 'Aggregate', 'ton', 'Coarse gravel for sub-base'),
      ('Steel Rebar (12mm)', 'Reinforcement', 'ton', '12mm deformed steel bars'),
      ('Diesel Fuel', 'Fuel', 'liter', 'Diesel for equipment operation'),
      ('Bitumen (60/70)', 'Binder', 'ton', 'Bitumen for asphalt binding'),
      ('Geotextile Fabric', 'Geosynthetic', 'sq meter', 'Separation and reinforcement fabric'),
      ('Pipe Culvert (600mm)', 'Drainage', 'meter', 'RCC pipe culvert for drainage')
      ON CONFLICT (name) DO NOTHING
    `);

    // Suppliers
    const suppResult = await client.query(`
      INSERT INTO suppliers (name, contact_person, phone, email, city, rating) VALUES
      ('NLC Materials', 'Col. Tariq', '+92-51-9260300', 'procurement@nlc.com.pk', 'Rawalpindi', 4.5),
      ('FWO Supplies', 'Brig. Asif', '+92-51-5788000', 'supply@fwo.com.pk', 'Lahore', 4.2),
      ('Attock Cement', 'Zafar Ahmed', '+92-51-2271234', 'sales@attock.com', 'Rawalpindi', 4.7),
      ('Pioneer Cement', 'Imran Butt', '+92-42-3578000', 'info@pioneercement.com', 'Lahore', 4.3),
      ('Lucky Core Industries', 'Kamran Ali', '+92-21-3569000', 'sales@luckycore.com', 'Karachi', 4.6),
      ('PARCO (Fuel)', 'Tariq Mehmood', '+92-21-3599000', 'info@parco.com.pk', 'Karachi', 4.4),
      ('Steel Corp Pakistan', 'Nadeem Shah', '+92-42-3522000', 'sales@steelcorp.pk', 'Lahore', 4.1),
      ('PakAgg Ltd', 'Wasim Akram', '+92-51-2871234', 'orders@pakagg.pk', 'Islamabad', 3.9)
      ON CONFLICT DO NOTHING
      RETURNING id, name
    `);

    const suppliers = suppResult.rows;
    const suppMap = {};
    suppliers.forEach(s => { suppMap[s.name] = s.id; });

    // Get material type IDs
    const matTypesResult = await client.query('SELECT id, name FROM material_types');
    const matTypes = {};
    matTypesResult.rows.forEach(m => { matTypes[m.name] = m.id; });

    // Materials with prices
    const materialData = [
      { type: 'Asphalt (Hot Mix)', supplier: 'NLC Materials', price: 12500, grade: 'standard', score: 4 },
      { type: 'Asphalt (Hot Mix)', supplier: 'FWO Supplies', price: 11800, grade: 'standard', score: 4 },
      { type: 'Aggregate (Crushed Stone)', supplier: 'PakAgg Ltd', price: 2200, grade: 'standard', score: 3 },
      { type: 'Aggregate (Crushed Stone)', supplier: 'NLC Materials', price: 2500, grade: 'premium', score: 5 },
      { type: 'Portland Cement', supplier: 'Attock Cement', price: 1150, grade: 'certified', score: 5 },
      { type: 'Portland Cement', supplier: 'Pioneer Cement', price: 1050, grade: 'standard', score: 4 },
      { type: 'Portland Cement', supplier: 'Lucky Core Industries', price: 1100, grade: 'premium', score: 5 },
      { type: 'Sand (Fine)', supplier: 'PakAgg Ltd', price: 1800, grade: 'standard', score: 3 },
      { type: 'Gravel (Coarse)', supplier: 'PakAgg Ltd', price: 1950, grade: 'standard', score: 3 },
      { type: 'Gravel (Coarse)', supplier: 'NLC Materials', price: 2200, grade: 'premium', score: 4 },
      { type: 'Steel Rebar (12mm)', supplier: 'Steel Corp Pakistan', price: 245000, grade: 'certified', score: 5 },
      { type: 'Diesel Fuel', supplier: 'PARCO (Fuel)', price: 283, grade: 'standard', score: 5 },
      { type: 'Bitumen (60/70)', supplier: 'NLC Materials', price: 185000, grade: 'certified', score: 5 },
      { type: 'Bitumen (60/70)', supplier: 'FWO Supplies', price: 175000, grade: 'standard', score: 4 },
    ];

    for (const m of materialData) {
      if (matTypes[m.type] && suppMap[m.supplier]) {
        await client.query(`
          INSERT INTO materials (material_type_id, supplier_id, unit_price, quality_grade, quality_score, quantity_available)
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT DO NOTHING
        `, [matTypes[m.type], suppMap[m.supplier], m.price, m.grade, m.score, Math.floor(Math.random() * 5000) + 500]);
      }
    }

    // Price history for last 12 months
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      months.push(d.toISOString().split('T')[0]);
    }

    const asphaltId = matTypes['Asphalt (Hot Mix)'];
    const cementId = matTypes['Portland Cement'];
    const steelId = matTypes['Steel Rebar (12mm)'];
    const fuelId = matTypes['Diesel Fuel'];
    const nlcId = suppMap['NLC Materials'];
    const attockId = suppMap['Attock Cement'];
    const steelCorpId = suppMap['Steel Corp Pakistan'];
    const parcoId = suppMap['PARCO (Fuel)'];

    const basePrices = { asphalt: 11000, cement: 980, steel: 220000, fuel: 250 };

    for (const month of months) {
      const fluctuation = () => (Math.random() - 0.4) * 0.08;
      await client.query(`
        INSERT INTO material_price_history (material_type_id, supplier_id, unit_price, recorded_date) VALUES
        ($1, $2, $3, $4), ($5, $6, $7, $8), ($9, $10, $11, $12), ($13, $14, $15, $16)
        ON CONFLICT DO NOTHING
      `, [
        asphaltId, nlcId, Math.round(basePrices.asphalt * (1 + fluctuation())), month,
        cementId, attockId, Math.round(basePrices.cement * (1 + fluctuation())), month,
        steelId, steelCorpId, Math.round(basePrices.steel * (1 + fluctuation())), month,
        fuelId, parcoId, Math.round(basePrices.fuel * (1 + fluctuation())), month,
      ]);
      basePrices.asphalt *= 1.005;
      basePrices.cement *= 1.003;
      basePrices.steel *= 1.007;
      basePrices.fuel *= 1.004;
    }

    // Contractors
    const contrResult = await client.query(`
      INSERT INTO contractors (name, company, license_number, specialization, phone, years_experience, quality_score, past_projects_count, is_certified) VALUES
      ('Nespak Engineers', 'NESPAK', 'NESPAK-001', 'Highway Construction', '+92-42-9213000', 45, 4.8, 320, true),
      ('FWO Contractors', 'Frontier Works Organization', 'FWO-CON-01', 'Road & Highway', '+92-51-5788001', 60, 4.7, 850, true),
      ('Descon Engineering', 'Descon Ltd', 'PEC-CEA-001', 'Infrastructure', '+92-42-3591000', 30, 4.5, 180, true),
      ('CSCEC Pakistan', 'China State Construction', 'CSCEC-PK-01', 'Major Highways', '+92-51-2873000', 25, 4.6, 95, true),
      ('Habib Construction', 'Habib Group', 'HCL-PEC-012', 'Urban Roads', '+92-21-3551000', 20, 4.1, 67, true),
      ('Skyways Builders', 'Skyways Pvt Ltd', 'SWB-PEC-089', 'Local Roads', '+92-42-3500000', 12, 3.8, 34, false),
      ('Metro Constructors', 'Metro Pvt Ltd', 'MTC-PEC-156', 'Rural Roads', '+92-51-4430000', 15, 3.9, 48, true)
      ON CONFLICT DO NOTHING
      RETURNING id, name
    `);

    // Equipment
    await client.query(`
      INSERT INTO equipment (name, category, daily_rate, hourly_rate, fuel_consumption_lph) VALUES
      ('Asphalt Paver (Wirtgen)', 'Paving', 85000, 12000, 35),
      ('Motor Grader (CAT 140M)', 'Grading', 45000, 6500, 25),
      ('Vibratory Roller (12T)', 'Compaction', 28000, 4000, 18),
      ('Excavator (CAT 320)', 'Earthwork', 55000, 7500, 22),
      ('Dump Truck (20T)', 'Hauling', 18000, 2500, 12),
      ('Concrete Batching Plant', 'Concrete', 120000, 16000, 45),
      ('Concrete Paver', 'Paving', 95000, 13000, 40),
      ('Asphalt Distributor', 'Spraying', 22000, 3200, 15),
      ('Bulldozer (D6)', 'Earthwork', 42000, 6000, 28),
      ('Water Tanker (10000L)', 'Support', 12000, 1800, 10)
      ON CONFLICT DO NOTHING
    `);

    // Sample projects
    const userResult = await client.query("SELECT id FROM users WHERE email = 'ahmed@civileng.com' LIMIT 1");
    const engineerId = userResult.rows[0]?.id;

    if (engineerId) {
      const projResult = await client.query(`
        INSERT INTO projects (name, description, location, road_length_km, road_width_m, number_of_lanes,
          road_type, traffic_category, status, total_cost, material_cost, labor_cost, equipment_cost,
          contingency_cost, start_date, end_date, latitude, longitude, created_by)
        VALUES
        ('Lahore Ring Road Extension', 'Extension of Lahore Ring Road from Thokar to M-2', 'Lahore', 
          28.5, 11.0, 4, 'asphalt', 'heavy', 'active', 
          2850000000, 1710000000, 712500000, 285000000, 142500000,
          '2024-03-01', '2025-12-31', 31.5497, 74.3436, $1),
        ('N-55 Rehabilitation Project', 'Rehabilitation of N-55 highway Karachi-Hyderabad', 'Sindh',
          45.0, 9.0, 2, 'asphalt', 'heavy', 'planning',
          1850000000, 1110000000, 462500000, 185000000, 92500000,
          '2024-06-01', '2025-11-30', 25.1986, 67.5978, $1),
        ('Faisalabad Industrial Road', 'New industrial road connecting M-4 to industrial estate', 'Faisalabad',
          12.0, 10.0, 2, 'concrete', 'heavy', 'planning',
          580000000, 348000000, 145000000, 58000000, 29000000,
          '2024-08-01', '2025-06-30', 31.4181, 72.9981, $1),
        ('Peshawar Urban Roads Package', 'Urban road improvement Saddar to University', 'Peshawar',
          8.5, 8.0, 2, 'asphalt', 'medium', 'active',
          320000000, 192000000, 80000000, 32000000, 16000000,
          '2024-02-01', '2024-12-31', 34.0151, 71.5249, $1),
        ('Gwadar Port Access Road', 'Access road to new Gwadar port terminal', 'Gwadar',
          15.0, 9.0, 2, 'asphalt', 'medium', 'completed',
          725000000, 435000000, 181250000, 72500000, 36250000,
          '2023-01-01', '2024-02-28', 25.1264, 62.3225, $1)
        ON CONFLICT DO NOTHING
        RETURNING id
      `, [engineerId]);

      // Add contractor quotes for first project
      if (projResult.rows.length > 0 && contrResult.rows.length > 0) {
        const projectId = projResult.rows[0].id;
        for (let i = 0; i < Math.min(contrResult.rows.length, 4); i++) {
          const baseQuote = 2850000000 * (0.9 + Math.random() * 0.25);
          await client.query(`
            INSERT INTO contractor_quotes (project_id, contractor_id, total_quote, labor_cost, equipment_cost, completion_days, warranty_years, status)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
            ON CONFLICT DO NOTHING
          `, [
            projectId, contrResult.rows[i].id, Math.round(baseQuote),
            Math.round(baseQuote * 0.28), Math.round(baseQuote * 0.15),
            730 + Math.floor(Math.random() * 180), 2 + Math.floor(Math.random() * 3),
            i === 0 ? 'accepted' : 'pending'
          ]);
        }

        // Risk assessments
        await client.query(`
          INSERT INTO risk_assessments (project_id, risk_type, description, probability, impact, mitigation, contingency_cost)
          VALUES
          ($1, 'Weather Delay', 'Monsoon season may cause work stoppages', 'high', 'medium', 'Schedule critical work outside monsoon season, prepare drainage', 25000000),
          ($1, 'Material Price Escalation', 'Bitumen and steel prices may increase 15-20%', 'medium', 'high', 'Lock in prices with suppliers early, include escalation clause', 42000000),
          ($1, 'Utility Conflicts', 'Underground utilities may require relocation', 'medium', 'medium', 'Conduct detailed utility survey before construction', 18000000),
          ($1, 'Labor Shortage', 'Skilled labor availability during peak season', 'low', 'medium', 'Pre-arrange labor contracts, use mechanized equipment', 12000000)
          ON CONFLICT DO NOTHING
        `, [projectId]);
      }
    }

    await client.query('COMMIT');
    console.log('✅ Database seeded successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Seeding failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seed().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { seed };
