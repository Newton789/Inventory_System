import React, { useState, useEffect } from 'react';
import { DashboardService } from '../services/api';
import { Package, Users, ShoppingCart, DollarSign, AlertTriangle } from 'lucide-react';

const Dashboard = ({ onNavigate }) => {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchMetrics = () => {
    setLoading(true);
    DashboardService.getMetrics()
      .then((data) => {
        setMetrics(data);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to fetch dashboard metrics. Please check if backend is running.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '100px' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Loading Dashboard metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <AlertTriangle />
        <div>
          <strong>Error:</strong> {error}
          <button onClick={fetchMetrics} className="btn btn-secondary" style={{ marginLeft: '16px', padding: '6px 12px' }}>Retry</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Metrics Row */}
      <div className="dashboard-grid">
        <div className="glass-card stat-card">
          <div className="stat-card-info">
            <span className="stat-card-label">Total Revenue</span>
            <span className="stat-card-value">${parseFloat(metrics?.total_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          <div className="stat-card-icon blue">
            <DollarSign />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('products')}>
          <div className="stat-card-info">
            <span className="stat-card-label">Total Products</span>
            <span className="stat-card-value">{metrics?.total_products}</span>
          </div>
          <div className="stat-card-icon cyan">
            <Package />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('customers')}>
          <div className="stat-card-info">
            <span className="stat-card-label">Customers</span>
            <span className="stat-card-value">{metrics?.total_customers}</span>
          </div>
          <div className="stat-card-icon indigo">
            <Users />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('orders')}>
          <div className="stat-card-info">
            <span className="stat-card-label">Orders Placed</span>
            <span className="stat-card-value">{metrics?.total_orders}</span>
          </div>
          <div className="stat-card-icon violet">
            <ShoppingCart />
          </div>
        </div>

        <div className="glass-card stat-card" style={{ cursor: 'pointer' }} onClick={() => onNavigate('inventory')}>
          <div className="stat-card-info">
            <span className="stat-card-label">Low Stock items</span>
            <span className="stat-card-value">{metrics?.low_stock_count}</span>
          </div>
          <div className={`stat-card-icon ${metrics?.low_stock_count > 0 ? 'warning' : 'cyan'}`}>
            <AlertTriangle />
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Orders & Alerts */}
      <div className="dashboard-details">
        {/* Recent Orders */}
        <div className="glass-card">
          <div className="table-header">
            <h2 className="table-title">Recent Transactions</h2>
            <button className="btn btn-secondary" onClick={() => onNavigate('orders')}>View All Orders</button>
          </div>
          
          <div className="table-container">
            {metrics?.recent_orders?.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px' }}>No orders placed yet.</p>
            ) : (
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Date</th>
                    <th>Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics?.recent_orders?.map((order) => (
                    <tr key={order.id}>
                      <td><span style={{ fontFamily: 'monospace', color: 'var(--accent-cyan)' }}>#ORD-{String(order.id).padStart(4, '0')}</span></td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{order.customer?.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{order.customer?.email}</div>
                      </td>
                      <td>{new Date(order.created_at).toLocaleDateString()} {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                      <td><strong style={{ color: 'var(--text-primary)' }}>${parseFloat(order.total_amount).toFixed(2)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Low Stock Alerts Quick Panel */}
        <div className="glass-card">
          <div className="table-header">
            <h2 className="table-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertTriangle style={{ color: 'var(--warning)', width: '20px', height: '20px' }} />
              Critical Stock Alerts
            </h2>
            <button className="btn btn-secondary" style={{ padding: '6px 12px' }} onClick={() => onNavigate('inventory')}>Resolve</button>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
            {metrics?.low_stock_count === 0 ? (
              <div style={{ color: 'var(--success)', textAlign: 'center', padding: '24px' }}>
                ✓ All items healthy and in stock.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                  The following items are running low on inventory (stock count &le; 5):
                </p>
                <div style={{ maxHeight: '220px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {/* Let's show low stock notification */}
                  <div className="alert alert-error low-stock-warning" style={{ margin: 0, padding: '12px 16px' }}>
                    <div>
                      There are <strong>{metrics?.low_stock_count}</strong> products with critically low stock level. Navigate to the Inventory Status page to view details.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
