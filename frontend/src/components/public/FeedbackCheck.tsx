import React, { useState } from 'react';

const FeedbackPage: React.FC = () => {
  const [code, setCode] = useState('');

  const handleCheck = () => {
    alert(`Checked status for code: ${code}`);
  };

  return (
    <div className="max-w-md mx-auto bg-white shadow-md rounded p-6">
      <h2 className="text-2xl font-bold text-center text-blue-600 mb-4">Check Report Status</h2>
      <input type="text" placeholder="Enter report code" value={code} onChange={(e) => setCode(e.target.value)} className="w-full border rounded p-2 mb-3" />
      <button onClick={handleCheck} className="w-full bg-gray-600 text-white py-2 rounded hover:bg-gray-700">Check Status</button>
    </div>
  );
};

export default FeedbackPage;
