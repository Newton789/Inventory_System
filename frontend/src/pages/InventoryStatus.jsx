import React, { useState, useEffect } from 'react';
import { ProductService } from '../services/api';
import { AlertTriangle, CheckCircle, RefreshCw, ArrowUpCircle } from 'lucide-react';

const InventoryStatus = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'low_stock'
  const [replenishAmount, setReplenishAmount] = useState({}); // product_id -> amount string
  const [successMsg, setSuccessMsg] = useState('');

  const fetchProducts = () => {
    setLoading(true);
    ProductService.getAll()
      .then((data) => {
        setProducts(data);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to refresh stock status database.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleReplenishChange = (id, val) => {
    setReplenishAmount({
      ...replenishAmount,
      [id]: val
    });
  };

  const handleReplenishSubmit = (product) => {
    const amountStr = replenishAmount[product.id];
    if (!amountStr || isNaN(amountStr) || parseInt(amountStr, 10) <= 0) {
      alert('Please enter a valid positive number for replenishment.');
      return;
    }

    const additionalStock = parseInt(amountStr, 10);
    const updatedStock = product.stock_quantity + additionalStock;

    ProductService.update(product.id, { stock_quantity: updatedStock })
      .then((res) => {
        setSuccessMsg(`Replenished '${res.name}' stock. New Quantity: ${res.stock_quantity}.`);
        setReplenishAmount({ ...replenishAmount, [product.id]: '' });
        fetchProducts();
        setTimeout(() => setSuccessMsg(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        alert('Failed to update product stock on server.');
      });
  };

  const filteredProducts = products.filter((p) => {
    if (filterMode === 'low_stock') {
      return p.stock_quantity <= 5;
    }
    return true;
  });

  const lowStockCount = products.filter((p) => p.stock_quantity <= 5).length;

  return (
    <div>
      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-error"><AlertTriangle />{error}</div>}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <button 
          className={`btn ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setFilterMode('all')}
        >
          All Items ({products.length})
        </button>
        <button 
          className={`btn ${filterMode === 'low_stock' ? 'btn-danger' : 'btn-secondary'}`}
          onClick={() => setFilterMode('low_stock')}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          <AlertTriangle size={16} /> Low Stock Items ({lowStockCount})
        </button>
      </div>

      {/* Grid of stock visualizers */}
      <div className="glass-card">
        <div className="table-header">
          <h2 className="table-title">Inventory Health Monitor</h2>
          <button className="btn btn-secondary btn-icon" onClick={fetchProducts} title="Refresh Data">
            <RefreshCw size={14} />
          </button>
        </div>

        <div className="table-container">
          {loading ? (
            <p style={{ textAlign: 'center', padding: '24px' }}>Loading inventory health...</p>
          ) : filteredProducts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px', color: 'var(--text-secondary)' }}>
              {filterMode === 'low_stock' ? (
                <div>
                  <CheckCircle size={48} style={{ color: 'var(--success)', marginBottom: '16px' }} />
                  <p>All products have healthy stock levels above 5 units!</p>
                </div>
              ) : (
                <p>No products found in catalog.</p>
              )}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Remaining Stock</th>
                  <th style={{ width: '30%' }}>Stock Health Meter</th>
                  <th>Replenish Inventory</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  // Determine stock percentages for visualization bar (say, 50 is a healthy max target value)
                  const targetLevel = 50;
                  const percentage = Math.min((product.stock_quantity / targetLevel) * 100, 100);
                  
                  let barColor = 'var(--success)';
                  let healthLabel = 'Healthy';
                  if (product.stock_quantity === 0) {
                    barColor = 'var(--danger)';
                    healthLabel = 'Out of Stock';
                  } else if (product.stock_quantity <= 5) {
                    barColor = 'var(--warning)';
                    healthLabel = 'Low Stock';
                  }

                  return (
                    <tr key={product.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{product.name}</div>
                        <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>ID: #{product.id}</div>
                      </td>
                      <td><span style={{ fontFamily: 'monospace', color: 'var(--accent-cyan)' }}>{product.sku}</span></td>
                      <td>
                        <strong style={{ fontSize: '15px' }}>{product.stock_quantity}</strong>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '4px' }}>units</span>
                      </td>
                      <td>
                        {/* Custom health progress bar */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-secondary)' }}>
                            <span>{healthLabel}</span>
                            <span>{product.stock_quantity} / {targetLevel} target</span>
                          </div>
                          <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '50px', overflow: 'hidden' }}>
                            <div style={{ width: `${percentage}%`, height: '100%', backgroundColor: barColor, borderRadius: '50px', transition: 'width 0.5s ease-out' }}></div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {/* Replenish controls */}
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input 
                            type="number" 
                            min="1"
                            className="form-control"
                            style={{ width: '90px', padding: '6px 10px' }}
                            placeholder="+ Add Qty"
                            value={replenishAmount[product.id] || ''}
                            onChange={(e) => handleReplenishChange(product.id, e.target.value)}
                          />
                          <button 
                            className="btn btn-secondary"
                            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                            onClick={() => handleReplenishSubmit(product)}
                          >
                            <ArrowUpCircle size={14} style={{ color: 'var(--accent-cyan)' }} />
                            Restock
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default InventoryStatus;
