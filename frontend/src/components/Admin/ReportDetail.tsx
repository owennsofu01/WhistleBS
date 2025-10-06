import React from "react";
import { useParams, Link } from "react-router-dom";
import { FiArrowLeft, FiDownload, FiCheckCircle } from "react-icons/fi";

const ReportDetails: React.FC = () => {
  const { id } = useParams();

  // Temporary mock data (replace with API call later)
  const report = {
    id,
    title: "Bribery in Procurement Department",
    category: "Corruption",
    status: "Pending Review",
    description:
      "The complainant reported that procurement officers were soliciting bribes from suppliers to award contracts. Evidence includes recorded audio and scanned invoices.",
    anonymous: true,
    date: "2025-10-01",
    evidence: [
      { type: "image", name: "invoice.jpg", url: "/placeholder-image.jpg" },
      { type: "audio", name: "audio_recording.mp3", url: "/sample-audio.mp3" },
      { type: "video", name: "meeting_clip.mp4", url: "/sample-video.mp4" },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-gray-800">Report Details</h2>
          <Link
            to="/reports"
            className="flex items-center text-blue-600 hover:text-blue-800 font-medium"
          >
            <FiArrowLeft className="mr-2" /> Back to Reports
          </Link>
        </div>

        {/* Report Info */}
        <div className="bg-white rounded-lg shadow p-6 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <p>
              <strong className="text-gray-700">ID:</strong> {report.id}
            </p>
            <p>
              <strong className="text-gray-700">Date:</strong> {report.date}
            </p>
            <p>
              <strong className="text-gray-700">Category:</strong> {report.category}
            </p>
            <p>
              <strong className="text-gray-700">Anonymous:</strong>{" "}
              {report.anonymous ? "Yes" : "No"}
            </p>
          </div>

          <p>
            <strong className="text-gray-700">Title:</strong>{" "}
            <span className="text-gray-800 font-medium">{report.title}</span>
          </p>

          <p className="text-gray-700 leading-relaxed">
            <strong>Description:</strong> {report.description}
          </p>

          <div className="mt-2">
            <strong className="text-gray-700">Status:</strong>{" "}
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                report.status === "Pending Review"
                  ? "bg-yellow-100 text-yellow-700"
                  : report.status === "Reviewed"
                  ? "bg-green-100 text-green-700"
                  : "bg-blue-100 text-blue-700"
              }`}
            >
              {report.status}
            </span>
          </div>
        </div>

        {/* Evidence Section */}
        <div className="bg-white rounded-lg shadow p-6 mt-6">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">Evidence Files</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {report.evidence.map((file, index) => (
              <div
                key={index}
                className="border rounded-lg p-4 bg-gray-50 hover:shadow-md transition"
              >
                <p className="font-medium text-gray-700 mb-2">{file.name}</p>

                {file.type === "image" && (
                  <img
                    src={file.url}
                    alt={file.name}
                    className="rounded-md h-40 w-full object-cover"
                  />
                )}
                {file.type === "audio" && (
                  <audio controls className="w-full mt-2">
                    <source src={file.url} type="audio/mpeg" />
                  </audio>
                )}
                {file.type === "video" && (
                  <video controls className="w-full mt-2 rounded-md h-40">
                    <source src={file.url} type="video/mp4" />
                  </video>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-4 mt-8">
          <button className="flex items-center bg-green-600 text-white px-5 py-2 rounded-md hover:bg-green-700 transition">
            <FiCheckCircle className="mr-2" /> Mark as Reviewed
          </button>
          <button className="flex items-center bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition">
            <FiDownload className="mr-2" /> Download Evidence
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReportDetails;
