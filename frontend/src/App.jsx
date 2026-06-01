import React, { useState } from 'react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Customers from './pages/Customers';
import Orders from './pages/Orders';
import InventoryStatus from './pages/InventoryStatus';

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard');

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'products':
        return <Products />;
      case 'customers':
        return <Customers />;
      case 'orders':
        return <Orders />;
      case 'inventory':
        return <InventoryStatus />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  const getPageMeta = () => {
    switch (currentPage) {
      case 'dashboard':
        return {
          title: 'StockSync Dashboard',
          subtitle: 'Real-time overview of metrics, recent operations, and critical warnings.'
        };
      case 'products':
        return {
          title: 'Product Catalog',
          subtitle: 'Manage catalog items, pricing, SKUs, and view live stock quantities.'
        };
      case 'customers':
        return {
          title: 'Customer Directory',
          subtitle: 'Register new customers, manage contact details, and view accounts.'
        };
      case 'orders':
        return {
          title: 'Order Processing',
          subtitle: 'Create transactions with multi-product stock validations and view history.'
        };
      case 'inventory':
        return {
          title: 'Inventory Status Health',
          subtitle: 'View levels, filter critical low stock items, and replenish quantities.'
        };
      default:
        return {
          title: 'StockSync',
          subtitle: 'Inventory & Order Management System'
        };
    }
  };

  const meta = getPageMeta();

  return (
    <Layout
      currentPage={currentPage}
      onNavigate={setCurrentPage}
      title={meta.title}
      subtitle={meta.subtitle}
    >
      {renderPage()}
    </Layout>
  );
}

export default App;
