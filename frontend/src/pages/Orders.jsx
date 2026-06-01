import React, { useState, useEffect } from 'react';
import { OrderService, CustomerService, ProductService } from '../services/api';
import { Plus, ShoppingCart, Trash2, ChevronDown, ChevronUp, AlertTriangle } from 'lucide-react';

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Expanded order ID tracker (for details drawer)
  const [expandedOrderId, setExpandedOrderId] = useState(null);

  // New Order Creation Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderItems, setOrderItems] = useState([{ product_id: '', quantity: 1 }]);
  const [formError, setFormError] = useState('');

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      OrderService.getAll(),
      CustomerService.getAll(),
      ProductService.getAll()
    ])
      .then(([ordersData, customersData, productsData]) => {
        setOrders(ordersData);
        setCustomers(customersData);
        setProducts(productsData);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to fetch data from API. Please verify services are online.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddOrderItem = () => {
    setOrderItems([...orderItems, { product_id: '', quantity: 1 }]);
  };

  const handleRemoveOrderItem = (index) => {
    const updated = [...orderItems];
    updated.splice(index, 1);
    setOrderItems(updated);
  };

  const handleItemChange = (index, field, value) => {
    const updated = [...orderItems];
    updated[index][field] = value;
    setOrderItems(updated);
    setFormError('');
  };

  const toggleExpandOrder = (id) => {
    if (expandedOrderId === id) {
      setExpandedOrderId(null);
    } else {
      setExpandedOrderId(id);
    }
  };

  // Calculate live total price of order being built
  const calculateLiveTotal = () => {
    let total = 0;
    orderItems.forEach((item) => {
      if (item.product_id) {
        const prod = products.find((p) => p.id === parseInt(item.product_id, 10));
        if (prod) {
          total += parseFloat(prod.price) * item.quantity;
        }
      }
    });
    return total;
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    setFormError('');
    setSuccess('');

    if (!selectedCustomerId) {
      setFormError('Please select a customer.');
      return;
    }

    if (orderItems.length === 0) {
      setFormError('Please add at least one product item.');
      return;
    }

    // Validate entries and stock levels pre-flight
    for (let i = 0; i < orderItems.length; i++) {
      const item = orderItems[i];
      if (!item.product_id) {
        setFormError('Ensure all item rows have a product selected.');
        return;
      }
      if (item.quantity <= 0) {
        setFormError('Product quantity must be greater than zero.');
        return;
      }

      const product = products.find((p) => p.id === parseInt(item.product_id, 10));
      if (product && product.stock_quantity < item.quantity) {
        setFormError(`Insufficient stock for '${product.name}'. Available: ${product.stock_quantity}, Requested: ${item.quantity}.`);
        return;
      }
    }

    const payload = {
      customer_id: parseInt(selectedCustomerId, 10),
      items: orderItems.map((item) => ({
        product_id: parseInt(item.product_id, 10),
        quantity: parseInt(item.quantity, 10)
      }))
    };

    OrderService.create(payload)
      .then((res) => {
        setSuccess(`Order #ORD-${String(res.id).padStart(4, '0')} placed successfully.`);
        setSelectedCustomerId('');
        setOrderItems([{ product_id: '', quantity: 1 }]);
        fetchData(); // reload lists and update stock values
        setTimeout(() => setSuccess(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        const errMsg = err.response?.data?.detail || 'Failed to place order. Database error occurred.';
        setFormError(errMsg);
      });
  };

  return (
    <div>
      {success && <div className="alert alert-success">{success}</div>}
      {error && <div className="alert alert-error"><AlertTriangle />{error}</div>}

      <div className="order-builder-layout">
        {/* Order Builder Form */}
        <div className="glass-card">
          <div className="table-header">
            <h2 className="table-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart style={{ color: 'var(--accent-cyan)' }} /> Create New Order
            </h2>
          </div>

          <form onSubmit={handlePlaceOrder} style={{ marginTop: '16px' }}>
            {formError && (
              <div className="alert alert-error" style={{ padding: '10px 14px', fontSize: '13px' }}>
                {formError}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Select Customer</label>
              <select 
                className="form-control"
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
              >
                <option value="">-- Choose Customer --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Order Items</span>
                <button type="button" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '12px' }} onClick={handleAddOrderItem}>
                  + Add Item
                </button>
              </label>

              <div className="order-items-list">
                {orderItems.map((item, index) => {
                  const selectedProd = products.find((p) => p.id === parseInt(item.product_id, 10));
                  return (
                    <div key={index} className="order-item-row">
                      {/* Product Selector */}
                      <select
                        className="form-control"
                        value={item.product_id}
                        onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                      >
                        <option value="">Select Product...</option>
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} (Stock: {p.stock_quantity}) - ${parseFloat(p.price).toFixed(2)}
                          </option>
                        ))}
                      </select>

                      {/* Quantity input */}
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        className="form-control"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value, 10) || 1)}
                      />

                      {/* Line Item Valuation */}
                      <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                        {selectedProd ? `$${(parseFloat(selectedProd.price) * item.quantity).toFixed(2)}` : '$0.00'}
                      </span>

                      {/* Delete item row button */}
                      <button
                        type="button"
                        className="btn btn-danger btn-icon"
                        disabled={orderItems.length === 1}
                        onClick={() => handleRemoveOrderItem(index)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
              <div>
                <span style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Estimated Total: </span>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 800, color: 'var(--accent-cyan)', marginLeft: '6px' }}>
                  ${calculateLiveTotal().toFixed(2)}
                </span>
              </div>
              <button type="submit" className="btn btn-primary">Place Order</button>
            </div>
          </form>
        </div>

        {/* Order History */}
        <div className="glass-card">
          <div className="table-header">
            <h2 className="table-title">Order History Log</h2>
          </div>

          <div className="table-container">
            {loading ? (
              <p>Loading history...</p>
            ) : orders.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px' }}>No orders registered in system.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '16px' }}>
                {orders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  return (
                    <div 
                      key={order.id} 
                      style={{ 
                        border: '1px solid var(--border-color)', 
                        borderRadius: 'var(--border-radius)', 
                        padding: '16px',
                        backgroundColor: 'rgba(255,255,255,0.01)'
                      }}
                    >
                      <div 
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
                        onClick={() => toggleExpandOrder(order.id)}
                      >
                        <div>
                          <div style={{ fontWeight: 600, color: 'var(--accent-cyan)' }}>
                            #ORD-{String(order.id).padStart(4, '0')}
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                            Customer: {order.customer?.name}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 700 }}>${parseFloat(order.total_amount).toFixed(2)}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                              {new Date(order.created_at).toLocaleDateString()}
                            </div>
                          </div>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </div>
                      </div>

                      {/* Expanded Section showing individual items */}
                      {isExpanded && (
                        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                          <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '8px' }}>Line Items:</h4>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            {order.items?.map((item) => (
                              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '4px 0' }}>
                                <div>
                                  <span style={{ fontWeight: 500 }}>{item.product?.name || `Product #${item.product_id}`}</span>
                                  <span style={{ color: 'var(--text-muted)', marginLeft: '8px' }}>x {item.quantity}</span>
                                </div>
                                <div style={{ color: 'var(--text-secondary)' }}>
                                  ${parseFloat(item.price).toFixed(2)} / unit
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Orders;
