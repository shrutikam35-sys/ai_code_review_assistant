
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function OAuthCallback() {
  const { loginWithOAuthToken } = useAuth();
  const navigate = useNavigate();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const completeLogin = async () => {
      try {
        const params = new URLSearchParams(
          window.location.hash.substring(1)
        );

        const token = params.get("access_token");

        if (!token) {
          throw new Error("Authentication token was not received.");
        }

        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );

        await loginWithOAuthToken(token);

        navigate("/dashboard", { replace: true });
      } catch (err) {
        console.error("GitHub login failed:", err);
        setError("GitHub login failed. Please try again.");
      }
    };

    completeLogin();
  }, [loginWithOAuthToken, navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-5 text-white">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-8 text-center shadow-xl">
        {error ? (
          <>
            <h1 className="text-2xl font-bold text-red-400">
              Login Failed
            </h1>

            <p className="mt-3 text-slate-400">{error}</p>

            <button
              onClick={() => navigate("/login", { replace: true })}
              className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-700"
            >
              Back to Login
            </button>
          </>
        ) : (
          <>
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-slate-600 border-t-blue-500" />

            <h1 className="mt-5 text-2xl font-bold">
              Completing GitHub Login
            </h1>

            <p className="mt-2 text-slate-400">
              Please wait while we authenticate your account.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default OAuthCallback;
