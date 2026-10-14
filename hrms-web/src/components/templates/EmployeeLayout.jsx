import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from '../organisms/Sidebar';
import TopBar from '../organisms/TopBar';
import './EmployeeLayout.css';

const EmployeeLayout = ({ children, title }) => {
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <div className="layout-container">
      <Sidebar 
        role="employee" 
        user={user} 
        onLogout={logout} 
        isOpen={isMobileMenuOpen} 
        onClose={closeMenu} 
      />
      <div className="layout-main">
        <TopBar title={title} onMenuToggle={toggleMenu} />
        <main className="layout-content">
          {children}
        </main>
      </div>
    </div>
  );
};

export default EmployeeLayout;
