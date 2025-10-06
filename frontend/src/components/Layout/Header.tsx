import React from 'react';
import { Link } from 'react-router-dom';

const Header: React.FC = () => (
  <header className="bg-blue-600 text-white p-4 shadow-md">
    <div className="container mx-auto flex justify-between items-center">
      <Link to="/" className="text-xl font-bold">Whistleblowing System</Link>
      <nav className="space-x-4">
        <Link to="/" className="hover:underline">Home</Link>
        <Link to="/feedback" className="hover:underline">Feedback</Link>
        <Link to="/admin" className="hover:underline">Admin</Link>
        <Link to="/officer" className="hover:underline">Officer</Link>
      </nav>
    </div>
  </header>
);

export default Header;
