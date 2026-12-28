
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import {
  Users,
  Plus,
  ArrowLeft,
  Trash2,
  UserPlus,
  ShieldCheck,
  Crown,
  X,
  RefreshCw,
  Copy,
  Check,
  FolderGit2,
  Share2,
  Code2,
} from "lucide-react";

function TeamWorkspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [currentRole, setCurrentRole] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [inviting, setInviting] = useState(false);

  const [invitationLink, setInvitationLink] = useState("");
  const [copied, setCopied] = useState(false);

  // Project sharing state
  const [myProjects, setMyProjects] = useState([]);
  const [sharedProjects, setSharedProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [sharingProject, setSharingProject] = useState(false);
  const [removingProjectId, setRemovingProjectId] = useState(null);

  const loadWorkspaces = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/workspaces/");
      setWorkspaces(response.data.workspaces || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load workspaces."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load workspaces when the page opens
  useEffect(() => {
    let active = true;

    api
      .get("/workspaces/")
      .then((response) => {
        if (active) {
          setWorkspaces(response.data.workspaces || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.error || "Unable to load workspaces."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const loadProjectData = async (workspaceId) => {
    try {
      setLoadingProjects(true);

      const [myProjectsResponse, sharedProjectsResponse] =
        await Promise.all([
          api.get("/workspaces/my-projects"),
          api.get(`/workspaces/${workspaceId}/projects`),
        ]);

      setMyProjects(myProjectsResponse.data.projects || []);
      setSharedProjects(sharedProjectsResponse.data.projects || []);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to load workspace projects."
      );
    } finally {
      setLoadingProjects(false);
    }
  };

  const createWorkspace = async (e) => {
    e.preventDefault();

    if (!workspaceName.trim()) {
      setError("Please enter a workspace name.");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setMessage("");

      const response = await api.post("/workspaces/", {
        name: workspaceName.trim(),
        description: description.trim(),
      });

      setMessage(response.data.message);
      setWorkspaceName("");
      setDescription("");
      setShowCreate(false);

      await loadWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to create workspace."
      );
    } finally {
      setCreating(false);
    }
  };

  const openWorkspace = async (workspaceId) => {
    try {
      setError("");
      setMessage("");
      setInvitationLink("");
      setCopied(false);
      setSelectedProjectId("");
      setMyProjects([]);
      setSharedProjects([]);

      const response = await api.get(`/workspaces/${workspaceId}`);

      setSelectedWorkspace(response.data.workspace);
      setMembers(response.data.members || []);
      setCurrentRole(response.data.current_user_role || "");

      await loadProjectData(workspaceId);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to open workspace."
      );
    }
  };

  const inviteMember = async (e) => {
    e.preventDefault();

    if (!memberEmail.trim()) {
      setError("Enter the registered user's email address.");
      return;
    }

    try {
      setInviting(true);
      setError("");
      setMessage("");
      setInvitationLink("");
      setCopied(false);

      const response = await api.post(
        `/workspaces/${selectedWorkspace.id}/invitations`,
        { email: memberEmail.trim() }
      );

      setMessage(response.data.message);
      setInvitationLink(response.data.invitation_link || "");
      setMemberEmail("");
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to create invitation."
      );
    } finally {
      setInviting(false);
    }
  };

  const copyInvitationLink = async () => {
    if (!invitationLink) return;

    try {
      await navigator.clipboard.writeText(invitationLink);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      setError(
        "Unable to copy automatically. Please select and copy the link manually."
      );
    }
  };

  const changeRole = async (memberId, role) => {
    try {
      setError("");
      setMessage("");

      await api.put(
        `/workspaces/${selectedWorkspace.id}/members/${memberId}/role`,
        { role }
      );

      setMessage("Member role updated successfully.");
      await openWorkspace(selectedWorkspace.id);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to update member role."
      );
    }
  };

  const removeMember = async (memberId) => {
    if (!window.confirm("Remove this member from the workspace?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await api.delete(
        `/workspaces/${selectedWorkspace.id}/members/${memberId}`
      );

      setMessage(response.data.message);
      await openWorkspace(selectedWorkspace.id);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to remove member."
      );
    }
  };

  const deleteWorkspace = async () => {
    if (
      !window.confirm(
        "Delete this workspace permanently? This action cannot be undone."
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await api.delete(
        `/workspaces/${selectedWorkspace.id}`
      );

      setMessage(response.data.message);
      setSelectedWorkspace(null);
      setMembers([]);
      setInvitationLink("");
      setMyProjects([]);
      setSharedProjects([]);

      await loadWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to delete workspace."
      );
    }
  };

  const closeWorkspace = () => {
    setSelectedWorkspace(null);
    setMembers([]);
    setCurrentRole("");
    setInvitationLink("");
    setCopied(false);
    setMyProjects([]);
    setSharedProjects([]);
    setSelectedProjectId("");
  };

  // Share one of your projects with this workspace
  const shareProject = async (e) => {
    e.preventDefault();

    if (!selectedProjectId) {
      setError("Please select a project to share.");
      return;
    }

    try {
      setSharingProject(true);
      setError("");
      setMessage("");

      const response = await api.post(
        `/workspaces/${selectedWorkspace.id}/projects`,
        {
          project_id: Number(selectedProjectId),
        }
      );

      setMessage(
        response.data.message || "Project shared successfully."
      );

      setSelectedProjectId("");
      await loadProjectData(selectedWorkspace.id);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to share project."
      );
    } finally {
      setSharingProject(false);
    }
  };

  // Remove a shared project without deleting its original project or reviews
  const removeSharedProject = async (projectId) => {
    if (
      !window.confirm(
        "Remove this project from the workspace? The original project and its reviews will not be deleted."
      )
    ) {
      return;
    }

    try {
      setRemovingProjectId(projectId);
      setError("");
      setMessage("");

      const response = await api.delete(
        `/workspaces/${selectedWorkspace.id}/projects/${projectId}`
      );

      setMessage(
        response.data.message || "Project removed from workspace."
      );

      await loadProjectData(selectedWorkspace.id);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Unable to remove project from workspace."
      );
    } finally {
      setRemovingProjectId(null);
    }
  };

  // Do not show projects that are already shared in this workspace
  const availableProjects = myProjects.filter(
    (project) =>
      !sharedProjects.some(
        (sharedProject) => sharedProject.id === project.id
      )
  );

  // Only the original sharer, workspace owner, or admin can remove a project
  const canRemoveSharedProject = (project) =>
    project.can_remove === true;

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <div className="max-w-7xl mx-auto px-6 py-8">

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-4"
            >
              <ArrowLeft size={17} />
              Back to Dashboard
            </Link>

            <h1 className="text-3xl font-bold flex items-center gap-3">
              <Users className="text-indigo-400" size={30} />
              Team Workspaces
            </h1>

            <p className="text-slate-400 mt-2">
              Create workspaces and collaborate with your team.
            </p>
          </div>

          {!selectedWorkspace && (
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-5 py-3 rounded-xl font-semibold"
            >
              <Plus size={18} />
              Create Workspace
            </button>
          )}
        </div>

        {error && (
          <div className="mb-5 p-4 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 flex justify-between gap-3">
            <span>{error}</span>
            <button onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {message && (
          <div className="mb-5 p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 flex justify-between gap-3">
            <span>{message}</span>
            <button onClick={() => setMessage("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {showCreate && !selectedWorkspace && (
          <div className="mb-8 bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-5">
              Create New Workspace
            </h2>

            <form onSubmit={createWorkspace} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  Workspace Name
                </label>
                <input
                  value={workspaceName}
                  onChange={(e) => setWorkspaceName(e.target.value)}
                  maxLength={150}
                  required
                  placeholder="e.g. Development Team"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm text-slate-300 mb-2">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="Describe your workspace..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-3 rounded-xl font-semibold"
                >
                  {creating ? "Creating..." : "Create Workspace"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="bg-slate-800 hover:bg-slate-700 px-5 py-3 rounded-xl"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {selectedWorkspace ? (
          <div>
            <button
              onClick={closeWorkspace}
              className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 mb-5"
            >
              <ArrowLeft size={17} />
              All Workspaces
            </button>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">
                    {selectedWorkspace.name}
                  </h2>

                  <p className="text-slate-400 mt-2">
                    {selectedWorkspace.description ||
                      "No description provided."}
                  </p>

                  <p className="text-sm text-slate-500 mt-3">
                    {members.length} members · Your role: {currentRole}
                  </p>
                </div>

                {currentRole === "owner" && (
                  <button
                    onClick={deleteWorkspace}
                    className="flex items-center gap-2 text-red-400 hover:text-red-300 border border-red-500/30 px-4 py-2 rounded-xl h-fit"
                  >
                    <Trash2 size={17} />
                    Delete Workspace
                  </button>
                )}
              </div>
            </div>

            {(currentRole === "owner" || currentRole === "admin") && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
                <h3 className="text-lg font-semibold flex items-center gap-2 mb-4">
                  <UserPlus size={20} className="text-indigo-400" />
                  Invite Team Member
                </h3>

                <form
                  onSubmit={inviteMember}
                  className="flex flex-wrap gap-3"
                >
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="Registered user's email"
                    className="flex-1 min-w-60 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
                  />

                  <button
                    type="submit"
                    disabled={inviting}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-3 rounded-xl font-semibold"
                  >
                    {inviting ? "Creating..." : "Generate Invitation Link"}
                  </button>
                </form>

                <p className="text-xs text-slate-500 mt-3">
                  The invited user must already have an account.
                  Generate a link and share it with that user.
                </p>

                {invitationLink && (
                  <div className="mt-5 p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/10">
                    <p className="text-sm font-semibold text-indigo-300 mb-2">
                      Workspace Invitation Link
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        readOnly
                        value={invitationLink}
                        className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-lg px-3 py-3 text-sm text-slate-200"
                      />

                      <button
                        type="button"
                        onClick={copyInvitationLink}
                        className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 px-4 py-3 rounded-lg font-semibold"
                      >
                        {copied ? (
                          <>
                            <Check size={17} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={17} />
                            Copy Invitation Link
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-slate-400 mt-3">
                      Share this link with the invited user's registered
                      email account. The invitation expires in 7 days.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Share Project Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6">
              <h3 className="text-lg font-semibold flex items-center gap-2 mb-2">
                <Share2 size={20} className="text-indigo-400" />
                Share a Project
              </h3>

              <p className="text-sm text-slate-400 mb-5">
                Share one of your existing code review projects with this workspace.
              </p>

              {loadingProjects ? (
                <div className="flex items-center gap-2 text-slate-400 py-3">
                  <RefreshCw size={17} className="animate-spin" />
                  Loading projects...
                </div>
              ) : availableProjects.length === 0 ? (
                <p className="text-sm text-slate-400 bg-slate-950 border border-slate-800 rounded-xl p-4">
                  {myProjects.length === 0
                    ? "You do not have any projects to share yet. Complete a code review first."
                    : "All your projects are already shared with this workspace."}
                </p>
              ) : (
                <form
                  onSubmit={shareProject}
                  className="flex flex-col sm:flex-row gap-3"
                >
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    required
                    className="flex-1 min-w-0 bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 outline-none focus:border-indigo-500"
                  >
                    <option value="">Select a project to share</option>

                    {availableProjects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.project_name || `Project #${project.id}`}
                        {project.language ? ` · ${project.language}` : ""}
                      </option>
                    ))}
                  </select>

                  <button
                    type="submit"
                    disabled={sharingProject || !selectedProjectId}
                    className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-5 py-3 rounded-xl font-semibold"
                  >
                    <Share2 size={17} />
                    {sharingProject ? "Sharing..." : "Share Project"}
                  </button>
                </form>
              )}
            </div>

            {/* Shared Projects Section */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden mb-6">
              <div className="p-5 border-b border-slate-800">
                <h3 className="font-semibold flex items-center gap-2">
                  <FolderGit2 size={20} className="text-indigo-400" />
                  Shared Projects
                  <span className="text-xs text-slate-400 bg-slate-800 px-2 py-1 rounded-lg">
                    {sharedProjects.length}
                  </span>
                </h3>

                <p className="text-sm text-slate-400 mt-2">
                  Projects shared by workspace members.
                </p>
              </div>

              {loadingProjects ? (
                <div className="p-8 text-center text-slate-400">
                  <RefreshCw
                    size={22}
                    className="animate-spin mx-auto mb-2"
                  />
                  Loading shared projects...
                </div>
              ) : sharedProjects.length === 0 ? (
                <div className="p-8 text-center">
                  <FolderGit2
                    size={35}
                    className="mx-auto text-slate-600 mb-3"
                  />
                  <p className="text-slate-400">
                    No projects have been shared yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800">
                  {sharedProjects.map((project) => (
                    <div
                      key={project.id}
                      className="p-5 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="w-10 h-10 shrink-0 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                          <Code2 size={20} />
                        </div>

                        <div className="min-w-0">
                          <p className="font-semibold break-words">
                            {project.project_name ||
                              `Project #${project.id}`}
                          </p>

                          <div className="flex flex-wrap gap-2 mt-2">
                            {project.language && (
                              <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-md">
                                {project.language}
                              </span>
                            )}

                            {project.upload_type && (
                              <span className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded-md">
                                {project.upload_type}
                              </span>
                            )}
                          </div>

                          {project.shared_at && (
                            <p className="text-xs text-slate-500 mt-2">
                              Shared{" "}
                              {new Date(
                                project.shared_at
                              ).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>

                      {canRemoveSharedProject(project) && (
                        <button
                          onClick={() =>
                            removeSharedProject(project.id)
                          }
                          disabled={removingProjectId === project.id}
                          title="Remove project from workspace"
                          className="flex items-center gap-2 text-red-400 hover:text-red-300 border border-red-500/30 px-3 py-2 rounded-lg disabled:opacity-50"
                        >
                          {removingProjectId === project.id ? (
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={16} />
                          )}
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Workspace Members */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-slate-800">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users size={19} className="text-indigo-400" />
                  Workspace Members
                </h3>
              </div>

              <div className="divide-y divide-slate-800">
                {members.map((member) => (
                  <div
                    key={member.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold flex items-center gap-2">
                        {member.name}

                        {member.role === "owner" && (
                          <Crown
                            size={15}
                            className="text-amber-400"
                          />
                        )}

                        {member.role === "admin" && (
                          <ShieldCheck
                            size={15}
                            className="text-indigo-400"
                          />
                        )}
                      </p>

                      <p className="text-sm text-slate-400">
                        {member.email}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      {currentRole === "owner" &&
                        member.role !== "owner" && (
                          <select
                            value={member.role}
                            onChange={(e) =>
                              changeRole(member.id, e.target.value)
                            }
                            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
                          >
                            <option value="member">Member</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}

                      <span className="text-xs px-3 py-2 rounded-lg bg-slate-800 text-slate-300 capitalize">
                        {member.role}
                      </span>

                      {(currentRole === "owner" ||
                        currentRole === "admin") &&
                        member.role !== "owner" &&
                        !(currentRole === "admin" &&
                          member.role === "admin") && (
                          <button
                            onClick={() => removeMember(member.id)}
                            title="Remove member"
                            className="text-red-400 hover:text-red-300 p-2"
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                    </div>
                  </div>
                ))}

                {members.length === 0 && (
                  <p className="p-6 text-slate-400 text-center">
                    No members found.
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : loading ? (
          <div className="text-center py-20 text-slate-400">
            <RefreshCw
              className="animate-spin mx-auto mb-3"
              size={28}
            />
            Loading workspaces...
          </div>
        ) : workspaces.length === 0 ? (
          <div className="text-center py-20 bg-slate-900 border border-slate-800 rounded-2xl">
            <Users
              size={45}
              className="mx-auto text-slate-600 mb-4"
            />

            <h2 className="text-xl font-semibold">
              No workspaces yet
            </h2>

            <p className="text-slate-400 mt-2">
              Create your first workspace to start collaborating.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {workspaces.map((workspace) => (
              <button
                key={workspace.id}
                onClick={() => openWorkspace(workspace.id)}
                className="text-left bg-slate-900 border border-slate-800 hover:border-indigo-500 rounded-2xl p-6 transition"
              >
                <div className="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-4">
                  <Users size={22} />
                </div>

                <h3 className="font-semibold text-lg">
                  {workspace.name}
                </h3>

                <p className="text-sm text-slate-400 mt-2 line-clamp-2">
                  {workspace.description ||
                    "No description provided."}
                </p>

                <p className="text-xs text-slate-500 mt-5">
                  {workspace.member_count} members
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default TeamWorkspaces;
