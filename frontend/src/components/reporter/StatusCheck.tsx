// frontend/src/components/reporter/StatusCheck.jsx

import React from 'react';
import { useForm } from 'react-hook-form';

const StatusCheck = () => {
    const { register, handleSubmit } = useForm();

    const onSubmit = (data) => {
        // 1. Send Case ID and Auth Token to the backend: /api/v1/report/status
        // 2. Display the case status and any new messages from the CMS team
        console.log("Checking status for:", data);
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <h2 className="text-2xl font-semibold mb-4">Check Report Status</h2>
            <p className="mb-4 text-sm">Enter the unique Case ID and Auth Token you received upon submission.</p>
            
            <div className="mb-4">
                <label className="block text-gray-700">Case ID</label>
                <input type="text" {...register("caseId", { required: true })} className="w-full p-2 border rounded" />
            </div>
            
            <div className="mb-4">
                <label className="block text-gray-700">Auth Token</label>
                <input type="password" {...register("authToken", { required: true })} className="w-full p-2 border rounded" />
            </div>

            <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
                Check Status
            </button>
        </form>
    );
};

export default StatusCheck;