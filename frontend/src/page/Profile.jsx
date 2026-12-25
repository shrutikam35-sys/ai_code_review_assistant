
import { useAuth } from "../context/AuthContext";
import { User, Mail, ShieldCheck, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

function Profile() {
  const { user } = useAuth();

  const name =
    user?.name ||
    user?.username ||
    "User";

  const email = user?.email || "Email not available";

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
            View your account information.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8">

          <div className="flex items-center gap-5 mb-8">
            <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center">
              <User size={38} />
            </div>

            <div>
              <h2 className="text-2xl font-semibold">{name}</h2>
              <p className="text-slate-400">AI Code Review Assistant User</p>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 space-y-6">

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
                <p className="font-medium text-green-400">Authenticated</p>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Profile;
