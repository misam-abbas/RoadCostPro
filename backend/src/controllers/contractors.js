const pool = require('../config/database');

const getContractors = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*,
        COUNT(cq.id) as total_quotes,
        COALESCE(AVG(cq.total_quote), 0) as avg_quote
      FROM contractors c
      LEFT JOIN contractor_quotes cq ON c.id = cq.contractor_id
      WHERE c.is_active = true
      GROUP BY c.id
      ORDER BY c.quality_score DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getContractor = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM contractors WHERE id = $1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Contractor not found' });
    const quotes = await pool.query(`
      SELECT cq.*, p.name as project_name FROM contractor_quotes cq
      JOIN projects p ON cq.project_id = p.id
      WHERE cq.contractor_id = $1 ORDER BY cq.submitted_at DESC
    `, [req.params.id]);
    res.json({ ...result.rows[0], quotes: quotes.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createContractor = async (req, res) => {
  try {
    const { name, company, license_number, specialization, phone, email, address, years_experience, quality_score, is_certified } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });
    const result = await pool.query(`
      INSERT INTO contractors (name, company, license_number, specialization, phone, email, address, years_experience, quality_score, is_certified)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *
    `, [name, company, license_number, specialization, phone, email, address, years_experience, quality_score, is_certified]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const updateContractor = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['name', 'company', 'specialization', 'quality_score', 'years_experience', 'is_certified'];
    const updates = []; const values = [];
    fields.forEach(f => { if (req.body[f] !== undefined) { updates.push(`${f} = $${values.length + 1}`); values.push(req.body[f]); } });
    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    values.push(id);
    const result = await pool.query(`UPDATE contractors SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`, values);
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getQuotesForProject = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT cq.*, c.name as contractor_name, c.company, c.quality_score, c.years_experience, c.is_certified,
        RANK() OVER (ORDER BY cq.total_quote ASC) as price_rank,
        RANK() OVER (ORDER BY c.quality_score DESC) as quality_rank,
        ROUND((c.quality_score * 0.4 + (1.0 / (RANK() OVER (ORDER BY cq.total_quote ASC)) + 0.5) * 0.6) * 10, 2) as value_score
      FROM contractor_quotes cq
      JOIN contractors c ON cq.contractor_id = c.id
      WHERE cq.project_id = $1
      ORDER BY cq.total_quote ASC
    `, [req.params.projectId]);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const addQuote = async (req, res) => {
  try {
    const { projectId } = req.params;
    const { contractor_id, total_quote, labor_cost, equipment_cost, overhead_cost, completion_days, warranty_years, notes, valid_until } = req.body;
    if (!contractor_id || !total_quote) return res.status(400).json({ error: 'contractor_id and total_quote required' });
    const result = await pool.query(`
      INSERT INTO contractor_quotes (project_id, contractor_id, total_quote, labor_cost, equipment_cost, overhead_cost, completion_days, warranty_years, notes, valid_until)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *
    `, [projectId, contractor_id, total_quote, labor_cost, equipment_cost, overhead_cost, completion_days, warranty_years, notes, valid_until]);
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const getRanking = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.id, c.name, c.company, c.quality_score, c.years_experience, c.is_certified, c.past_projects_count,
        COUNT(cq.id) as quotes_submitted,
        COUNT(CASE WHEN cq.status = 'accepted' THEN 1 END) as quotes_won,
        COALESCE(AVG(cq.total_quote), 0) as avg_quote_value,
        ROUND(
          (c.quality_score * 25) +
          (LEAST(c.years_experience / 2, 20)) +
          (CASE WHEN c.is_certified THEN 15 ELSE 0 END) +
          (LEAST(c.past_projects_count / 20, 20)) +
          (CASE WHEN COUNT(cq.id) > 0 THEN LEAST(COUNT(CASE WHEN cq.status = 'accepted' THEN 1 END)::float / COUNT(cq.id) * 20, 20) ELSE 0 END)
        , 1) as performance_score
      FROM contractors c
      LEFT JOIN contractor_quotes cq ON c.id = cq.contractor_id
      WHERE c.is_active = true
      GROUP BY c.id
      ORDER BY performance_score DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getContractors, getContractor, createContractor, updateContractor, getQuotesForProject, addQuote, getRanking };
