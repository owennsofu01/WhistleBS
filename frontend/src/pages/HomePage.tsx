import React from 'react';
import ReportForm from '../components/public/ReportForm';


const HomePage: React.FC = () => (
  <div>
    <h1 className="text-3xl text-center font-bold text-blue-600 mb-6">Submit a Report</h1>
    <ReportForm />
  </div>
);

export default HomePage;
