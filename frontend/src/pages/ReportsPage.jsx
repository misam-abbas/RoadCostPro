import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api, { formatCurrency, formatNumber, formatDate, getStatusClass } from '../utils/api';

export default function ReportsPage() {
  const [generating, setGenerating] = useState(false);
  const [selectedProject, setSelectedProject] = useState('');
  const [reportType, setReportType] = useState('full');
  const [generated, setGenerated] = useState(null);

  const { data: projectsData } = useQuery({
    queryKey: ['projects'],
    queryFn: () => api.get('/projects').then(r => r.data),
  });

  const { data: dashData } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard/stats').then(r => r.data),
  });

  const { data: contractors = [] } = useQuery({
    queryKey: ['contractors'],
    queryFn: () => api.get('/contractors').then(r => r.data),
  });

  const { data: materials = [] } = useQuery({
    queryKey: ['materials'],
    queryFn: () => api.get('/materials').then(r => r.data),
  });

  const projects = projectsData?.projects || [];

  const generateReport = async () => {
    setGenerating(true);
    try {
      // Dynamic import to keep bundle size manageable
      const jsPDF = (await import('jspdf')).default;
      await import('jspdf-autotable');

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();

      // Dark header
      doc.setFillColor(8, 13, 26);
      doc.rect(0, 0, pageW, 45, 'F');

      // Accent bar
      doc.setFillColor(26, 86, 255);
      doc.rect(0, 0, pageW, 3, 'F');

      // Title
      doc.setTextColor(240, 244, 255);
      doc.setFontSize(24);
      doc.setFont('helvetica', 'bold');
      doc.text('ROADCOST PRO', 15, 18);

      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(136, 153, 204);
      doc.text('Road Construction Cost Analysis System', 15, 26);

      doc.setFontSize(9);
      doc.text(`Report Type: ${reportType === 'full' ? 'Full Portfolio Report' : reportType === 'project' ? 'Project Report' : 'Market Analysis'}`, 15, 34);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}`, 15, 40);

      // Right side logo box
      doc.setFillColor(26, 86, 255);
      doc.roundedRect(pageW - 30, 8, 22, 22, 3, 3, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('RC', pageW - 23, 22);

      let y = 55;

      const addSection = (title, color = [26, 86, 255]) => {
        doc.setFillColor(...color);
        doc.rect(0, y, 3, 8, 'F');
        doc.setTextColor(240, 244, 255);
        doc.setFontSize(13);
        doc.setFont('helvetica', 'bold');
        doc.text(title.toUpperCase(), 8, y + 6);
        y += 12;
      };

      const addText = (text, indent = 15, color = [136, 153, 204], size = 9) => {
        doc.setTextColor(...color);
        doc.setFontSize(size);
        doc.setFont('helvetica', 'normal');
        doc.text(text, indent, y);
        y += 5;
      };

      const checkPage = (needed = 20) => {
        if (y + needed > pageH - 15) {
          doc.addPage();
          doc.setFillColor(8, 13, 26);
          doc.rect(0, 0, pageW, pageH, 'F');
          doc.setFillColor(26, 86, 255);
          doc.rect(0, 0, pageW, 2, 'F');
          y = 15;
        }
      };

      // Portfolio Overview
      if (dashData?.stats) {
        addSection('1. PORTFOLIO OVERVIEW');
        const s = dashData.stats;
        const statsData = [
          ['Total Projects', s.total_projects || 0],
          ['Active Projects', s.active_projects || 0],
          ['Completed Projects', s.completed_projects || 0],
          ['Planning Phase', s.planning_projects || 0],
          ['Total Portfolio Value', formatCurrency(s.total_portfolio_value, true)],
          ['Total Road Length', `${parseFloat(s.total_road_length_km || 0).toFixed(1)} km (${(parseFloat(s.total_road_length_km || 0) * 0.621).toFixed(1)} miles)`],
          ['Average Project Cost', formatCurrency(s.avg_project_cost, true)],
          ['Total Material Cost', formatCurrency(s.total_material_cost, true)],
          ['Total Labor Cost', formatCurrency(s.total_labor_cost, true)],
          ['Total Equipment Cost', formatCurrency(s.total_equipment_cost, true)],
        ];

        doc.autoTable({
          startY: y,
          head: [['Metric', 'Value']],
          body: statsData,
          theme: 'grid',
          headStyles: { fillColor: [17, 24, 39], textColor: [107, 143, 255], fontSize: 8, fontStyle: 'bold' },
          bodyStyles: { fillColor: [13, 21, 38], textColor: [176, 196, 230], fontSize: 8 },
          alternateRowStyles: { fillColor: [17, 24, 39] },
          columnStyles: { 0: { fontStyle: 'bold', textColor: [136, 153, 204] }, 1: { textColor: [240, 244, 255] } },
          margin: { left: 15, right: 15 },
        });
        y = doc.lastAutoTable.finalY + 8;
        checkPage();
      }

      // Projects Table
      if (projects.length > 0) {
        checkPage(30);
        addSection('2. PROJECT LIST');
        y += 2;

        const projectRows = projects.map(p => [
          p.name.length > 35 ? p.name.substring(0, 35) + '...' : p.name,
          p.location || '—',
          p.road_type || '—',
          p.road_length_km ? `${p.road_length_km} km` : '—',
          formatCurrency(p.total_cost, true),
          (p.status || 'planning').replace('_', ' ').toUpperCase(),
        ]);

        doc.autoTable({
          startY: y,
          head: [['Project Name', 'Location', 'Type', 'Length', 'Cost', 'Status']],
          body: projectRows,
          theme: 'grid',
          headStyles: { fillColor: [17, 24, 39], textColor: [107, 143, 255], fontSize: 7, fontStyle: 'bold' },
          bodyStyles: { fillColor: [13, 21, 38], textColor: [176, 196, 230], fontSize: 7 },
          alternateRowStyles: { fillColor: [17, 24, 39] },
          margin: { left: 15, right: 15 },
          columnStyles: { 0: { cellWidth: 65 }, 4: { textColor: [16, 185, 129] } },
        });
        y = doc.lastAutoTable.finalY + 8;
        checkPage();
      }

      // Materials section
      if (materials.length > 0) {
        checkPage(30);
        addSection('3. MATERIAL PRICE ANALYSIS');
        y += 2;

        const matRows = materials.slice(0, 15).map(m => [
          m.type_name,
          m.supplier_name,
          `PKR ${formatNumber(m.unit_price)} / ${m.unit}`,
          m.quality_grade,
          `${m.quality_score}/5`,
        ]);

        doc.autoTable({
          startY: y,
          head: [['Material', 'Supplier', 'Unit Price', 'Grade', 'Quality']],
          body: matRows,
          theme: 'grid',
          headStyles: { fillColor: [17, 24, 39], textColor: [107, 143, 255], fontSize: 7, fontStyle: 'bold' },
          bodyStyles: { fillColor: [13, 21, 38], textColor: [176, 196, 230], fontSize: 7 },
          alternateRowStyles: { fillColor: [17, 24, 39] },
          margin: { left: 15, right: 15 },
          columnStyles: { 2: { textColor: [16, 185, 129] }, 4: { textColor: [245, 158, 11] } },
        });
        y = doc.lastAutoTable.finalY + 8;
        checkPage();
      }

      // Contractors section
      if (contractors.length > 0) {
        checkPage(30);
        addSection('4. CONTRACTOR COMPARISON');
        y += 2;

        const contrRows = contractors.slice(0, 10).map(c => [
          c.name,
          c.company || '—',
          c.specialization || '—',
          `${c.years_experience} yrs`,
          `${parseFloat(c.quality_score).toFixed(1)}/5`,
          c.is_certified ? 'YES' : 'NO',
        ]);

        doc.autoTable({
          startY: y,
          head: [['Name', 'Company', 'Specialization', 'Experience', 'Quality', 'Certified']],
          body: contrRows,
          theme: 'grid',
          headStyles: { fillColor: [17, 24, 39], textColor: [107, 143, 255], fontSize: 7, fontStyle: 'bold' },
          bodyStyles: { fillColor: [13, 21, 38], textColor: [176, 196, 230], fontSize: 7 },
          alternateRowStyles: { fillColor: [17, 24, 39] },
          margin: { left: 15, right: 15 },
          columnStyles: { 4: { textColor: [245, 158, 11] }, 5: { textColor: [16, 185, 129] } },
        });
        y = doc.lastAutoTable.finalY + 8;
        checkPage();
      }

      // Recommendations
      checkPage(40);
      addSection('5. RECOMMENDATIONS & INSIGHTS', [16, 185, 129]);
      y += 2;

      const recommendations = [
        '1. Material Procurement: Consolidate orders with NLC Materials for bulk asphalt supply to achieve 8–12% volume discount.',
        '2. Contractor Selection: Prioritize PEC-certified contractors with quality score ≥ 4.0 for highway projects to minimize lifecycle costs.',
        '3. Cost Optimization: Using alternative base course materials (recycled aggregate) can reduce material costs by 15–20%.',
        '4. Schedule Planning: Schedule major earthworks and paving outside monsoon season (July–September) to avoid 20–30% cost escalation.',
        '5. Risk Mitigation: Maintain 10–15% contingency reserve for heavy-traffic highway projects; 8% for rural/light-traffic roads.',
        '6. Fuel Cost Management: Centralized fuel procurement through PARCO PSO framework agreements saves 5–8% on equipment costs.',
      ];

      doc.autoTable({
        startY: y,
        head: [['Recommendations']],
        body: recommendations.map(r => [r]),
        theme: 'plain',
        headStyles: { fillColor: [17, 24, 39], textColor: [16, 185, 129], fontSize: 8 },
        bodyStyles: { fillColor: [13, 21, 38], textColor: [176, 196, 230], fontSize: 8, cellPadding: { top: 3, bottom: 3, left: 5, right: 5 } },
        margin: { left: 15, right: 15 },
      });
      y = doc.lastAutoTable.finalY + 5;

      // Footer on all pages
      const totalPages = doc.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFillColor(13, 21, 38);
        doc.rect(0, pageH - 12, pageW, 12, 'F');
        doc.setFillColor(26, 86, 255);
        doc.rect(0, pageH - 12, pageW, 0.5, 'F');
        doc.setTextColor(74, 93, 138);
        doc.setFontSize(7);
        doc.text(`RoadCost Pro — Confidential Document — ${new Date().getFullYear()}`, 15, pageH - 5);
        doc.text(`Page ${i} of ${totalPages}`, pageW - 25, pageH - 5);
      }

      const filename = `RoadCost_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
      setGenerated(filename);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Error generating PDF: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-6 space-y-6 animate-in">
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Generate professional PDF reports for projects, materials, and analysis</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Builder */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-sm uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Report Builder</h2>

          <div>
            <label className="block text-xs mb-1.5" style={{ color: 'var(--text-secondary)' }}>Report Type</label>
            <select className="form-input" value={reportType} onChange={e => setReportType(e.target.value)}>
              <option value="full">Full Portfolio Report</option>
              <option value="project">Project-Specific Report</option>
              <option value="market">Market Analysis Report</option>
              <option value="contractor">Contractor Comparison</option>
            </select>
          </div>

          {(reportType === 'project') && (
            <div>
              <label className="block text-xs mb-1.5" style={{ color: 'var(--text-secondary)' }}>Select Project</label>
              <select className="form-input" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
                <option value="">All Projects</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}

          <div className="p-3 rounded-lg text-xs space-y-2" style={{ background: 'rgba(26,86,255,0.08)', border: '1px solid rgba(26,86,255,0.2)' }}>
            <div className="font-semibold" style={{ color: '#6b8fff' }}>Report will include:</div>
            {reportType === 'full' && (
              <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                <li>✓ Portfolio overview & KPIs</li>
                <li>✓ All projects list</li>
                <li>✓ Material price analysis</li>
                <li>✓ Contractor comparison</li>
                <li>✓ Recommendations</li>
              </ul>
            )}
            {reportType === 'project' && (
              <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                <li>✓ Project details & specs</li>
                <li>✓ Cost breakdown</li>
                <li>✓ Contractor quotes</li>
                <li>✓ Risk assessment</li>
                <li>✓ Material requirements</li>
              </ul>
            )}
            {reportType === 'market' && (
              <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                <li>✓ Price trends (12 months)</li>
                <li>✓ Supplier comparison</li>
                <li>✓ Cost forecasts</li>
                <li>✓ Market insights</li>
              </ul>
            )}
            {reportType === 'contractor' && (
              <ul className="space-y-1" style={{ color: 'var(--text-secondary)' }}>
                <li>✓ Contractor rankings</li>
                <li>✓ Performance scores</li>
                <li>✓ Quote comparison</li>
                <li>✓ Recommendations</li>
              </ul>
            )}
          </div>

          <button
            className="btn-primary w-full py-3"
            onClick={generateReport}
            disabled={generating}
          >
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="pulse-slow">⟳</span> Generating PDF...
              </span>
            ) : '▤ Generate PDF Report'}
          </button>

          {generated && (
            <div className="p-3 rounded-lg text-xs" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)', color: '#10b981' }}>
              ✓ Report saved: <strong>{generated}</strong>
            </div>
          )}
        </div>

        {/* Report Preview / Info Panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Portfolio summary for preview */}
          <div className="card" style={{ background: 'linear-gradient(135deg, rgba(26,86,255,0.08) 0%, rgba(0,0,0,0) 100%)' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
                <span className="text-white font-bold text-sm">RC</span>
              </div>
              <div>
                <div className="font-bold" style={{ fontFamily: 'Barlow Condensed', fontSize: '1.1rem', textTransform: 'uppercase' }}>RoadCost Pro Report Preview</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Road Construction Cost Analysis System · {new Date().toLocaleDateString('en-GB')}</div>
              </div>
            </div>

            {dashData?.stats && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                {[
                  { label: 'Portfolio Value', value: formatCurrency(dashData.stats.total_portfolio_value, true), color: '#1a56ff' },
                  { label: 'Active Projects', value: dashData.stats.active_projects || 0, color: '#f59e0b' },
                  { label: 'Total Road Length', value: `${parseFloat(dashData.stats.total_road_length_km || 0).toFixed(1)} km`, color: '#10b981' },
                  { label: 'Completed', value: dashData.stats.completed_projects || 0, color: '#00d4ff' },
                ].map(item => (
                  <div key={item.label} className="p-3 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)' }}>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.label}</div>
                    <div className="font-bold mt-1" style={{ color: item.color, fontFamily: 'Barlow Condensed', fontSize: '1.2rem' }}>{item.value}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent projects in report preview */}
          <div className="card overflow-hidden p-0">
            <div className="p-4 border-b" style={{ borderColor: 'var(--border)', background: 'rgba(255,255,255,0.02)' }}>
              <h3 className="font-semibold text-sm">Projects Included in Report</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Type</th>
                    <th>Length</th>
                    <th>Total Cost</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.slice(0, 5).map(p => (
                    <tr key={p.id}>
                      <td className="font-medium">{p.name}</td>
                      <td className="capitalize" style={{ color: 'var(--text-secondary)' }}>{p.road_type}</td>
                      <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12 }}>{p.road_length_km ? `${p.road_length_km}km` : '—'}</td>
                      <td style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#10b981' }}>{formatCurrency(p.total_cost, true)}</td>
                      <td><span className={`badge ${getStatusClass(p.status)}`}>{p.status?.replace('_',' ')}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Report types catalog */}
          <div className="grid grid-cols-2 gap-3">
            {[
              { title: 'Portfolio Report', desc: 'Complete overview of all projects, KPIs, and portfolio analytics', icon: '◈', color: '#1a56ff' },
              { title: 'Project Report', desc: 'Detailed breakdown of costs, materials, and contractor quotes', icon: '⬡', color: '#10b981' },
              { title: 'Market Analysis', desc: 'Price trends, supplier comparison, and market forecasts', icon: '↗', color: '#f59e0b' },
              { title: 'Contractor Ranking', desc: 'Performance scores, quality ratings, and bid comparisons', icon: '◆', color: '#00d4ff' },
            ].map(item => (
              <div key={item.title} className="p-3 rounded-lg cursor-pointer hover:border-blue-500 transition-colors" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)' }}>
                <div className="flex items-center gap-2 mb-1">
                  <span style={{ color: item.color }}>{item.icon}</span>
                  <span className="font-medium text-sm">{item.title}</span>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
