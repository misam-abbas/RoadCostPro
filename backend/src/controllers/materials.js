const pool = require('../config/database');

const getMaterialTypes = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM material_types ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getMaterials = async (req, res) => {
  try {
    const { type_id, supplier_id } = req.query;
    let query = `
      SELECT m.*, mt.name as type_name, mt.unit, mt.category,
        s.name as supplier_name, s.city, s.rating as supplier_rating
      FROM materials m
      JOIN material_types mt ON m.material_type_id = mt.id
      JOIN suppliers s ON m.supplier_id = s.id
      WHERE m.is_active = true
    `;
    const params = [];
    if (type_id) { query += ` AND m.material_type_id = $${params.length + 1}`; params.push(type_id); }
    if (supplier_id) { query += ` AND m.supplier_id = $${params.length + 1}`; params.push(supplier_id); }
    query += ' ORDER BY mt.name, m.unit_price';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getMaterial = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*, mt.name as type_name, mt.unit, mt.category,
        s.name as supplier_name, s.city, s.rating as supplier_rating, s.phone as supplier_phone
      FROM materials m
      JOIN material_types mt ON m.material_type_id = mt.id
      JOIN suppliers s ON m.supplier_id = s.id
      WHERE m.id = $1
    `, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Material not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createMaterial = async (req, res) => {
  try {
    const { material_type_id, supplier_id, unit_price, quality_grade, quality_score, quantity_available, lead_time_days, notes } = req.body;
    if (!material_type_id || !supplier_id || !unit_price) {
      return res.status(400).json({ error: 'material_type_id, supplier_id, unit_price required' });
    }
    const result = await pool.query(`
      INSERT INTO materials (material_type_id, supplier_id, unit_price, quality_grade, quality_score, quantity_available, lead_time_days, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [material_type_id, supplier_id, unit_price, quality_grade, quality_score, quantity_available, lead_time_days, notes]);

    // Record in history
    await pool.query(`
      INSERT INTO material_price_history (material_type_id, supplier_id, unit_price, recorded_date)
      VALUES ($1, $2, $3, CURRENT_DATE)
    `, [material_type_id, supplier_id, unit_price]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const updateMaterial = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['unit_price', 'quality_grade', 'quality_score', 'quantity_available', 'lead_time_days', 'notes', 'is_active'];
    const updates = [];
    const values = [];
    fields.forEach(f => {
      if (req.body[f] !== undefined) { updates.push(`${f} = $${values.length + 1}`); values.push(req.body[f]); }
    });
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    values.push(id);
    const result = await pool.query(`UPDATE materials SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`, values);
    if (!result.rows.length) return res.status(404).json({ error: 'Material not found' });

    // Record price change in history
    if (req.body.unit_price) {
      const mat = result.rows[0];
      await pool.query(`INSERT INTO material_price_history (material_type_id, supplier_id, unit_price, recorded_date) VALUES ($1,$2,$3,CURRENT_DATE)`,
        [mat.material_type_id, mat.supplier_id, mat.unit_price]);
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteMaterial = async (req, res) => {
  try {
    await pool.query('UPDATE materials SET is_active = false WHERE id = $1', [req.params.id]);
    res.json({ message: 'Material deactivated' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getPriceComparison = async (req, res) => {
  try {
    const { type_id } = req.params;
    const result = await pool.query(`
      SELECT m.id, m.unit_price, m.quality_grade, m.quality_score, m.quantity_available,
        s.name as supplier_name, s.city, s.rating as supplier_rating,
        mt.name as type_name, mt.unit,
        RANK() OVER (ORDER BY m.unit_price ASC) as price_rank
      FROM materials m
      JOIN suppliers s ON m.supplier_id = s.id
      JOIN material_types mt ON m.material_type_id = mt.id
      WHERE m.material_type_id = $1 AND m.is_active = true
      ORDER BY m.unit_price ASC
    `, [type_id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getPriceHistory = async (req, res) => {
  try {
    const { type_id } = req.params;
    const { months = 12 } = req.query;
    const result = await pool.query(`
      SELECT ph.recorded_date, ph.unit_price, s.name as supplier_name, mt.name as type_name, mt.unit
      FROM material_price_history ph
      JOIN suppliers s ON ph.supplier_id = s.id
      JOIN material_types mt ON ph.material_type_id = mt.id
      WHERE ph.material_type_id = $1
        AND ph.recorded_date >= CURRENT_DATE - INTERVAL '${parseInt(months)} months'
      ORDER BY ph.recorded_date ASC
    `, [type_id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getMarketOverview = async (req, res) => {
  try {
    // Latest prices per material type
    const latestPrices = await pool.query(`
      SELECT DISTINCT ON (ph.material_type_id, ph.supplier_id)
        ph.material_type_id, ph.supplier_id, ph.unit_price, ph.recorded_date,
        mt.name as type_name, mt.unit, s.name as supplier_name
      FROM material_price_history ph
      JOIN material_types mt ON ph.material_type_id = mt.id
      JOIN suppliers s ON ph.supplier_id = s.id
      ORDER BY ph.material_type_id, ph.supplier_id, ph.recorded_date DESC
    `);

    // Month-over-month change
    const priceChanges = await pool.query(`
      WITH ranked AS (
        SELECT material_type_id, unit_price, recorded_date,
          LAG(unit_price) OVER (PARTITION BY material_type_id ORDER BY recorded_date) as prev_price
        FROM material_price_history
        WHERE recorded_date >= CURRENT_DATE - INTERVAL '2 months'
      )
      SELECT material_type_id, unit_price, prev_price, recorded_date,
        CASE WHEN prev_price > 0 THEN ROUND((unit_price - prev_price) / prev_price * 100, 2) ELSE 0 END as pct_change
      FROM ranked WHERE prev_price IS NOT NULL
      ORDER BY recorded_date DESC
    `);

    res.json({ latestPrices: latestPrices.rows, priceChanges: priceChanges.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getMaterialTypes, getMaterials, getMaterial, createMaterial, updateMaterial, deleteMaterial, getPriceComparison, getPriceHistory, getMarketOverview };
