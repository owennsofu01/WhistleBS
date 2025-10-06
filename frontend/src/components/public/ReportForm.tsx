import React, { useState, useEffect } from 'react';

interface FormData {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  files: File[];
}

interface FilePreview {
  file: File;
  url: string;
  type: 'image' | 'video' | 'audio' | 'other';
}

const ReportFormWizard: React.FC = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormData>({
    title: '',
    description: '',
    category: '',
    anonymous: true,
    name: '',
    files: [],
  });
  const [previews, setPreviews] = useState<FilePreview[]>([]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleCheckboxChange = () => {
    setFormData({ ...formData, anonymous: !formData.anonymous, name: '' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setFormData({ ...formData, files: filesArray });

      const previewsArray = filesArray.map((file) => {
        let type: 'image' | 'video' | 'audio' | 'other' = 'other';
        if (file.type.startsWith('image/')) type = 'image';
        else if (file.type.startsWith('video/')) type = 'video';
        else if (file.type.startsWith('audio/')) type = 'audio';

        return {
          file,
          url: URL.createObjectURL(file),
          type,
        };
      });
      setPreviews(previewsArray);
    }
  };

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleSubmit = () => {
    alert(`Report Submitted!\nTitle: ${formData.title}\nCategory: ${formData.category}\nAnonymous: ${formData.anonymous}\nFiles: ${formData.files.map(f => f.name).join(', ')}\nName: ${formData.name || 'Anonymous'}`);
    
    setFormData({
      title: '',
      description: '',
      category: '',
      anonymous: true,
      name: '',
      files: [],
    });
    setPreviews([]);
    setStep(1);
  };

  // Step Components
  const Step1 = () => (
    <div className="space-y-4">
      <div>
        <label className="block font-semibold text-gray-700">Title</label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          placeholder="Enter report title"
          required
        />
      </div>
      <div>
        <label className="block font-semibold text-gray-700">Description</label>
        <textarea
          name="description"
          rows={5}
          value={formData.description}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          placeholder="Provide a detailed description"
          required
        />
      </div>
    </div>
  );

  const Step2 = () => (
    <div className="space-y-4">
      <div>
        <label className="block font-semibold text-gray-700">Category</label>
        <select
          name="category"
          value={formData.category}
          onChange={handleChange}
          className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          required
        >
          <option value="">Select Category</option>
          <option value="Fraud">Fraud</option>
          <option value="Harassment">Harassment</option>
          <option value="Corruption">Corruption</option>
          <option value="Misconduct">Misconduct</option>
        </select>
      </div>

      {!formData.anonymous && (
        <div>
          <label className="block font-semibold text-gray-700">Your Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-md p-3 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            placeholder="Enter your name"
            required={!formData.anonymous}
          />
        </div>
      )}

      <div className="flex items-center space-x-3 mt-2">
        <input
          type="checkbox"
          checked={formData.anonymous}
          onChange={handleCheckboxChange}
          className="h-5 w-5 text-blue-600 focus:ring-2 focus:ring-blue-500 border-gray-300 rounded"
        />
        <label className="text-gray-700 font-medium">Submit Anonymously</label>
      </div>
    </div>
  );

  const Step3 = () => (
    <div className="space-y-4">
      <label className="block font-semibold text-gray-700">Attach Evidence (Image, Video, Audio)</label>
      <input
        type="file"
        multiple
        accept="image/*,video/*,audio/*"
        onChange={handleFileChange}
        className="w-full text-gray-700"
      />
      {previews.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
          {previews.map((preview, idx) => (
            <div
              key={idx}
              className="border rounded-md p-2 flex flex-col items-center justify-center bg-gray-50 shadow-sm"
            >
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
      <p><strong>Anonymous:</strong> {formData.anonymous ? 'Yes' : 'No'}</p>
      {!formData.anonymous && <p><strong>Name:</strong> {formData.name}</p>}
      {previews.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
          {previews.map((preview, idx) => (
            <div key={idx} className="border rounded-md p-2 flex flex-col items-center bg-gray-50 shadow-sm">
              {preview.type === 'image' && <img src={preview.url} alt="preview" className="h-24 object-contain" />}
              {preview.type === 'video' && <video src={preview.url} controls className="h-24 w-full object-contain" />}
              {preview.type === 'audio' && <audio src={preview.url} controls className="w-full mt-2" />}
              {preview.type === 'other' && <p className="text-sm text-gray-600">{preview.file.name}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-lg p-8 space-y-6 border border-gray-200">
      <h1 className="text-2xl font-bold text-gray-800 text-center mb-4">Submit a Whistleblowing Report</h1>

      <div>
        {step === 1 && <Step1 />}
        {step === 2 && <Step2 />}
        {step === 3 && <Step3 />}
        {step === 4 && <Step4 />}
      </div>

      <div className="flex justify-between mt-6">
        {step > 1 ? (
          <button
            type="button"
            onClick={handleBack}
            className="px-6 py-2 bg-gray-200 text-gray-700 font-medium rounded-md hover:bg-gray-300 transition"
          >
            Back
          </button>
        ) : <div></div>}

        {step < 4 ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 transition"
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            className="px-6 py-2 bg-green-600 text-white font-medium rounded-md hover:bg-green-700 transition"
          >
            Submit Report
          </button>
        )}
      </div>

      <div className="mt-4 text-center text-gray-500">
        Step {step} of 4
      </div>
    </div>
  );
};

export default ReportFormWizard;
