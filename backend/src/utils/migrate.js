const pool = require('../config/database');

const migrations = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) DEFAULT 'engineer' CHECK (role IN ('admin', 'engineer', 'contractor', 'viewer')),
  company VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(500) NOT NULL,
  description TEXT,
  location VARCHAR(500),
  road_length_km DECIMAL(10,3),
  road_width_m DECIMAL(10,3),
  number_of_lanes INTEGER DEFAULT 2,
  road_type VARCHAR(50) CHECK (road_type IN ('asphalt', 'concrete', 'gravel')),
  traffic_category VARCHAR(50) CHECK (traffic_category IN ('light', 'medium', 'heavy')),
  status VARCHAR(50) DEFAULT 'planning' CHECK (status IN ('planning', 'active', 'completed', 'on_hold')),
  total_cost DECIMAL(15,2) DEFAULT 0,
  material_cost DECIMAL(15,2) DEFAULT 0,
  labor_cost DECIMAL(15,2) DEFAULT 0,
  equipment_cost DECIMAL(15,2) DEFAULT 0,
  contingency_cost DECIMAL(15,2) DEFAULT 0,
  start_date DATE,
  end_date DATE,
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  contact_person VARCHAR(255),
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  city VARCHAR(100),
  rating DECIMAL(3,2) DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Material types
CREATE TABLE IF NOT EXISTS material_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL UNIQUE,
  category VARCHAR(100),
  unit VARCHAR(50) NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Materials (with prices per supplier)
CREATE TABLE IF NOT EXISTS materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_type_id UUID REFERENCES material_types(id),
  supplier_id UUID REFERENCES suppliers(id),
  unit_price DECIMAL(12,2) NOT NULL,
  quality_grade VARCHAR(50) CHECK (quality_grade IN ('economy', 'standard', 'premium', 'certified')),
  quality_score INTEGER DEFAULT 3 CHECK (quality_score >= 1 AND quality_score <= 5),
  quantity_available DECIMAL(15,3),
  lead_time_days INTEGER,
  notes TEXT,
  is_active BOOLEAN DEFAULT true,
  recorded_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Material price history
CREATE TABLE IF NOT EXISTS material_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  material_type_id UUID REFERENCES material_types(id),
  supplier_id UUID REFERENCES suppliers(id),
  unit_price DECIMAL(12,2) NOT NULL,
  recorded_date DATE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project materials (used in a project)
CREATE TABLE IF NOT EXISTS project_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  material_id UUID REFERENCES materials(id),
  quantity DECIMAL(15,3) NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  total_cost DECIMAL(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contractors table
CREATE TABLE IF NOT EXISTS contractors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  company VARCHAR(255),
  license_number VARCHAR(100),
  specialization VARCHAR(255),
  phone VARCHAR(50),
  email VARCHAR(255),
  address TEXT,
  years_experience INTEGER DEFAULT 0,
  quality_score DECIMAL(3,2) DEFAULT 3.0 CHECK (quality_score >= 1 AND quality_score <= 5),
  past_projects_count INTEGER DEFAULT 0,
  is_certified BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Contractor quotes
CREATE TABLE IF NOT EXISTS contractor_quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  contractor_id UUID REFERENCES contractors(id),
  total_quote DECIMAL(15,2) NOT NULL,
  labor_cost DECIMAL(15,2),
  equipment_cost DECIMAL(15,2),
  overhead_cost DECIMAL(15,2),
  completion_days INTEGER,
  warranty_years INTEGER DEFAULT 1,
  notes TEXT,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Equipment table
CREATE TABLE IF NOT EXISTS equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  daily_rate DECIMAL(10,2),
  hourly_rate DECIMAL(10,2),
  fuel_consumption_lph DECIMAL(8,3),
  supplier_id UUID REFERENCES suppliers(id),
  is_available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project equipment usage
CREATE TABLE IF NOT EXISTS project_equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  equipment_id UUID REFERENCES equipment(id),
  days_required DECIMAL(8,2),
  hourly_rate DECIMAL(10,2),
  total_cost DECIMAL(12,2),
  fuel_cost DECIMAL(12,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI predictions / cost estimates history
CREATE TABLE IF NOT EXISTS cost_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  road_length_km DECIMAL(10,3),
  road_width_m DECIMAL(10,3),
  road_type VARCHAR(50),
  traffic_category VARCHAR(50),
  predicted_material_cost DECIMAL(15,2),
  predicted_labor_cost DECIMAL(15,2),
  predicted_equipment_cost DECIMAL(15,2),
  predicted_total DECIMAL(15,2),
  actual_total DECIMAL(15,2),
  confidence_score DECIMAL(5,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Risk assessments
CREATE TABLE IF NOT EXISTS risk_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  risk_type VARCHAR(100),
  description TEXT,
  probability VARCHAR(50) CHECK (probability IN ('low', 'medium', 'high')),
  impact VARCHAR(50) CHECK (impact IN ('low', 'medium', 'high')),
  mitigation TEXT,
  contingency_cost DECIMAL(12,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reports
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  report_type VARCHAR(100),
  title VARCHAR(500),
  generated_by UUID REFERENCES users(id),
  file_path VARCHAR(500),
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_materials_type ON materials(material_type_id);
CREATE INDEX IF NOT EXISTS idx_materials_supplier ON materials(supplier_id);
CREATE INDEX IF NOT EXISTS idx_price_history_type ON material_price_history(material_type_id);
CREATE INDEX IF NOT EXISTS idx_price_history_date ON material_price_history(recorded_date);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_contractor_quotes_project ON contractor_quotes(project_id);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
DO $$ BEGIN
  CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER update_materials_updated_at BEFORE UPDATE ON materials FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
`;

async function migrate() {
  const client = await pool.connect();
  try {
    console.log('Running migrations...');
    await client.query(migrations);
    console.log('✅ Migrations completed successfully');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  migrate().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = { migrate };
