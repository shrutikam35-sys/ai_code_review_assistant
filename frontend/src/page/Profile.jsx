
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { User, Mail, ShieldCheck, ArrowLeft, Edit2, Save, X } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Profile() {
  const { user } = useAuth();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
  });

  useEffect(() => {
    setFormData({
      name: user?.name || user?.username || "",
      email: user?.email || "",
    });
  }, [user]);

  const name = user?.name || user?.username || "User";
  const email = user?.email || "Email not available";

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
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

      // Reload to refresh the authenticated user information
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
    <div className="min-h-screen bg-slate-950 text-white p-6 md:p-10">
      <div className="max-w-4xl mx-auto">

        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <div className="mb-8">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="text-slate-400 mt-2">
            View and manage your account information.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">

          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center">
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
                onClick={() => {
                  setSuccess("");
                  setError("");
                  setIsEditing(true);
                }}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-5 py-2.5 rounded-lg font-medium"
              >
                <Edit2 size={17} />
                Edit Profile
              </button>
            )}
          </div>

          {success && (
            <div className="mb-5 p-3 rounded-lg bg-green-900/30 border border-green-700 text-green-400">
              {success}
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-red-900/30 border border-red-700 text-red-400">
              {error}
            </div>
          )}

          <div className="border-t border-slate-800 pt-6">

            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-6">

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    Full Name
                  </label>

                  <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg px-4">
                    <User size={20} className="text-blue-400" />
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      minLength={2}
                      className="w-full bg-transparent py-3 outline-none text-white"
                      placeholder="Enter your name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-slate-400 mb-2">
                    Email Address
                  </label>

                  <div className="flex items-center gap-3 bg-slate-800 border border-slate-700 rounded-lg px-4">
                    <Mail size={20} className="text-blue-400" />
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className="w-full bg-transparent py-3 outline-none text-white"
                      placeholder="Enter your email"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-6 py-3 rounded-lg font-medium"
                  >
                    <Save size={18} />
                    {loading ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={loading}
                    className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-lg font-medium"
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
                    <p className="text-sm text-slate-400">Email Address</p>
                    <p className="font-medium">{email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <ShieldCheck className="text-green-400" size={22} />
                  <div>
                    <p className="text-sm text-slate-400">Account Status</p>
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
