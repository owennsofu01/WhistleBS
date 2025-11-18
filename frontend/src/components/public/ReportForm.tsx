import React, { useState, useEffect } from "react";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { saveAs } from "file-saver";

interface FormData {
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  files: File[];
  assignedOfficer?: string;
}

interface FilePreview {
  file: File;
  url: string;
  type: "image" | "video" | "audio" | "other";
}

interface Officer {
  id: number;
  name: string;
  department: string;
}

const ReportForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    description: "",
    category: "",
    anonymous: true,
    name: "",
    email: "",
    personInvolved: "",
    files: [],
    assignedOfficer: "",
  });
  const [previews, setPreviews] = useState<FilePreview[]>([]);
  const [availableOfficers, setAvailableOfficers] = useState<Officer[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Fetch available officers
  useEffect(() => {
    const fetchOfficers = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/reports/officers");
        if (!res.ok) throw new Error(`Server returned ${res.status}`);
        const data: Officer[] = await res.json();
        setAvailableOfficers(data || []);
      } catch (err: any) {
        console.error("Failed to load officers:", err);
        setError("Unable to load officers. Please try again later.");
      }
    };
    fetchOfficers();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = () => {
    setFormData((prev) => ({
      ...prev,
      anonymous: !prev.anonymous,
      name: "",
      email: "",
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const filesArray = Array.from(e.target.files);
    setFormData((prev) => ({ ...prev, files: filesArray }));

    const previewsArray = filesArray.map((file) => {
      let type: "image" | "video" | "audio" | "other" = "other";
      if (file.type.startsWith("image/")) type = "image";
      else if (file.type.startsWith("video/")) type = "video";
      else if (file.type.startsWith("audio/")) type = "audio";
      return { file, url: URL.createObjectURL(file), type };
    });

    setPreviews(previewsArray);
  };

  useEffect(() => {
    return () => previews.forEach((preview) => URL.revokeObjectURL(preview.url));
  }, [previews]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");

    try {
      const formPayload = new FormData();
      formPayload.append("description", formData.description);
      formPayload.append("category", formData.category);
      formPayload.append("anonymous", String(formData.anonymous));

      if (!formData.anonymous) {
        formPayload.append("name", formData.name || "");
        formPayload.append("email", formData.email || "");
      }

      formPayload.append("person_involved", formData.personInvolved || "");

      let selectedOfficer: Officer | undefined;
      if (formData.assignedOfficer) {
        selectedOfficer = availableOfficers.find(
          (off) => off.id === Number(formData.assignedOfficer)
        );
        formPayload.append("assigned_officer_id", String(Number(formData.assignedOfficer)));
        formPayload.append("department_id", selectedOfficer ? String(selectedOfficer.department) : "");
      }

      formData.files.forEach((file) => formPayload.append("files", file));

      const res = await fetch("http://localhost:5000/api/reports", {
        method: "POST",
        body: formPayload,
      });

      if (!res.ok) throw new Error(`Failed to submit report: ${res.statusText}`);

      const data = await res.json();

      // Generate Word Document
      const doc = new Document({
        sections: [
          {
            properties: {},
            children: [
              new Paragraph({ children: [new TextRun({ text: "Whistleblowing Report", bold: true, size: 28 })] }),
              new Paragraph({ children: [new TextRun("")] }),
              new Paragraph({ children: [new TextRun(`Tracking Number: ${data.report.tracking_number}`)] }),
              new Paragraph({ children: [new TextRun(`Category: ${formData.category}`)] }),
              new Paragraph({ children: [new TextRun(`Description: ${formData.description}`)] }),
              new Paragraph({ children: [new TextRun(`Person Involved: ${formData.personInvolved || "Not specified"}`)] }),
              new Paragraph({ children: [new TextRun(`Anonymous: ${formData.anonymous ? "Yes" : "No"}`)] }),
              !formData.anonymous &&
                new Paragraph({ children: [new TextRun(`Complainant Name: ${formData.name}`)] }),
              !formData.anonymous &&
                new Paragraph({ children: [new TextRun(`Email: ${formData.email}`)] }),
              selectedOfficer &&
                new Paragraph({
                  children: [new TextRun(`Assigned Officer: ${selectedOfficer.name} (${selectedOfficer.department})`)],
                }),
              new Paragraph({ children: [new TextRun(`Status: ${data.report.status || "Pending"}`)] }),
              formData.files.length > 0 &&
                new Paragraph({ children: [new TextRun(`Attached Files: ${formData.files.map((f) => f.name).join(", ")}`)] }),
            ].filter(Boolean),
          },
        ],
      });

      const blob = await Packer.toBlob(doc);
      saveAs(blob, `report-${data.report.tracking_number}.docx`);

      alert(`✅ Report Submitted!\nTracking Number: ${data.report.tracking_number}`);

      setFormData({
        description: "",
        category: "",
        anonymous: true,
        name: "",
        email: "",
        personInvolved: "",
        files: [],
        assignedOfficer: "",
      });
      setPreviews([]);
    } catch (err: any) {
      console.error("Submit error:", err);
      setError(err.message || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white shadow-lg rounded-lg p-8 space-y-6 border border-gray-200">
      <h1 className="text-2xl font-bold text-gray-800 text-center mb-4">Submit a Whistleblowing Report</h1>

      {error && <p className="text-red-600 font-medium">{error}</p>}

      <div className="space-y-4">
        {/* Category */}
        <div>
          <label className="block font-semibold text-gray-700">Category</label>
          <select name="category" value={formData.category} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3">
            <option value="">Select Category</option>
            <option value="Fraud">Fraud</option>
            <option value="Harassment">Harassment</option>
            <option value="Corruption">Corruption</option>
            <option value="Misconduct">Misconduct</option>
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block font-semibold text-gray-700">Description</label>
          <textarea name="description" value={formData.description} onChange={handleChange} rows={5} className="w-full border border-gray-300 rounded-md p-3" placeholder="Provide a detailed description" />
        </div>

        {/* Person Involved */}
        <div>
          <label className="block font-semibold text-gray-700">Person Involved</label>
          <input type="text" name="personInvolved" value={formData.personInvolved} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3" placeholder="Enter name of the person involved" />
        </div>

        {/* Assigned Officer */}
        <div>
          <label className="block font-semibold text-gray-700">Assign Officer (Optional)</label>
          <select
            name="assignedOfficer"
            value={formData.assignedOfficer}
            onChange={handleChange}
            className="w-full border border-gray-300 rounded-md p-3"
          >
            <option value="">Select Officer</option>
            {availableOfficers.map((off) => (
              <option key={off.id} value={off.id}>
                {off.name} ({off.department})
              </option>
            ))}
          </select>
          {formData.assignedOfficer && (
            <p className="text-sm text-gray-500 mt-1">
              Department: {
                availableOfficers.find((off) => off.id === Number(formData.assignedOfficer))
                  ?.department || "Not specified"
              }
            </p>
          )}
        </div>

        {/* Anonymous */}
        <div className="flex items-center space-x-3 mt-2">
          <input type="checkbox" checked={formData.anonymous} onChange={handleCheckboxChange} className="h-5 w-5 text-blue-600 border-gray-300 rounded" />
          <label className="text-gray-700 font-medium">Submit Anonymously</label>
        </div>

        {!formData.anonymous && (
          <>
            <div>
              <label className="block font-semibold text-gray-700">Your Name</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3" />
            </div>
            <div>
              <label className="block font-semibold text-gray-700">Email</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full border border-gray-300 rounded-md p-3" />
            </div>
          </>
        )}

        {/* File Upload */}
        <div>
          <label className="block font-semibold text-gray-700">Attach Evidence</label>
          <input type="file" multiple accept="image/*,video/*,audio/*" onChange={handleFileChange} className="w-full text-gray-700" />
          {previews.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-3">
              {previews.map((preview, idx) => (
                <div key={idx} className="border rounded-md p-2 flex flex-col items-center justify-center bg-gray-50 shadow-sm">
                  {preview.type === "image" && <img src={preview.url} alt="preview" className="h-32 object-contain" />}
                  {preview.type === "video" && <video src={preview.url} controls className="h-32 w-full object-contain" />}
                  {preview.type === "audio" && <audio src={preview.url} controls className="w-full mt-2" />}
                  {preview.type === "other" && <p className="text-sm text-gray-600">{preview.file.name}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="button" onClick={handleSubmit} disabled={submitting} className={`w-full px-6 py-3 rounded-md text-white ${submitting ? "bg-gray-400" : "bg-green-600"}`}>
          {submitting ? "Submitting..." : "Submit Report"}
        </button>
      </div>
    </div>
  );
};

export default ReportForm;
