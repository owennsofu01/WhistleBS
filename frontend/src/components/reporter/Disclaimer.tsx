// frontend/src/components/reporter/Disclaimer.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';

const Disclaimer = () => {
    const navigate = useNavigate();

    const handleAccept = () => {
        // Upon acceptance, redirect to the main submission form
        navigate('/submit');
    };

    return (
        <div>
            <h2 className="text-2xl font-semibold mb-4">Confidentiality Agreement</h2>
            <p className="mb-4">By proceeding, you acknowledge and agree to the following:</p>
            <ul className="list-disc list-inside space-y-2 mb-6 text-sm">
                <li>Your report can be submitted **anonymously**.</li>
                <li>You are protected against **retaliation** as per company policy.</li>
                <li>Data will be handled securely, and all personal identifiers will be stripped.</li>
            </ul>
            <div className="flex justify-center">
                <button 
                    onClick={handleAccept}
                    className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
                >
                    I Understand and Wish to Proceed
                </button>
            </div>
        </div>
    );
};

export default Disclaimer;