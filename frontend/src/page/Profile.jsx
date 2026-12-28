
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  User,
  Mail,
  ShieldCheck,
  ArrowLeft,
  Edit2,
  Save,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Profile() {
  const { user } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
  });

  const name = user?.name || user?.username || "User";
  const email = user?.email || "Email not available";

  const handleChange = (e) => {
    setFormData((current) => ({
      ...current,
      [e.target.name]: e.target.value,
    }));
  };

  const handleEdit = () => {
    setFormData({
      name: user?.name || user?.username || "",
      email: user?.email || "",
    });

    setSuccess("");
    setError("");
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await api.put("/auth/profile", {
        name: formData.name.trim(),
        email: formData.email.trim(),
      });

      setSuccess("Profile updated successfully!");
      setIsEditing(false);

      // Reload to refresh the authenticated user information.
      window.location.reload();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to update profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || user?.username || "",
      email: user?.email || "",
    });

    setError("");
    setSuccess("");
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 p-6 text-white md:p-10">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/dashboard"
          className="mb-8 inline-flex items-center gap-2 text-blue-400 hover:text-blue-300"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="mt-2 text-slate-400">
            View and manage your account information.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600">
                <User size={38} />
              </div>

              <div>
                <h2 className="text-2xl font-semibold">{name}</h2>
                <p className="text-slate-400">
                  AI Code Review Assistant User
                </p>
              </div>
            </div>

            {!isEditing && (
              <button
                onClick={handleEdit}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium hover:bg-blue-700"
              >
                <Edit2 size={17} />
                Edit Profile
              </button>
            )}
          </div>

          {success && (
            <div className="mb-5 rounded-lg border border-green-700 bg-green-900/30 p-3 text-green-400">
              {success}
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-lg border border-red-700 bg-red-900/30 p-3 text-red-400">
              {error}
            </div>
          )}

          <div className="border-t border-slate-800 pt-6">
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm text-slate-400">
                    Full Name
                  </label>

                  <div className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-800 px-4">
                    <User size={20} className="text-blue-400" />

                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      minLength={2}
                      className="w-full bg-transparent py-3 text-white outline-none"
                      placeholder="Enter your name"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm text-slate-400">
                    Email Address
                  </label>

                  <div className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-800 px-4">
                    <Mail size={20} className="text-blue-400" />

                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent py-3 text-white outline-none"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Save size={18} />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg bg-slate-700 px-6 py-3 font-medium hover:bg-slate-600"
                  >
                    <X size={18} />
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <User className="text-blue-400" size={22} />

                  <div>
                    <p className="text-sm text-slate-400">Name</p>
                    <p className="font-medium">{name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <Mail className="text-blue-400" size={22} />

                  <div>
                    <p className="text-sm text-slate-400">
                      Email Address
                    </p>
                    <p className="font-medium">{email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <ShieldCheck className="text-green-400" size={22} />

                  <div>
                    <p className="text-sm text-slate-400">
                      Account Status
                    </p>
                    <p className="font-medium text-green-400">
                      Authenticated
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
