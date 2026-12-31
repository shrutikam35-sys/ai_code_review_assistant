
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  GitCompareArrows,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  Minus,
  AlertCircle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";

import api from "../services/api";

function Comparison() {
  const navigate = useNavigate();

  const [reviews, setReviews] = useState([]);
  const [oldReviewId, setOldReviewId] = useState("");
  const [newReviewId, setNewReviewId] = useState("");
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState("");

  // Load review history when the page opens.
  useEffect(() => {
    let cancelled = false;

    const loadReviews = async () => {
      try {
        const response = await api.get("/history/");

        if (!cancelled) {
          setReviews(response.data.reviews || []);
          setError("");
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error ||
              "Unable to load review history."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, []);

  // Refresh review history manually.
  const fetchReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/history/");

      setReviews(response.data.reviews || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load review history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCompare = async (e) => {
    e.preventDefault();

    if (!oldReviewId || !newReviewId) {
      setError("Please select both reviews.");
      return;
    }

    if (oldReviewId === newReviewId) {
      setError("Please select two different reviews.");
      return;
    }

    try {
      setComparing(true);
      setError("");
      setComparison(null);

      const response = await api.get("/comparison/", {
        params: {
          old_review_id: oldReviewId,
          new_review_id: newReviewId,
        },
      });

      setComparison(response.data.comparison);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to compare the selected reviews."
      );
    } finally {
      setComparing(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "Date unavailable";
    return new Date(date).toLocaleString();
  };

  const getStatusIcon = (status) => {
    if (status === "improved") {
      return <ArrowUp size={18} className="text-green-400" />;
    }

    if (status === "regressed" || status === "decreased") {
      return <ArrowDown size={18} className="text-red-400" />;
    }

    if (status === "unchanged") {
      return <Minus size={18} className="text-slate-400" />;
    }

    return <AlertCircle size={18} className="text-yellow-400" />;
  };

  const getStatusColor = (status) => {
    if (status === "improved") return "text-green-400";

    if (status === "regressed" || status === "decreased") {
      return "text-red-400";
    }

    if (status === "unchanged") return "text-slate-300";

    return "text-yellow-400";
  };

  const metricLabels = {
    quality_score: "Quality Score",
    pylint_score: "Pylint Score",
    maintainability_index: "Maintainability Index",
    cyclomatic_complexity: "Cyclomatic Complexity",
    lines_of_code: "Lines of Code",
    functions: "Number of Functions",
    classes: "Number of Classes",
  };

  const renderMetricValue = (value) => {
    if (value === null || value === undefined) return "N/A";
    return Number(value).toFixed(2);
  };

  const getFindingKey = (finding, index) =>
    `${finding.issue}-${finding.severity}-${index}`;

  const getReviewNumber = (databaseId) => {
    const selectedReview = reviews.find(
      (review) =>
        String(review.id || review.review_id) === String(databaseId)
    );

    return selectedReview?.review_number ?? "N/A";
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">

        {/* Back to Dashboard */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-blue-500 hover:bg-slate-800 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3">
            <GitCompareArrows
              size={32}
              className="text-blue-400"
            />

            <h1 className="text-3xl font-bold">
              Repository Comparison
            </h1>
          </div>

          <p className="mt-3 text-slate-400">
            Compare two code reviews to track quality changes,
            identify new issues and measure improvements.
          </p>
        </div>

        {/* Selection */}
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="mb-5 text-xl font-semibold">
            Select Reviews to Compare
          </h2>

          {loading ? (
            <p className="text-slate-400">
              Loading review history...
            </p>
          ) : reviews.length < 2 ? (
            <div className="rounded-lg border border-yellow-700 bg-yellow-950/30 p-4 text-yellow-300">
              You need at least two completed code reviews
              before you can compare them.
            </div>
          ) : (
            <form onSubmit={handleCompare}>
              <div className="grid gap-5 md:grid-cols-2">

                {/* Previous Review */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Previous Review
                  </label>

                  <select
                    value={oldReviewId}
                    onChange={(e) => setOldReviewId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
                    required
                  >
                    <option value="">Select previous review</option>

                    {reviews.map((review) => {
                      const reviewId = review.id || review.review_id;

                      return (
                        <option
                          key={reviewId}
                          value={reviewId}
                          disabled={String(reviewId) === newReviewId}
                        >
                          Review #{review.review_number ?? "N/A"} -{" "}
                          {review.project?.project_name || "Code Review"}
                          {" | "}
                          Score: {review.review_score ?? "N/A"}
                          {" | "}
                          {formatDate(review.created_at)}
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Current Review */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-slate-300">
                    Current Review
                  </label>

                  <select
                    value={newReviewId}
                    onChange={(e) => setNewReviewId(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white"
                    required
                  >
                    <option value="">Select current review</option>

                    {reviews.map((review) => {
                      const reviewId = review.id || review.review_id;

                      return (
                        <option
                          key={reviewId}
                          value={reviewId}
                          disabled={String(reviewId) === oldReviewId}
                        >
                          Review #{review.review_number ?? "N/A"} -{" "}
                          {review.project?.project_name || "Code Review"}
                          {" | "}
                          Score: {review.review_score ?? "N/A"}
                          {" | "}
                          {formatDate(review.created_at)}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={comparing}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {comparing ? (
                    <>
                      <RefreshCw size={18} className="animate-spin" />
                      Comparing...
                    </>
                  ) : (
                    <>
                      <GitCompareArrows size={18} />
                      Compare Reviews
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={fetchReviews}
                  disabled={loading}
                  className="flex items-center gap-2 rounded-lg border border-slate-700 px-5 py-3 font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw size={18} />
                  Refresh Reviews
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Error */}
        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-lg border border-red-800 bg-red-950/30 p-4 text-red-300">
            <AlertCircle size={20} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {/* Comparison Results */}
        {comparison && (
          <div className="mt-8 space-y-6">

            {/* Overall Status */}
            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="text-xl font-semibold">
                Overall Comparison Result
              </h2>

              <div
                className={`mt-4 flex items-center gap-3 text-lg font-bold ${getStatusColor(comparison.overall_status)}`}
              >
                {getStatusIcon(comparison.overall_status)}

                {comparison.overall_status === "improved"
                  ? "Code Quality Improved"
                  : comparison.overall_status === "regressed"
                    ? "Code Quality Regressed"
                    : comparison.overall_status === "unchanged"
                      ? "Code Quality Unchanged"
                      : "Comparison Unavailable"}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-lg bg-slate-800 p-5">
                  <p className="text-sm text-slate-400">
                    Previous Quality Score
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {comparison.previous_review.review_score ?? "N/A"}
                    {comparison.previous_review.review_score !== null && "/100"}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Review #{getReviewNumber(comparison.previous_review.id)}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-800 p-5">
                  <p className="text-sm text-slate-400">
                    Current Quality Score
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {comparison.current_review.review_score ?? "N/A"}
                    {comparison.current_review.review_score !== null && "/100"}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    Review #{getReviewNumber(comparison.current_review.id)}
                  </p>
                </div>
              </div>
            </section>

            {/* Metrics */}
            <section className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <h2 className="mb-5 text-xl font-semibold">
                Metric Comparison
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-700 text-slate-400">
                    <tr>
                      <th className="p-3">Metric</th>
                      <th className="p-3">Previous</th>
                      <th className="p-3">Current</th>
                      <th className="p-3">Difference</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {Object.entries(comparison.metrics).map(
                      ([key, metric]) => (
                        <tr key={key} className="border-b border-slate-800">
                          <td className="p-3 font-medium">
                            {metricLabels[key] || key}
                          </td>

                          <td className="p-3 text-slate-300">
                            {renderMetricValue(metric.previous)}
                          </td>

                          <td className="p-3 text-slate-300">
                            {renderMetricValue(metric.current)}
                          </td>

                          <td className="p-3">
                            {metric.difference === null
                              ? "N/A"
                              : `${metric.difference > 0 ? "+" : ""}${metric.difference}`}
                          </td>

                          <td className="p-3">
                            <div className={`flex items-center gap-2 ${getStatusColor(metric.status)}`}>
                              {getStatusIcon(metric.status)}
                              <span className="capitalize">
                                {metric.status}
                              </span>
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Findings */}
            <section className="grid gap-5 md:grid-cols-2">

              {/* New Findings */}
              <div className="rounded-xl border border-red-900 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold text-red-400">
                  New Findings
                </h2>

                <p className="mb-4 text-sm text-slate-400">
                  Issues present in the current review but not
                  in the previous review.
                </p>

                <p className="mb-4 text-3xl font-bold">
                  {comparison.findings.new_findings.length}
                </p>

                {comparison.findings.new_findings.length === 0 ? (
                  <p className="text-sm text-green-400">
                    <CheckCircle size={16} className="mr-2 inline" />
                    No new findings.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {comparison.findings.new_findings.map((finding, index) => (
                      <li
                        key={getFindingKey(finding, index)}
                        className="rounded-lg bg-slate-800 p-3"
                      >
                        <p className="font-medium">{finding.issue}</p>

                        <p className="mt-1 text-xs capitalize text-red-300">
                          {finding.severity} · {finding.category}
                        </p>

                        {finding.explanation && (
                          <p className="mt-2 text-sm text-slate-400">
                            {finding.explanation}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Resolved Findings */}
              <div className="rounded-xl border border-green-900 bg-slate-900 p-6">
                <h2 className="mb-2 text-xl font-semibold text-green-400">
                  Resolved Findings
                </h2>

                <p className="mb-4 text-sm text-slate-400">
                  Issues present in the previous review but
                  not in the current review.
                </p>

                <p className="mb-4 text-3xl font-bold">
                  {comparison.findings.resolved_findings.length}
                </p>

                {comparison.findings.resolved_findings.length === 0 ? (
                  <p className="text-sm text-slate-400">
                    No resolved findings recorded.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {comparison.findings.resolved_findings.map((finding, index) => (
                      <li
                        key={getFindingKey(finding, index)}
                        className="rounded-lg bg-slate-800 p-3"
                      >
                        <p className="font-medium">{finding.issue}</p>

                        <p className="mt-1 text-xs capitalize text-green-300">
                          {finding.severity} · {finding.category}
                        </p>

                        {finding.explanation && (
                          <p className="mt-2 text-sm text-slate-400">
                            {finding.explanation}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <p className="text-center text-sm text-slate-500">
              Comparison is based on the selected review records
              and their stored analysis findings.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Comparison;
