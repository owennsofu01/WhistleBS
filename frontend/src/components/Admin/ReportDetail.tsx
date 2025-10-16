import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { FiArrowLeft, FiDownload } from "react-icons/fi";

interface ReportFile {
  type?: string;
  name?: string;
  url?: string;
}

interface StatusHistory {
  status: string;
  updatedBy: string;
  date: string;
}

interface Report {
  title: string;
  description: string;
  category: string;
  anonymous: boolean;
  name?: string;
  email?: string;
  personInvolved?: string;
  files?: ReportFile[];
  trackingNumber: string;
  assignedOfficer?: string;
  department?: string;
  status: string;
  statusHistory?: StatusHistory[];
}

interface Officer {
  name: string;
  department: string;
  isAvailable: boolean;
}

interface Props {
  loggedInOfficer: string;
}

const availableOfficers: Officer[] = [
  { name: "John Banda", department: "Legal", isAvailable: true },
  { name: "Mary Phiri", department: "Audit", isAvailable: false },
  { name: "Brian Zulu", department: "Credit", isAvailable: true },
  { name: "Linda Mwale", department: "Legal", isAvailable: true },
];

const ReportDetails: React.FC<Props> = ({ loggedInOfficer }) => {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<Report | null>(null);
  const [status, setStatus] = useState("");
  const [transferTo, setTransferTo] = useState("");

  useEffect(() => {
    fetch("/form.json")
      .then((res) => res.json())
      .then((data: any[]) => {
        const formatted = data.map((r) => ({
          ...r,
          personInvolved: r["person-involed"],
        }));
        const found = formatted.find(
          (r) =>
            r.trackingNumber === id &&
            (r.assignedOfficer?.toLowerCase() === loggedInOfficer.toLowerCase() ||
              r.assignedOfficer)
        );
        if (found) {
          setReport(found);
          setStatus(found.status || "Submitted");
        } else {
          setReport(null);
        }
      })
      .catch((err) => console.error("Error loading form.json:", err));
  }, [id, loggedInOfficer]);

  if (!report) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-gray-100">
        <p className="text-xl text-red-600">
          No report found or you are not assigned to this case.
        </p>
      </div>
    );
  }

  const isAssigned =
    report.assignedOfficer?.toLowerCase() === loggedInOfficer.toLowerCase();

  const handleStatusChange = (newStatus: string) => {
    setStatus(newStatus);
  };

  const handleSaveStatus = () => {
    if (!report) return;
    const updatedReport: Report = {
      ...report,
      status,
      statusHistory: [
        ...(report.statusHistory || []),
        { status, updatedBy: loggedInOfficer, date: new Date().toISOString() },
      ],
    };
    setReport(updatedReport);
    alert(`✅ Status updated to "${status}"`);
  };

  const handleTransfer = () => {
    if (!transferTo) return alert("Please select an officer to transfer the case.");
    const updatedReport: Report = {
      ...report,
      assignedOfficer: transferTo,
      statusHistory: [
        ...(report.statusHistory || []),
        {
          status: "Transferred",
          updatedBy: loggedInOfficer,
          date: new Date().toISOString(),
        },
      ],
    };
    setReport(updatedReport);
    alert(`✅ Case transferred to ${transferTo}`);
  };

  const handleDownload = (fileUrl: string = "", fileName: string = "file") => {
    if (!fileUrl) return;
    const link = document.createElement("a");
    link.href = fileUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <h2 className="text-3xl font-bold text-gray-800">Report Details</h2>
          <Link
            to="/reports"
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            <FiArrowLeft className="mr-2" /> Back to Reports
          </Link>
        </div>

        {/* Summary */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-4">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Tracking Number</span>
              <span className="text-gray-800 font-semibold">{report.trackingNumber}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Title</span>
              <span className="text-gray-800 font-semibold">{report.title}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Category</span>
              <span className="text-gray-800">{report.category}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Department</span>
              <span className="text-gray-800">{report.department || "Not specified"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Anonymous</span>
              <span className="text-gray-800">{report.anonymous ? "Yes" : "No"}</span>
            </div>
            {!report.anonymous && (
              <>
                <div className="flex flex-col">
                  <span className="text-gray-500 font-medium">Complainant Name</span>
                  <span className="text-gray-800">{report.name || "-"}</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-gray-500 font-medium">Complainant Email</span>
                  <span className="text-gray-800">{report.email || "-"}</span>
                </div>
              </>
            )}
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Person Involved</span>
              <span className="text-gray-800">{report.personInvolved || "-"}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-gray-500 font-medium">Status</span>
              {isAssigned ? (
                <>
                  <select
                    value={status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="border px-3 py-1 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mt-1"
                  >
                    <option value="Submitted">Submitted</option>
                    <option value="Pending">Pending</option>
                    <option value="Under Investigation">Under Investigation</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                  <button
                    onClick={handleSaveStatus}
                    className="mt-2 px-4 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 transition"
                  >
                    Save Status
                  </button>
                </>
              ) : (
                <span className="text-gray-800 font-semibold">{status}</span>
              )}
            </div>
          </div>
        </div>

        {/* Transfer */}
        {isAssigned && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-2">Transfer Case</h3>
            <select
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              className="border px-3 py-1 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 mt-1"
            >
              <option value="">Select Officer</option>
              {availableOfficers
                .filter((off) => off.name !== report.assignedOfficer)
                .map((off, idx) => (
                  <option key={idx} value={off.name}>
                    {off.name} ({off.department})
                  </option>
                ))}
            </select>
            <button
              onClick={handleTransfer}
              className="mt-2 px-4 py-1 bg-orange-600 text-white rounded-md hover:bg-orange-700 transition"
            >
              Transfer Case
            </button>
          </div>
        )}

        {/* Description */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-2">Description</h3>
          <p className="text-gray-700 leading-relaxed">{report.description}</p>
        </div>

        {/* Evidence Files */}
        {report.files && report.files.length > 0 && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-xl font-semibold text-gray-800 mb-4">Evidence Files</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.files.map((file, index) => (
                <div
                  key={index}
                  className="border rounded-lg p-4 bg-gray-50 hover:shadow-md transition flex flex-col"
                >
                  <p className="font-medium text-gray-700 mb-2">{file.name || "File"}</p>
                  {file.type === "image" && file.url && (
                    <img
                      src={file.url}
                      alt={file.name}
                      className="rounded-md h-40 w-full object-cover mb-2"
                    />
                  )}
                  {file.type === "audio" && file.url && (
                    <audio controls className="w-full mb-2">
                      <source src={file.url} type="audio/mpeg" />
                    </audio>
                  )}
                  {file.type === "video" && file.url && (
                    <video controls className="w-full mb-2 rounded-md h-40">
                      <source src={file.url} type="video/mp4" />
                    </video>
                  )}
                  {file.url && (
                    <button
                      onClick={() => handleDownload(file.url, file.name || "file")}
                      className="mt-auto bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 flex items-center justify-center gap-1"
                    >
                      <FiDownload /> Download
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Status History */}
        {report.statusHistory && report.statusHistory.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-4 mt-4">
            <h4 className="font-semibold text-gray-700 mb-2">Status History</h4>
            <ul className="space-y-1 text-gray-800 text-sm">
              {report.statusHistory.map((item, idx) => (
                <li key={idx}>
                  {new Date(item.date).toLocaleString()}: <strong>{item.status}</strong> by {item.updatedBy}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportDetails;
