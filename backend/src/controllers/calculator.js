const pool = require('../config/database');

// Cost calculation constants
const ROAD_CONSTANTS = {
  asphalt: {
    // Thickness in meters per traffic category
    surfaceThickness: { light: 0.05, medium: 0.07, heavy: 0.10 },
    baseThickness: { light: 0.15, medium: 0.20, heavy: 0.25 },
    subbaseThickness: { light: 0.20, medium: 0.25, heavy: 0.30 },
    // Material usage per m³
    bitumenPerM3Asphalt: 0.065,     // ton of bitumen per m³ of asphalt
    aggregatePerM3Asphalt: 1.4,     // ton of aggregate per m³ of asphalt
    // Labor multipliers
    laborPctOfMaterial: { light: 0.38, medium: 0.42, heavy: 0.48 },
    equipmentPctOfMaterial: { light: 0.18, medium: 0.20, heavy: 0.24 },
    contingencyPct: { light: 0.08, medium: 0.10, heavy: 0.12 },
  },
  concrete: {
    slabThickness: { light: 0.20, medium: 0.25, heavy: 0.30 },
    baseThickness: { light: 0.15, medium: 0.20, heavy: 0.25 },
    cementBagsPerM3: 8.5,           // 50kg bags of cement per m³ concrete
    sandPerM3Concrete: 0.45,        // m³ of sand per m³ concrete
    aggregatePerM3Concrete: 0.85,   // ton of aggregate per m³ concrete
    steelKgPerM3Concrete: 12,       // kg of rebar per m³ concrete (joints)
    laborPctOfMaterial: { light: 0.45, medium: 0.50, heavy: 0.55 },
    equipmentPctOfMaterial: { light: 0.22, medium: 0.25, heavy: 0.28 },
    contingencyPct: { light: 0.10, medium: 0.12, heavy: 0.15 },
  },
  gravel: {
    gravelThickness: { light: 0.15, medium: 0.20, heavy: 0.25 },
    subbaseThickness: { light: 0.15, medium: 0.20, heavy: 0.25 },
    gravelDensity: 1.65,            // ton per m³
    laborPctOfMaterial: { light: 0.30, medium: 0.35, heavy: 0.38 },
    equipmentPctOfMaterial: { light: 0.15, medium: 0.17, heavy: 0.20 },
    contingencyPct: { light: 0.07, medium: 0.08, heavy: 0.10 },
  }
};

// Equipment requirements per km
const EQUIPMENT_PER_KM = {
  asphalt: { light: 15, medium: 20, heavy: 28 },
  concrete: { light: 18, medium: 24, heavy: 32 },
  gravel: { light: 8, medium: 12, heavy: 16 }
};

// Labor days per km
const LABOR_PER_KM = {
  asphalt: { light: 45, medium: 60, heavy: 85 },
  concrete: { light: 55, medium: 75, heavy: 100 },
  gravel: { light: 20, medium: 30, heavy: 45 }
};

async function getAveragePrices() {
  const result = await pool.query(`
    SELECT mt.name, AVG(m.unit_price) as avg_price, mt.unit
    FROM materials m
    JOIN material_types mt ON m.material_type_id = mt.id
    WHERE m.is_active = true
    GROUP BY mt.name, mt.unit
  `);
  const prices = {};
  result.rows.forEach(r => { prices[r.name] = { price: parseFloat(r.avg_price), unit: r.unit }; });
  return prices;
}

const calculateCost = async (req, res) => {
  try {
    const { road_length_km, road_width_m, number_of_lanes = 2, road_type, traffic_category } = req.body;

    if (!road_length_km || !road_width_m || !road_type || !traffic_category) {
      return res.status(400).json({ error: 'road_length_km, road_width_m, road_type, traffic_category required' });
    }

    const L = parseFloat(road_length_km);
    const W = parseFloat(road_width_m);
    const area_m2 = L * 1000 * W;
    const constants = ROAD_CONSTANTS[road_type];
    const prices = await getAveragePrices();

    let breakdown = {};
    let materialCost = 0;
    let quantities = {};

    if (road_type === 'asphalt') {
      const surfaceVol = area_m2 * constants.surfaceThickness[traffic_category];
      const baseVol = area_m2 * constants.baseThickness[traffic_category];
      const subbaseVol = area_m2 * constants.subbaseThickness[traffic_category];

      const asphaltTons = surfaceVol * 2.3;
      const bitumenTons = surfaceVol * constants.bitumenPerM3Asphalt;
      const baseAggregate = baseVol * 1.8;
      const subbaseGravel = subbaseVol * 1.65;

      const asphaltPrice = prices['Asphalt (Hot Mix)']?.price || 12000;
      const bitumenPrice = prices['Bitumen (60/70)']?.price || 185000;
      const aggregatePrice = prices['Aggregate (Crushed Stone)']?.price || 2200;
      const gravelPrice = prices['Gravel (Coarse)']?.price || 1950;

      quantities = {
        asphalt_tons: Math.round(asphaltTons),
        bitumen_tons: Math.round(bitumenTons * 10) / 10,
        base_aggregate_tons: Math.round(baseAggregate),
        subbase_gravel_tons: Math.round(subbaseGravel),
        road_area_m2: Math.round(area_m2),
        surface_volume_m3: Math.round(surfaceVol),
        base_volume_m3: Math.round(baseVol),
      };

      breakdown = {
        asphalt: { quantity: asphaltTons, unit: 'ton', unit_price: asphaltPrice, cost: asphaltTons * asphaltPrice },
        bitumen: { quantity: bitumenTons, unit: 'ton', unit_price: bitumenPrice, cost: bitumenTons * bitumenPrice },
        base_aggregate: { quantity: baseAggregate, unit: 'ton', unit_price: aggregatePrice, cost: baseAggregate * aggregatePrice },
        subbase_gravel: { quantity: subbaseGravel, unit: 'ton', unit_price: gravelPrice, cost: subbaseGravel * gravelPrice },
      };

    } else if (road_type === 'concrete') {
      const slabVol = area_m2 * constants.slabThickness[traffic_category];
      const baseVol = area_m2 * constants.baseThickness[traffic_category];

      const cementBags = slabVol * constants.cementBagsPerM3;
      const sandVol = slabVol * constants.sandPerM3Concrete;
      const aggregateTons = slabVol * constants.aggregatePerM3Concrete;
      const steelKg = slabVol * constants.steelKgPerM3Concrete;
      const baseGravel = baseVol * 1.65;

      const cementPrice = prices['Portland Cement']?.price || 1100;
      const sandPrice = prices['Sand (Fine)']?.price || 1800;
      const aggregatePrice = prices['Aggregate (Crushed Stone)']?.price || 2200;
      const steelPrice = prices['Steel Rebar (12mm)']?.price || 245000;
      const gravelPrice = prices['Gravel (Coarse)']?.price || 1950;

      quantities = {
        cement_bags: Math.round(cementBags),
        sand_m3: Math.round(sandVol),
        aggregate_tons: Math.round(aggregateTons),
        steel_tons: Math.round(steelKg / 1000 * 10) / 10,
        base_gravel_tons: Math.round(baseGravel),
        slab_volume_m3: Math.round(slabVol),
        road_area_m2: Math.round(area_m2),
      };

      breakdown = {
        cement: { quantity: cementBags, unit: 'bags', unit_price: cementPrice, cost: cementBags * cementPrice },
        sand: { quantity: sandVol, unit: 'm³', unit_price: sandPrice, cost: sandVol * sandPrice },
        aggregate: { quantity: aggregateTons, unit: 'ton', unit_price: aggregatePrice, cost: aggregateTons * aggregatePrice },
        steel: { quantity: steelKg / 1000, unit: 'ton', unit_price: steelPrice, cost: (steelKg / 1000) * steelPrice },
        base_gravel: { quantity: baseGravel, unit: 'ton', unit_price: gravelPrice, cost: baseGravel * gravelPrice },
      };

    } else if (road_type === 'gravel') {
      const gravelVol = area_m2 * constants.gravelThickness[traffic_category];
      const subbaseVol = area_m2 * constants.subbaseThickness[traffic_category];

      const gravelTons = gravelVol * constants.gravelDensity;
      const subbaseTons = subbaseVol * constants.gravelDensity;

      const gravelPrice = prices['Gravel (Coarse)']?.price || 1950;
      const aggregatePrice = prices['Aggregate (Crushed Stone)']?.price || 2200;

      quantities = {
        gravel_tons: Math.round(gravelTons),
        subbase_tons: Math.round(subbaseTons),
        road_area_m2: Math.round(area_m2),
        gravel_volume_m3: Math.round(gravelVol),
      };

      breakdown = {
        gravel: { quantity: gravelTons, unit: 'ton', unit_price: gravelPrice, cost: gravelTons * gravelPrice },
        subbase: { quantity: subbaseTons, unit: 'ton', unit_price: aggregatePrice, cost: subbaseTons * aggregatePrice },
      };
    }

    materialCost = Object.values(breakdown).reduce((s, i) => s + i.cost, 0);

    const laborCost = materialCost * constants.laborPctOfMaterial[traffic_category];
    const equipmentCost = materialCost * constants.equipmentPctOfMaterial[traffic_category];
    const contingencyCost = (materialCost + laborCost + equipmentCost) * constants.contingencyPct[traffic_category];
    const totalCost = materialCost + laborCost + equipmentCost + contingencyCost;

    const laborDays = LABOR_PER_KM[road_type][traffic_category] * L;
    const equipmentDays = EQUIPMENT_PER_KM[road_type][traffic_category] * L;
    const estimatedDays = Math.round(laborDays / (number_of_lanes * 2));
    const costPerKm = totalCost / L;
    const costPerLane_km = totalCost / (L * number_of_lanes);

    // Fuel estimation (equipment operation)
    const avgFuelConsumption = 22; // L/hr average
    const equipmentHours = equipmentDays * 10;
    const fuelLiters = equipmentHours * avgFuelConsumption;
    const fuelPrice = prices['Diesel Fuel']?.price || 283;
    const fuelCost = fuelLiters * fuelPrice;

    const prediction = {
      input: { road_length_km: L, road_width_m: W, number_of_lanes, road_type, traffic_category },
      quantities,
      breakdown,
      costs: {
        material_cost: Math.round(materialCost),
        labor_cost: Math.round(laborCost),
        equipment_cost: Math.round(equipmentCost),
        fuel_cost: Math.round(fuelCost),
        contingency_cost: Math.round(contingencyCost),
        total_cost: Math.round(totalCost),
      },
      metrics: {
        cost_per_km: Math.round(costPerKm),
        cost_per_lane_km: Math.round(costPerLane_km),
        estimated_duration_days: estimatedDays,
        labor_days_required: Math.round(laborDays),
        equipment_days_required: Math.round(equipmentDays),
        fuel_liters_required: Math.round(fuelLiters),
      },
      percentages: {
        material_pct: Math.round(materialCost / totalCost * 100),
        labor_pct: Math.round(laborCost / totalCost * 100),
        equipment_pct: Math.round(equipmentCost / totalCost * 100),
        contingency_pct: Math.round(contingencyCost / totalCost * 100),
      }
    };

    // Save prediction
    await pool.query(`
      INSERT INTO cost_predictions (road_length_km, road_width_m, road_type, traffic_category,
        predicted_material_cost, predicted_labor_cost, predicted_equipment_cost, predicted_total)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
    `, [L, W, road_type, traffic_category, materialCost, laborCost, equipmentCost, totalCost]);

    res.json(prediction);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getHistoricalAccuracy = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT road_type, traffic_category,
        AVG(predicted_total) as avg_predicted,
        AVG(actual_total) as avg_actual,
        COUNT(*) as predictions
      FROM cost_predictions
      WHERE actual_total IS NOT NULL
      GROUP BY road_type, traffic_category
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { calculateCost, getHistoricalAccuracy };
