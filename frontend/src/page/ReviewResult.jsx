
import { useLocation, Link } from "react-router-dom";

function ReviewResult() {
  const location = useLocation();
  const review = location.state;

  if (!review) {
    return (
      <div className="min-h-screen bg-slate-950 p-10 text-white">
        <h1 className="text-2xl font-bold">
          No review results found.
        </h1>
        <Link to="/review" className="mt-5 inline-block text-blue-400">
          Start a new review
        </Link>
      </div>
    );
  }

  const ai = review.ai_review || {};
  const staticAnalysis = review.static_analysis || {};

  const score = Number(review.code_quality_score ?? 0);
  const aiRating = Number(ai.quality_rating);

  const validAiRating = Number.isFinite(aiRating)
    ? Math.max(0, Math.min(100, aiRating))
    : null;

  const getQualityStatus = (value) => {
    if (value >= 85) return "Excellent";
    if (value >= 70) return "Good";
    if (value >= 50) return "Average";
    return "Needs Improvement";
  };

  const getScoreColor = (value) => {
    if (value >= 85) return "text-green-400";
    if (value >= 70) return "text-blue-400";
    if (value >= 50) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-5xl">

        <h1 className="text-3xl font-bold">
          AI Code Review Results
        </h1>

        <p className="mt-2 text-slate-400">
          File: {review.filename}
        </p>

        {/* Overall Code Quality Score */}
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6">

          <h2 className="text-xl font-semibold">
            Overall Code Quality Score
          </h2>

          <div className="mt-5 flex flex-wrap items-center gap-6">

            <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full border-4 border-blue-500">

              <p className={`text-4xl font-bold ${getScoreColor(score)}`}>
                {review.code_quality_score ?? "N/A"}
              </p>

              <p className="text-sm text-slate-400">
                / 100
              </p>

            </div>

            <div>
              <p className={`text-2xl font-bold ${getScoreColor(score)}`}>
                {review.code_quality_score != null
                  ? getQualityStatus(score)
                  : "Score unavailable"}
              </p>

              <p className="mt-2 text-slate-400">
                Overall score based on static analysis and AI review.
              </p>
            </div>

          </div>

          {/* AI Quality Rating */}
          <div className="mt-8 border-t border-slate-700 pt-5">

            <h2 className="text-lg font-semibold">
              AI Quality Rating
            </h2>

            <p className={`mt-2 text-3xl font-bold ${
              validAiRating !== null
                ? getScoreColor(validAiRating)
                : "text-slate-400"
            }`}>
              {validAiRating !== null
                ? `${(validAiRating / 10).toFixed(1)}/10`
                : "N/A"}
            </p>

            {validAiRating !== null && (
              <p className={`mt-1 font-semibold ${getScoreColor(validAiRating)}`}>
                {getQualityStatus(validAiRating)}
              </p>
            )}

          </div>

          {/* Overall Summary */}
          <h2 className="mt-6 font-semibold">
            Overall Summary
          </h2>

          <p className="mt-2 text-slate-300">
            {ai.overall_summary || "No summary available."}
          </p>

        </div>

        {/* Analysis Details */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">

          {/* AI Issues */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <h2 className="text-lg font-semibold">
              AI Detected Issues
            </h2>

            {ai.issues?.length ? (
              ai.issues.map((issue, index) => (
                <div
                  key={index}
                  className="mt-4 border-t border-slate-700 pt-3"
                >
                  <p className="font-semibold">
                    {issue.title}
                  </p>

                  <p className="mt-1 text-sm text-slate-400">
                    {issue.description}
                  </p>

                  <p className="mt-2 text-sm text-blue-400">
                    Suggestion: {issue.suggestion}
                  </p>
                </div>
              ))
            ) : (
              <p className="mt-3 text-slate-400">
                No AI issues reported.
              </p>
            )}

          </div>

          {/* Static Analysis */}
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">

            <h2 className="text-lg font-semibold">
              Static Analysis
            </h2>

            <p className="mt-4 text-slate-300">
              Pylint score: {staticAnalysis.pylint?.score ?? "N/A"}
            </p>

            <p className="mt-3 text-slate-300">
              Bandit issues: {staticAnalysis.bandit?.issues?.length ?? 0}
            </p>

            <p className="mt-3 text-slate-300">
              Complexity analysis:{" "}
              {staticAnalysis.radon?.complexity?.length ?? 0} blocks
            </p>

          </div>

        </div>

        {/* Navigation */}
        <div className="mt-8 flex flex-wrap gap-4">

          <Link
            to="/review"
            className="rounded-lg bg-blue-600 px-5 py-3 font-semibold"
          >
            Review Another File
          </Link>

          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-600 px-5 py-3"
          >
            Back to Dashboard
          </Link>

        </div>

      </div>
    </div>
  );
}

export default ReviewResult;
