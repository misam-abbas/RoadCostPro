const express = require('express');
const router = express.Router();

const { authMiddleware, requireRole } = require('../middleware/auth');
const authCtrl = require('../controllers/auth');
const projectsCtrl = require('../controllers/projects');
const materialsCtrl = require('../controllers/materials');
const calcCtrl = require('../controllers/calculator');
const contractorsCtrl = require('../controllers/contractors');
const suppliersCtrl = require('../controllers/suppliers');

// Auth routes
router.post('/auth/login', authCtrl.login);
router.post('/auth/register', authCtrl.register);
router.get('/auth/profile', authMiddleware, authCtrl.getProfile);

// Dashboard
router.get('/dashboard/stats', authMiddleware, projectsCtrl.getDashboardStats);

// Projects
router.get('/projects', authMiddleware, projectsCtrl.getProjects);
router.get('/projects/:id', authMiddleware, projectsCtrl.getProject);
router.post('/projects', authMiddleware, projectsCtrl.createProject);
router.put('/projects/:id', authMiddleware, projectsCtrl.updateProject);
router.delete('/projects/:id', authMiddleware, requireRole('admin', 'engineer'), projectsCtrl.deleteProject);

// Materials
router.get('/material-types', authMiddleware, materialsCtrl.getMaterialTypes);
router.get('/materials', authMiddleware, materialsCtrl.getMaterials);
router.get('/materials/:id', authMiddleware, materialsCtrl.getMaterial);
router.post('/materials', authMiddleware, materialsCtrl.createMaterial);
router.put('/materials/:id', authMiddleware, materialsCtrl.updateMaterial);
router.delete('/materials/:id', authMiddleware, materialsCtrl.deleteMaterial);
router.get('/materials/compare/:type_id', authMiddleware, materialsCtrl.getPriceComparison);
router.get('/materials/history/:type_id', authMiddleware, materialsCtrl.getPriceHistory);
router.get('/market/overview', authMiddleware, materialsCtrl.getMarketOverview);

// Calculator
router.post('/calculator/estimate', authMiddleware, calcCtrl.calculateCost);
router.get('/calculator/accuracy', authMiddleware, calcCtrl.getHistoricalAccuracy);

// Contractors
router.get('/contractors', authMiddleware, contractorsCtrl.getContractors);
router.get('/contractors/ranking', authMiddleware, contractorsCtrl.getRanking);
router.get('/contractors/:id', authMiddleware, contractorsCtrl.getContractor);
router.post('/contractors', authMiddleware, contractorsCtrl.createContractor);
router.put('/contractors/:id', authMiddleware, contractorsCtrl.updateContractor);
router.get('/projects/:projectId/quotes', authMiddleware, contractorsCtrl.getQuotesForProject);
router.post('/projects/:projectId/quotes', authMiddleware, contractorsCtrl.addQuote);

// Suppliers
router.get('/suppliers', authMiddleware, suppliersCtrl.getSuppliers);
router.post('/suppliers', authMiddleware, suppliersCtrl.createSupplier);
router.put('/suppliers/:id', authMiddleware, suppliersCtrl.updateSupplier);

module.exports = router;
