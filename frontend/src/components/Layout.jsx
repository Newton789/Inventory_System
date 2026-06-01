import React from 'react';
import Sidebar from './Sidebar';

const Layout = ({ children, currentPage, onNavigate, title, subtitle }) => {
  return (
    <div className="app-container">
      <Sidebar currentPage={currentPage} onNavigate={onNavigate} />
      <main className="main-content">
        <header className="main-header">
          <div className="header-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="header-actions">
            <span className="badge badge-success" style={{ padding: '8px 16px', fontSize: '13px' }}>
              ● API Online
            </span>
          </div>
        </header>
        {children}
      </main>
    </div>
  );
};

export default Layout;
