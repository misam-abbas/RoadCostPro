const pool = require('../config/database');

const getProjects = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT p.*, u.name as created_by_name,
        (SELECT COUNT(*) FROM contractor_quotes cq WHERE cq.project_id = p.id) as quote_count
      FROM projects p
      LEFT JOIN users u ON p.created_by = u.id
    `;
    const params = [];
    if (status) {
      query += ' WHERE p.status = $1';
      params.push(status);
    }
    query += ` ORDER BY p.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);
    const countResult = await pool.query(`SELECT COUNT(*) FROM projects${status ? ' WHERE status = $1' : ''}`, status ? [status] : []);

    res.json({ projects: result.rows, total: parseInt(countResult.rows[0].count), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getProject = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT p.*, u.name as created_by_name FROM projects p
      LEFT JOIN users u ON p.created_by = u.id WHERE p.id = $1
    `, [id]);
    
    if (!result.rows.length) return res.status(404).json({ error: 'Project not found' });

    const risks = await pool.query('SELECT * FROM risk_assessments WHERE project_id = $1', [id]);
    const quotes = await pool.query(`
      SELECT cq.*, c.name as contractor_name, c.company, c.quality_score
      FROM contractor_quotes cq
      JOIN contractors c ON cq.contractor_id = c.id
      WHERE cq.project_id = $1 ORDER BY cq.total_quote ASC
    `, [id]);

    res.json({ ...result.rows[0], risks: risks.rows, quotes: quotes.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const createProject = async (req, res) => {
  try {
    const {
      name, description, location, road_length_km, road_width_m, number_of_lanes,
      road_type, traffic_category, start_date, end_date, latitude, longitude
    } = req.body;

    if (!name) return res.status(400).json({ error: 'Project name required' });

    const result = await pool.query(`
      INSERT INTO projects (name, description, location, road_length_km, road_width_m, number_of_lanes,
        road_type, traffic_category, start_date, end_date, latitude, longitude, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
      RETURNING *
    `, [name, description, location, road_length_km, road_width_m, number_of_lanes,
        road_type, traffic_category, start_date, end_date, latitude, longitude, req.user.id]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['name', 'description', 'location', 'road_length_km', 'road_width_m',
      'number_of_lanes', 'road_type', 'traffic_category', 'status', 'total_cost',
      'material_cost', 'labor_cost', 'equipment_cost', 'contingency_cost', 'start_date', 'end_date'];

    const updates = [];
    const values = [];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        updates.push(`${f} = $${values.length + 1}`);
        values.push(req.body[f]);
      }
    });

    if (!updates.length) return res.status(400).json({ error: 'No fields to update' });
    values.push(id);

    const result = await pool.query(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = $${values.length} RETURNING *`,
      values
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Project not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM projects WHERE id = $1 RETURNING id', [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Project not found' });
    res.json({ message: 'Project deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

const getDashboardStats = async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT
        COUNT(*) as total_projects,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active_projects,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_projects,
        COUNT(CASE WHEN status = 'planning' THEN 1 END) as planning_projects,
        COALESCE(SUM(total_cost), 0) as total_portfolio_value,
        COALESCE(SUM(material_cost), 0) as total_material_cost,
        COALESCE(SUM(labor_cost), 0) as total_labor_cost,
        COALESCE(SUM(equipment_cost), 0) as total_equipment_cost,
        COALESCE(SUM(road_length_km), 0) as total_road_length_km,
        COALESCE(AVG(total_cost), 0) as avg_project_cost
      FROM projects
    `);

    const recentProjects = await pool.query(`
      SELECT p.id, p.name, p.status, p.total_cost, p.road_length_km, p.road_type, p.location, p.created_at
      FROM projects p ORDER BY p.created_at DESC LIMIT 5
    `);

    const materialCount = await pool.query('SELECT COUNT(*) as count FROM materials WHERE is_active = true');
    const contractorCount = await pool.query('SELECT COUNT(*) as count FROM contractors WHERE is_active = true');
    const supplierCount = await pool.query('SELECT COUNT(*) as count FROM suppliers WHERE is_active = true');

    const costBreakdown = await pool.query(`
      SELECT road_type, COUNT(*) as count, COALESCE(SUM(total_cost), 0) as total_cost, COALESCE(AVG(total_cost), 0) as avg_cost
      FROM projects GROUP BY road_type ORDER BY total_cost DESC
    `);

    const monthlyCosts = await pool.query(`
      SELECT TO_CHAR(created_at, 'Mon YYYY') as month, SUM(total_cost) as total
      FROM projects
      WHERE created_at >= NOW() - INTERVAL '12 months'
      GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at)
    `);

    res.json({
      stats: stats.rows[0],
      recentProjects: recentProjects.rows,
      materialCount: parseInt(materialCount.rows[0].count),
      contractorCount: parseInt(contractorCount.rows[0].count),
      supplierCount: parseInt(supplierCount.rows[0].count),
      costBreakdown: costBreakdown.rows,
      monthlyCosts: monthlyCosts.rows
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject, getDashboardStats };
