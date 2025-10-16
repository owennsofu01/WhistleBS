import React from 'react';
import { Link } from 'react-router-dom';

const Header: React.FC = () => {
  // Example: assume login info is stored in localStorage under "user"
  const isLoggedIn = !!localStorage.getItem('user');

  // Hide header if logged in
  if (isLoggedIn) return null;

  return (
    <header className="bg-blue-600 text-white p-4 shadow-md">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="text-xl font-bold">Whistleblowing System</Link>
        <nav className="space-x-4">
          <Link to="/" className="hover:underline">Home</Link>
          <Link to="/feedback" className="hover:underline">Feedback</Link>
          <Link to="/login" className="hover:underline">Login</Link>
        </nav>
      </div>
    </header>
  );
};

export default Header;
