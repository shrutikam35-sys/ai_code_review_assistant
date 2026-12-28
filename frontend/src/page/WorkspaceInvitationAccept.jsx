
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Users, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import api from "../services/api";

function WorkspaceInvitationAccept() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  const acceptInvitation = async () => {
    if (!token) {
      setMessage("Invitation token is missing or invalid.");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await api.post(
        "/workspaces/invitations/accept",
        { token }
      );

      setSuccess(true);
      setMessage(
        response.data.message || "Workspace invitation accepted successfully!"
      );
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        setMessage(
          "Please log in with the invited email account, then reopen this invitation link."
        );
      } else {
        setMessage(
          error.response?.data?.message ||
          "Unable to accept the invitation. Please check the link and try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-950 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-900 shadow-xl p-8 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900/40">
          {success ? (
            <CheckCircle className="h-8 w-8 text-green-600" />
          ) : (
            <Users className="h-8 w-8 text-blue-600" />
          )}
        </div>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Workspace Invitation
        </h1>

        <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">
          You have been invited to join a collaborative workspace in AI Code
          Review Assistant.
        </p>

        {!success && (
          <button
            onClick={acceptInvitation}
            disabled={loading || !token}
            className="mt-7 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Accepting Invitation...
              </span>
            ) : (
              "Accept Invitation"
            )}
          </button>
        )}

        {message && (
          <div
            className={`mt-5 flex items-start gap-2 rounded-lg p-3 text-left text-sm ${
              success
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
            }`}
          >
            {success ? (
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            )}
            <span>{message}</span>
          </div>
        )}

        {success && (
          <button
            onClick={() => navigate("/workspaces")}
            className="mt-5 w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Open Workspaces
          </button>
        )}

        <p className="mt-6 text-sm text-gray-500 dark:text-gray-400">
          <Link
            to="/dashboard"
            className="font-medium text-blue-600 hover:underline"
          >
            Back to Dashboard
          </Link>
        </p>
      </div>
    </div>
  );
}

export default WorkspaceInvitationAccept;
