const pool = require('../config/database');

const getSuppliers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.*,
        COUNT(DISTINCT m.id) as material_types_count,
        COALESCE(AVG(m.unit_price), 0) as avg_material_price
      FROM suppliers s
      LEFT JOIN materials m ON s.id = m.supplier_id AND m.is_active = true
      WHERE s.is_active = true
      GROUP BY s.id
      ORDER BY s.rating DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createSupplier = async (req, res) => {
  try {
    const { name, contact_person, phone, email, address, city, rating } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const result = await pool.query(`
      INSERT INTO suppliers (name, contact_person, phone, email, address, city, rating)
      VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *
    `, [name, contact_person, phone, email, address, city, rating || 0]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const updateSupplier = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['name', 'contact_person', 'phone', 'email', 'address', 'city', 'rating'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = $${values.length + 1}`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ error: 'No fields' });
    values.push(id);
    const result = await pool.query(`UPDATE suppliers SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`, values);
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getSuppliers, createSupplier, updateSupplier };
