import React, { useState, useEffect } from 'react';
import { ProductService } from '../services/api';
import { Plus, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('add'); // 'add' or 'edit'
  const [selectedProductId, setSelectedProductId] = useState(null);
  
  // Form states
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formStock, setFormStock] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const fetchProducts = () => {
    setLoading(true);
    ProductService.getAll()
      .then((data) => {
        setProducts(data);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to fetch products. Check if your database connection is active.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const openAddModal = () => {
    setModalType('add');
    setSelectedProductId(null);
    setFormName('');
    setFormSku('');
    setFormPrice('');
    setFormStock('');
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setModalType('edit');
    setSelectedProductId(product.id);
    setFormName(product.name);
    setFormSku(product.sku);
    setFormPrice(String(product.price));
    setFormStock(String(product.stock_quantity));
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formName.trim()) errors.name = 'Product name is required';
    if (!formSku.trim()) errors.sku = 'SKU is required';
    else if (formSku.includes(' ')) errors.sku = 'SKU must not contain spaces';
    
    if (!formPrice) errors.price = 'Price is required';
    else if (isNaN(formPrice) || parseFloat(formPrice) < 0) errors.price = 'Price must be a positive number';
    
    if (formStock === '') errors.stock = 'Stock quantity is required';
    else if (isNaN(formStock) || !Number.isInteger(parseFloat(formStock)) || parseInt(formStock, 10) < 0) errors.stock = 'Stock must be a non-negative integer';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formName,
      sku: formSku.toUpperCase(),
      price: parseFloat(formPrice),
      stock_quantity: parseInt(formStock, 10),
    };

    const action = modalType === 'add' 
      ? ProductService.create(payload) 
      : ProductService.update(selectedProductId, payload);

    action
      .then((res) => {
        setSuccess(`Product '${res.name}' successfully ${modalType === 'add' ? 'created' : 'updated'}.`);
        setModalOpen(false);
        fetchProducts();
        setTimeout(() => setSuccess(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        const errMsg = err.response?.data?.detail || `Failed to save product. Check database configurations.`;
        setFormErrors({ apiError: errMsg });
      });
  };

  const handleDeleteProduct = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete '${name}'?`)) return;

    ProductService.delete(id)
      .then(() => {
        setSuccess(`Product '${name}' deleted successfully.`);
        fetchProducts();
        setTimeout(() => setSuccess(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        const errMsg = err.response?.data?.detail || 'Failed to delete product. It might be referenced by orders.';
        setError(errMsg);
        setTimeout(() => setError(''), 4000);
      });
  };

  return (
    <div>
      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error"><AlertTriangle />{error}</div>}

      <div className="glass-card">
        <div className="table-header">
          <h2 className="table-title">Product Catalog</h2>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} /> Add Product
          </button>
        </div>

        <div className="table-container">
          {loading ? (
            <p style={{ textAlign: 'center', padding: '24px' }}>Loading products...</p>
          ) : products.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No products in stock. Click 'Add Product' to register one.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product Name</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Stock Quantity</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  let stockStatus = 'In Stock';
                  let badgeClass = 'badge-success';
                  if (product.stock_quantity === 0) {
                    stockStatus = 'Out of Stock';
                    badgeClass = 'badge-danger';
                  } else if (product.stock_quantity <= 5) {
                    stockStatus = 'Low Stock';
                    badgeClass = 'badge-warning';
                  }

                  return (
                    <tr key={product.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{product.id}</td>
                      <td style={{ fontWeight: 500 }}>{product.name}</td>
                      <td><span style={{ fontFamily: 'monospace', color: 'var(--accent-cyan)' }}>{product.sku}</span></td>
                      <td>${parseFloat(product.price).toFixed(2)}</td>
                      <td>{product.stock_quantity} units</td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{stockStatus}</span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button 
                            className="btn btn-secondary btn-icon" 
                            title="Edit"
                            onClick={() => openEditModal(product)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            className="btn btn-danger btn-icon" 
                            title="Delete"
                            onClick={() => handleDeleteProduct(product.id, product.name)}
                          >
                            <Trash2 size={14} />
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

      {/* Edit / Add Modal Form */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="glass-card modal-container">
            <div className="modal-header">
              <h3 className="modal-title">{modalType === 'add' ? 'Register New Product' : 'Modify Product'}</h3>
              <button className="modal-close" onClick={() => setModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit}>
              {formErrors.apiError && (
                <div className="alert alert-error" style={{ padding: '10px 14px', fontSize: '13px' }}>
                  {formErrors.apiError}
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Product Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Core i7 Processor"
                />
                {formErrors.name && <div className="form-error">{formErrors.name}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Unique SKU</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={formSku}
                  onChange={(e) => setFormSku(e.target.value)}
                  placeholder="e.g. SKU-HW-102"
                />
                {formErrors.sku && <div className="form-error">{formErrors.sku}</div>}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Price ($)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    className="form-control" 
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    placeholder="0.00"
                  />
                  {formErrors.price && <div className="form-error">{formErrors.price}</div>}
                </div>

                <div className="form-group">
                  <label className="form-label">Initial Stock Level</label>
                  <input 
                    type="number" 
                    className="form-control" 
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    placeholder="0"
                  />
                  {formErrors.stock && <div className="form-error">{formErrors.stock}</div>}
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{modalType === 'add' ? 'Create Product' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
