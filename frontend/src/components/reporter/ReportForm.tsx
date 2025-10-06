// frontend/src/components/reporter/ReportForm.jsx

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ReportForm = () => {
    // 1. Setup Form Hook
    const { 
        register, 
        handleSubmit, 
        formState: { errors, isSubmitting } 
    } = useForm();
    
    const navigate = useNavigate();
    const [submitError, setSubmitError] = useState(null);

    // 2. Form Submission Logic
    const onSubmit = async (data) => {
        setSubmitError(null); // Clear previous errors
        try {
            // Send data to your Golang API endpoint
            const response = await axios.post('http://localhost:8080/api/v1/report/submit', data);
            
            // Assuming the backend returns a successful 200/201 response with ID and Token
            const { case_id, auth_token } = response.data;

            // Redirect the user to a success page or display a modal
            navigate('/success', { 
                state: { 
                    caseId: case_id, 
                    authToken: auth_token 
                } 
            });

        } catch (error) {
            console.error('Submission error:', error);
            // Display a user-friendly error message
            setSubmitError("Failed to submit the report. Please check your connection and try again.");
        }
    };

    // 3. Render Form UI
    return (
        <div className="report-form-card">
            <h2 className="text-3xl font-bold mb-6 text-gray-800">Submit Confidential Report</h2>
            <p className="mb-6 text-sm text-gray-600">
                Provide as much detail as possible. You will receive an ID and Token to check the status of your report securely.
            </p>

            {submitError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                    {submitError}
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                
                {/* 1. Category Field */}
                <div>
                    <label htmlFor="category" className="block font-medium text-gray-700 required">Incident Category</label>
                    <select
                        id="category"
                        {...register("category", { required: "Please select an incident category." })}
                        className={`w-full p-3 border rounded-lg ${errors.category ? 'border-red-500' : 'border-gray-300'}`}
                    >
                        <option value="">-- Select Incident Type --</option>
                        <option value="Fraud">Financial Fraud / Misconduct</option>
                        <option value="Harassment">Workplace Harassment / Discrimination</option>
                        <option value="Safety">Safety Violation / Hazard</option>
                        <option value="Ethics">Ethics / Code of Conduct Violation</option>
                        <option value="Other">Other</option>
                    </select>
                    {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>}
                </div>

                {/* 2. Narrative Field (Crucial Data) */}
                <div>
                    <label htmlFor="narrative" className="block font-medium text-gray-700 required">Detailed Narrative</label>
                    <textarea
                        id="narrative"
                        {...register("narrative", { 
                            required: "The report narrative is required.",
                            minLength: { value: 50, message: "Please provide at least 50 characters of detail." }
                        })}
                        rows="8"
                        placeholder="Describe what happened, when, where, and who was involved. Do NOT include your name."
                        className={`w-full p-3 border rounded-lg resize-y ${errors.narrative ? 'border-red-500' : 'border-gray-300'}`}
                    />
                    {errors.narrative && <p className="text-red-500 text-sm mt-1">{errors.narrative.message}</p>}
                </div>
                
                {/* 3. Date and Location (Optional but helpful) */}
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label htmlFor="incidentDate" className="block font-medium text-gray-700">Date of Incident</label>
                        <input
                            type="date"
                            id="incidentDate"
                            {...register("incidentDate")}
                            className="w-full p-3 border rounded-lg border-gray-300"
                        />
                    </div>
                    <div>
                        <label htmlFor="location" className="block font-medium text-gray-700">Location</label>
                        <input
                            type="text"
                            id="location"
                            {...register("location")}
                            placeholder="Building name, department, or city"
                            className="w-full p-3 border rounded-lg border-gray-300"
                        />
                    </div>
                </div>

                {/* 4. Submission Button */}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-red-700 hover:bg-red-800 text-white font-bold py-3 rounded-lg transition duration-200 disabled:opacity-50"
                >
                    {isSubmitting ? 'Submitting...' : 'Submit Report Confidentially'}
                </button>
            </form>
        </div>
    );
};

export default ReportForm;