
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";
import { Download } from "lucide-react";

function HistoryDetails() {
  const { reviewId } = useParams();

  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    const fetchReview = async () => {
      try {
        const response = await api.get(`/history/${reviewId}`);
        setReview(response.data.review);
      } catch (err) {
        setError(
          err.response?.data?.error ||
            "Unable to load review details."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchReview();
  }, [reviewId]);

  const fileName =
    review?.project?.project_name || `review_${reviewId}`;

  const handleDownloadPDF = async () => {
    try {
      setDownloading(true);
      setDownloadError("");

      const response = await api.get(
        `/reports/${reviewId}/pdf`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: "application/pdf",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `${fileName.replace(/\.[^/.]+$/, "")}_review_report.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch {
      setDownloadError(
        "Unable to download PDF report. Please try again."
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 p-10 text-white">
        Loading review details...
      </div>
    );
  }

  if (error || !review) {
    return (
      <div className="min-h-screen bg-slate-950 p-10 text-white">
        <h1 className="text-2xl font-bold">
          {error || "Review not found."}
        </h1>

        <Link
          to="/history"
          className="mt-5 inline-block text-blue-400"
        >
          Back to History
        </Link>
      </div>
    );
  }

  const documentation = review.documentation || {};
  const findings = review.findings || [];

  const rawRating = Number(review.review_score);

  const qualityRating = Number.isFinite(rawRating)
    ? Math.round(
        Math.max(
          0,
          Math.min(100, rawRating <= 10 ? rawRating * 10 : rawRating)
        )
      )
    : null;

  // Detect the programming language.
  const language = (
    review.static_report_json?.language ||
    review.static_report_json?.code_metrics?.language ||
    review.project?.language ||
    fileName.split(".").pop() ||
    ""
  ).toLowerCase();

  const isPython = language === "python" || language === "py";

  const aiFindings = findings.filter(
    (finding) => finding.source === "ai"
  );

  const staticFindings = findings.filter(
    (finding) => finding.source !== "ai"
  );

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">
          Review Details
        </h1>

        <div className="mt-6">
          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-5 py-3 font-semibold hover:bg-green-700 disabled:opacity-50"
          >
            <Download size={20} />
            {downloading ? "Downloading..." : "Download PDF Report"}
          </button>

          {downloadError && (
            <p className="mt-3 text-sm text-red-400">
              {downloadError}
            </p>
          )}
        </div>

        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Review Information
          </h2>

          <p className="mt-3 text-slate-300">
            File Name:
            <span className="ml-2 font-semibold text-blue-400">
              {fileName}
            </span>
          </p>

          <p className="mt-3 text-slate-300">
            Review ID: {review.id}
          </p>

          <p className="mt-3 text-slate-300">
            Status: {review.status}
          </p>

          <p className="mt-3 text-slate-300">
            Quality Rating:
            <span className="ml-2 text-2xl font-bold text-blue-400">
              {qualityRating !== null ? `${qualityRating}/100` : "N/A"}
            </span>
          </p>

          <p className="mt-4 text-slate-300">
            Summary: {review.summary || "No summary available."}
          </p>

          <p className="mt-3 text-sm text-slate-400">
            Date:{" "}
            {review.created_at
              ? new Date(review.created_at).toLocaleString()
              : "Not available"}
          </p>
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            AI Detected Issues
          </h2>

          {aiFindings.length > 0 ? (
            aiFindings.map((finding) => (
              <div
                key={finding.id}
                className="mt-5 border-t border-slate-700 pt-4"
              >
                <h3 className="font-semibold">
                  {finding.issue}
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Severity: {finding.severity}
                </p>

                <p className="mt-2 text-slate-300">
                  {finding.explanation}
                </p>

                <p className="mt-3 text-sm text-blue-400">
                  Suggestion:{" "}
                  {finding.suggestion || "No suggestion available."}
                </p>

                {finding.line_number && (
                  <p className="mt-2 text-sm text-slate-400">
                    Line: {finding.line_number}
                  </p>
                )}
              </div>
            ))
          ) : (
            <p className="mt-4 text-slate-400">
              No AI issues recorded for this review.
            </p>
          )}
        </div>

        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-semibold">
            Static Analysis
          </h2>

          <p className="mt-4 text-slate-300">
            Pylint Score:{" "}
            {isPython ? review.pylint_score ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Maintainability Index:{" "}
            {isPython ? review.maintainability_index ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Cyclomatic Complexity:{" "}
            {isPython ? review.cyclomatic_complexity ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Total Lines of Code: {review.total_loc ?? "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Number of Functions:{" "}
            {isPython ? review.num_functions ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Number of Classes:{" "}
            {isPython ? review.num_classes ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Average Function Length:{" "}
            {isPython ? review.avg_function_length ?? "N/A" : "N/A"}
          </p>

          <p className="mt-3 text-slate-300">
            Static Findings: {staticFindings.length}
          </p>

          <p className="mt-3 text-slate-300">
            Documentation Data:{" "}
            {Object.keys(documentation).length} fields
          </p>
        </div>

        <Link
          to="/history"
          className="mt-8 inline-block rounded-lg bg-blue-600 px-5 py-3 font-semibold hover:bg-blue-700"
        >
          Back to History
        </Link>
      </div>
    </div>
  );
}

export default HistoryDetails;
