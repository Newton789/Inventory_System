import React, { useState, useEffect } from 'react';
import { CustomerService } from '../services/api';
import { Plus, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('add'); // 'add' or 'edit'
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  
  // Form states
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const fetchCustomers = () => {
    setLoading(true);
    CustomerService.getAll()
      .then((data) => {
        setCustomers(data);
        setError('');
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to fetch customers. Verify that database container is running.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openAddModal = () => {
    setModalType('add');
    setSelectedCustomerId(null);
    setFormName('');
    setFormEmail('');
    setFormErrors({});
    setModalOpen(true);
  };

  const openEditModal = (customer) => {
    setModalType('edit');
    setSelectedCustomerId(customer.id);
    setFormName(customer.name);
    setFormEmail(customer.email);
    setFormErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formName.trim()) errors.name = 'Customer name is required';
    
    // Email regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formEmail.trim()) {
      errors.email = 'Email address is required';
    } else if (!emailRegex.test(formEmail.trim())) {
      errors.email = 'Please provide a valid email address';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      name: formName.trim(),
      email: formEmail.trim().toLowerCase(),
    };

    const action = modalType === 'add' 
      ? CustomerService.create(payload) 
      : CustomerService.update(selectedCustomerId, payload);

    action
      .then((res) => {
        setSuccess(`Customer '${res.name}' successfully ${modalType === 'add' ? 'registered' : 'updated'}.`);
        setModalOpen(false);
        fetchCustomers();
        setTimeout(() => setSuccess(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        const errMsg = err.response?.data?.detail || 'Failed to save customer data.';
        setFormErrors({ apiError: errMsg });
      });
  };

  const handleDeleteCustomer = (id, name) => {
    if (!window.confirm(`Are you sure you want to delete customer '${name}'?`)) return;

    CustomerService.delete(id)
      .then(() => {
        setSuccess(`Customer '${name}' record deleted.`);
        fetchCustomers();
        setTimeout(() => setSuccess(''), 4000);
      })
      .catch((err) => {
        console.error(err);
        const errMsg = err.response?.data?.detail || 'Failed to delete customer. They might have active order histories.';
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
          <h2 className="table-title">Customer Register</h2>
          <button className="btn btn-primary" onClick={openAddModal}>
            <Plus size={16} /> Add Customer
          </button>
        </div>

        <div className="table-container">
          {loading ? (
            <p style={{ textAlign: 'center', padding: '24px' }}>Loading customers...</p>
          ) : customers.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No customers registered. Click 'Add Customer' to register a new one.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer Name</th>
                  <th>Email Address</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((customer) => (
                  <tr key={customer.id}>
                    <td style={{ color: 'var(--text-muted)' }}>#{customer.id}</td>
                    <td style={{ fontWeight: 500 }}>{customer.name}</td>
                    <td><span style={{ color: 'var(--accent-cyan)' }}>{customer.email}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button 
                          className="btn btn-secondary btn-icon" 
                          title="Edit"
                          onClick={() => openEditModal(customer)}
                        >
                          <Edit2 size={14} />
                        </button>
                        <button 
                          className="btn btn-danger btn-icon" 
                          title="Delete"
                          onClick={() => handleDeleteCustomer(customer.id, customer.name)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
              <h3 className="modal-title">{modalType === 'add' ? 'Register New Customer' : 'Edit Customer Info'}</h3>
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
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Jane Doe"
                />
                {formErrors.name && <div className="form-error">{formErrors.name}</div>}
              </div>

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input 
                  type="email" 
                  className="form-control" 
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="e.g. jane.doe@example.com"
                />
                {formErrors.email && <div className="form-error">{formErrors.email}</div>}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{modalType === 'add' ? 'Register Customer' : 'Save Changes'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;
