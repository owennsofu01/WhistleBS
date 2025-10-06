import React from 'react';

const Footer: React.FC = () => (
  <footer className="bg-gray-100 text-center py-4 mt-10 border-t">
    <p>&copy; {new Date().getFullYear()} Whistleblowing System</p>
  </footer>
);

export default Footer;
