// Example: frontend/src/pages/SuccessPage.jsx

import React from 'react';
import { useLocation } from 'react-router-dom';

const SuccessPage = () => {
    // Get caseId and authToken from the state passed by the ReportForm
    const location = useLocation();
    const { caseId, authToken } = location.state || {};

    // Critical instruction for the reporter
    if (!caseId || !authToken) {
        return (
            <div className="p-6 text-center text-red-500">
                Error: Submission credentials not found. Please contact support.
            </div>
        );
    }

    return (
        <div className="max-w-xl mx-auto p-8 bg-green-50 border border-green-300 rounded-lg shadow-lg text-center">
            <h2 className="text-3xl font-bold text-green-700 mb-4">Report Submitted Successfully!</h2>
            
            <p className="mb-6 text-lg font-semibold text-gray-800">
                You MUST save the following credentials to check your report status and receive follow-up questions.
            </p>
            
            <div className="bg-white p-6 border rounded-lg space-y-3 font-mono break-all">
                <p><strong>Case ID:</strong> <span className="text-lg text-red-600">{caseId}</span></p>
                <p><strong>Auth Token:</strong> <span className="text-lg text-red-600">{authToken}</span></p>
            </div>
            
            <p className="mt-6 text-sm text-gray-600">
                These credentials are your ONLY way to access the report anonymously. We do not store any contact information.
            </p>
        </div>
    );
};

export default SuccessPage;