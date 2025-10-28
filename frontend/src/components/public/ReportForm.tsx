import React, { useState, useEffect } from 'react';

interface FormData {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  files: File[];
  assignedOfficer?: string;
  trackingNumber?: string;
  status?: string;
}

interface FilePreview {
  file: File;
  url: string;
  type: 'image' | 'video' | 'audio' | 'other';
}

interface Officer {
  name: string;
  department: string;
  isAvailable: boolean;
}

interface Report extends FormData {
  trackingNumber: string;
  status: string;
}

const officers: Officer[] = [
  { name: "John Banda", department: "Legal", isAvailable: true },
  { name: "Mary Phiri", department: "Audit", isAvailable: false },
  { name: "Brian Zulu", department: "Credit", isAvailable: true },
  { name: "Linda Mwale", department: "Legal", isAvailable: true },
];

const ReportFormWizard: React.FC = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category: '',
    anonymous: true,
    name: '',
    email: '',
    personInvolved: '',
    files: [],
    assignedOfficer: '',
  });
  const [previews, setPreviews] = useState<FilePreview[]>([]);
  const [availableOfficers, setAvailableOfficers] = useState<Officer[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  // Load existing reports from form.json and filter available officers
  useEffect(() => {
    fetch('/form.json')
      .then(res => res.json())
      .then(data => setReports(data))
      .catch(err => console.error('Error loading form.json:', err));

    const filtered = officers.filter(off => off.isAvailable);
    setAvailableOfficers(filtered);
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = () => {
    setFormData(prev => ({
      ...prev,
      anonymous: !prev.anonymous,
      name: '',
      email: '',
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setFormData(prev => ({ ...prev, files: filesArray }));

      const previewsArray = filesArray.map((file) => {
        let type: 'image' | 'video' | 'audio' | 'other' = 'other';
        if (file.type.startsWith('image/')) type = 'image';
        else if (file.type.startsWith('video/')) type = 'video';
        else if (file.type.startsWith('audio/')) type = 'audio';
        return { file, url: URL.createObjectURL(file), type };
      });
      setPreviews(previewsArray);
    }
  };

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  const handleNext = () => { if (step < 4) setStep(step + 1); };
  const handleBack = () => { if (step > 1) setStep(step - 1); };

  const generateTrackingNumber = (): string => {
    const prefix = "TRK";
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `${prefix}-${timestamp}-${randomPart}`;
  };

  const handleSubmit = () => {
    const trackingNumber = generateTrackingNumber();
    const assigned = formData.assignedOfficer ? formData.assignedOfficer : "HR";

    const newReport: Report = { ...formData, trackingNumber, status: 'Submitted', assignedOfficer: assigned };

    const updatedReports = [...reports, newReport];
    setReports(updatedReports);

    alert(`✅ Report Submitted Successfully!\nTracking Number: ${trackingNumber}\nAssigned Officer: ${assigned}`);

    // Reset form
    setFormData({
      title: '',
      description: '',
      category: '',
      anonymous: true,
      name: '',
      email: '',
      personInvolved: '',
      files: [],
      assignedOfficer: '',
    });
    setPreviews([]);
    setStep(1);
  };

  // Download as DOC file
  const downloadDOC = () => {
    let content = '';
    reports.forEach((r, idx) => {
      content += `Report ${idx + 1}\n`;
      content += `Title: ${r.title}\n`;
      content += `Description: ${r.description}\n`;
      content += `Category: ${r.category}\n`;
      content += `Person Involved: ${r.personInvolved || 'Not specified'}\n`;
      content += `Assigned Officer: ${r.assignedOfficer || 'HR'}\n`;
      content += `Anonymous: ${r.anonymous ? 'Yes' : 'No'}\n`;
      if (!r.anonymous) {
        content += `Name: ${r.name}\n`;
        content += `Email: ${r.email}\n`;
      }
      content += `Tracking Number: ${r.trackingNumber}\n`;
      content += `Status: ${r.status}\n\n`;
    });

    const blob = new Blob([content], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'reports.doc';
    link.click();
  };

  // --- Step Components ---
  const Step1 = () => (
    <div className="space-y-4">
      <div>
        <label className="block font-semibold text-gray-700">Category</label>
        <select name="category" value={formData.category} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition">
          <option value="">Select Category</option>
          <option value="Fraud">Fraud</option>
          <option value="Harassment">Harassment</option>
          <option value="Corruption">Corruption</option>
          <option value="Misconduct">Misconduct</option>
        </select>
      </div>
      <div>
        <label className="block font-semibold text-gray-700">Description</label>
        <textarea name="description" rows={5} value={formData.description} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition" placeholder="Provide a detailed description" />
      </div>
      <div>
        <label className="block font-semibold text-gray-700">Person Involved</label>
        <input type="text" name="personInvolved" value={formData.personInvolved || ''} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition" placeholder="Enter name of the person involved" />
      </div>
    </div>
  );

  const Step2 = () => (
    <div className="space-y-4">
      <div>
        <label className="block font-semibold text-gray-700">Assign Officer (Optional)</label>
        <select
          name="assignedOfficer"
          value={formData.assignedOfficer || ""}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
        >
          <option value="">Select Officer</option>
          {availableOfficers.map((officer, idx) => (
            <option key={idx} value={officer.name}>
              {officer.name} ({officer.department})
            </option>
          ))}
        </select>
      </div>

      {!formData.anonymous && (
        <div className="space-y-3">
          <div>
            <label className="block font-semibold text-gray-700">Your Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition" placeholder="Enter your name" />
          </div>
          <div>
            <label className="block font-semibold text-gray-700">Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition" placeholder="Enter your email" />
          </div>
        </div>
      )}

      <div className="flex items-center space-x-3 mt-2">
        <input type="checkbox" checked={formData.anonymous} onChange={handleCheckboxChange} className="h-5 w-5 text-blue-600 focus:ring-2 focus:ring-blue-500 border-gray-300 rounded" />
        <label className="text-gray-700 font-medium">Submit Anonymously</label>
      </div>
    </div>
  );

  const Step3 = () => (
    <div className="space-y-4">
      <label className="block font-semibold text-gray-700">Attach Evidence (Image, Video, Audio)</label>
      <input type="file" multiple accept="image/*,video/*,audio/*" onChange={handleFileChange} className="w-full text-gray-700" />
      {previews.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
          {previews.map((preview, idx) => (
            <div key={idx} className="border rounded-md p-2 flex flex-col items-center justify-center bg-gray-50 shadow-sm">
              {preview.type === 'image' && <img src={preview.url} alt="preview" className="h-32 object-contain" />}
              {preview.type === 'video' && <video src={preview.url} controls className="h-32 w-full object-contain" />}
              {preview.type === 'audio' && <audio src={preview.url} controls className="w-full mt-2" />}
              {preview.type === 'other' && <p className="text-sm text-gray-600">{preview.file.name}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const Step4 = () => (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-gray-700">Review Your Report</h2>
      <p><strong>Title:</strong> {formData.title}</p>
      <p><strong>Description:</strong> {formData.description}</p>
      <p><strong>Category:</strong> {formData.category}</p>
      <p><strong>Person Involved:</strong> {formData.personInvolved || 'Not specified'}</p>
      <p><strong>Assigned Officer:</strong> {formData.assignedOfficer || 'HR'}</p>
      <p><strong>Anonymous:</strong> {formData.anonymous ? 'Yes' : 'No'}</p>
      {!formData.anonymous && (
        <>
          <p><strong>Name:</strong> {formData.name}</p>
          <p><strong>Email:</strong> {formData.email}</p>
        </>
      )}
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-lg p-8 space-y-6 border border-gray-200">
      <h1 className="text-2xl font-bold text-gray-800 text-center mb-4">Submit a Whistleblowing Report</h1>

      {/* Keep all steps mounted but toggle visibility */}
      <div className={step === 1 ? "block" : "hidden"}><Step1 /></div>
      <div className={step === 2 ? "block" : "hidden"}><Step2 /></div>
      <div className={step === 3 ? "block" : "hidden"}><Step3 /></div>
      <div className={step === 4 ? "block" : "hidden"}><Step4 /></div>

      <div className="flex justify-between mt-6">
        {step > 1 ? (
          <button type="button" onClick={handleBack} className="px-6 py-2 bg-gray-200 text-gray-700 font-medium rounded-md hover:bg-gray-300 transition">Back</button>
        ) : <div></div>}

        {step < 4 ? (
          <button type="button" onClick={handleNext} className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition">Next</button>
        ) : (
          <button type="button" onClick={handleSubmit} className="px-6 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700 transition">Submit Report</button>
        )}
      </div>

      <div className="flex justify-center mt-4">
        <button onClick={downloadDOC} className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 transition">Download DOC File</button>
      </div>

      <div className="mt-4 text-center text-gray-500">Step {step} of 4</div>
    </div>
  );
};

export default ReportFormWizard;
