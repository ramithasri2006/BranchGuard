
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  GitBranch,
  ShieldCheck,
  Activity,
  Settings,
  Search,
  Bell,
  Plus,
  ChevronDown,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Menu,
  X,
  Code2,
} from "lucide-react";
import "./index.css";

const API_URL = "http://localhost:8000";

type Repository = {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  description: string | null;
  html_url: string;
  default_branch: string;
  protected: boolean | null;
};

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Repositories", icon: GitBranch },
    { name: "Branch Rules", icon: ShieldCheck },
    { name: "Activity", icon: Activity },
    { name: "Settings", icon: Settings },
  ];

  async function fetchRepositories() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/api/github/repos`);

      if (!response.ok) {
        throw new Error("Unable to fetch GitHub repositories.");
      }

      const repoData = await response.json();

      const updatedRepositories: Repository[] = await Promise.all(
        repoData.map(async (repo: Omit<Repository, "protected">) => {
          try {
            const [owner, repoName] = repo.full_name.split("/");

            const branchResponse = await fetch(
              `${API_URL}/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/branches`
            );

            if (!branchResponse.ok) {
              throw new Error("Unable to fetch branches.");
            }

            const branches = await branchResponse.json();

            const defaultBranch = branches.find(
              (branch: { name: string; protected: boolean }) =>
                branch.name === repo.default_branch
            );

            return {
              ...repo,
              protected: defaultBranch
                ? defaultBranch.protected
                : null,
            };
          } catch {
            return {
              ...repo,
              protected: null,
            };
          }
        })
      );

      setRepositories(updatedRepositories);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while connecting to GitHub."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchRepositories();
  }, []);

  const filteredRepositories = repositories.filter((repo) =>
    repo.name.toLowerCase().includes(search.toLowerCase())
  );

  const protectedCount = repositories.filter(
    (repo) => repo.protected === true
  ).length;

  const unprotectedCount = repositories.filter(
    (repo) => repo.protected === false
  ).length;

  const checkedCount = protectedCount + unprotectedCount;

  const protectionPercentage =
    checkedCount > 0
      ? Math.round((protectedCount / checkedCount) * 100)
      : 0;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <GitBranch size={22} />
          </div>

          <span>
            Branch<span className="brand-light">Guard</span>
          </span>

          <button
            className="mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">BG</div>
          <div>
            <strong>My Workspace</strong>
            <span>Personal account</span>
          </div>
          <ChevronDown size={16} />
        </div>

        <p className="nav-label">WORKSPACE</p>

        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage(item.name);
                  setMobileOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <ShieldCheck size={21} />
            <strong>Stay protected</strong>
            <p>
              Keep your important branches safe with protection rules.
            </p>
          </div>

          <div className="profile">
            <div className="profile-avatar">U</div>
            <div>
              <strong>Developer</strong>
              <span>Free workspace</span>
            </div>
            <Settings size={17} />
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>

          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <div className="top-actions">
            <div className="connection">
              <span />
              {loading ? "Connecting..." : error ? "Connection issue" : "GitHub connected"}
            </div>

            <button className="icon-button" aria-label="Notifications">
              <Bell size={19} />
            </button>

            <div className="top-avatar">U</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <p className="eyebrow">DEVELOPER WORKSPACE</p>

              <h1>
                {activePage === "Overview"
                  ? "Good to see you!"
                  : activePage}
              </h1>

              <p className="subtitle">
                {activePage === "Overview"
                  ? "Monitor your repositories and keep your branches protected."
                  : `Manage your ${activePage.toLowerCase()} in one place.`}
              </p>
            </div>

            <button
              className="primary-button"
              onClick={fetchRepositories}
              disabled={loading}
            >
              <Plus size={18} />
              {loading ? "Loading..." : "Refresh repositories"}
            </button>
          </div>

          {error && (
            <section className="content-card">
              <p className="warning-text">{error}</p>
              <button
                className="primary-button"
                onClick={fetchRepositories}
              >
                Try again
              </button>
            </section>
          )}

          {(activePage === "Overview" ||
            activePage === "Repositories") && (
            <>
              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total repositories</span>
                    <GitBranch size={19} />
                  </div>
                  <h2>{loading ? "—" : repositories.length}</h2>
                  <p>From your GitHub account</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Protected branches</span>
                    <ShieldCheck size={19} />
                  </div>
                  <h2>{loading ? "—" : protectedCount}</h2>
                  <p className="positive">
                    <CheckCircle2 size={14} /> Protection enabled
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Unprotected branches</span>
                    <AlertTriangle size={19} />
                  </div>
                  <h2>{loading ? "—" : unprotectedCount}</h2>
                  <p className="warning-text">Needs your attention</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Active rules</span>
                    <Lock size={19} />
                  </div>
                  <h2>—</h2>
                  <p>Rule details coming next</p>
                </div>
              </section>

              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h3>Repositories</h3>
                    <p>Live data from your connected GitHub account.</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => setActivePage("Repositories")}
                  >
                    View all <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="search-box">
                  <Search size={17} />

                  <input
                    placeholder="Search repositories..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>REPOSITORY</th>
                        <th>DEFAULT BRANCH</th>
                        <th>VISIBILITY</th>
                        <th>PROTECTION</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRepositories.map((repo) => (
                        <tr key={repo.id}>
                          <td>
                            <div className="repo-name">
                              <div className="repo-icon">
                                <Code2 size={17} />
                              </div>
                              <strong>{repo.name}</strong>
                            </div>
                          </td>

                          <td>
                            <span className="branch-tag">
                              <GitBranch size={13} />
                              {repo.default_branch}
                            </span>
                          </td>

                          <td>{repo.private ? "Private" : "Public"}</td>

                          <td>
                            <span
                              className={`protection ${
                                repo.protected === true
                                  ? "protected"
                                  : repo.protected === false
                                  ? "unprotected"
                                  : ""
                              }`}
                            >
                              {repo.protected === true ? (
                                <ShieldCheck size={14} />
                              ) : (
                                <AlertTriangle size={14} />
                              )}

                              {repo.protected === true
                                ? "Protected"
                                : repo.protected === false
                                ? "Not protected"
                                : "Unknown"}
                            </span>
                          </td>

                          <td>
                            <span className="status-dot">
                              {repo.protected === null
                                ? "Check failed"
                                : "Connected"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {!loading &&
                    !error &&
                    filteredRepositories.length === 0 && (
                      <p className="empty-state">
                        No matching repositories found.
                      </p>
                    )}
                </div>
              </section>

              <section className="bottom-grid">
                <div className="content-card">
                  <div className="section-heading">
                    <div>
                      <h3>Protection overview</h3>
                      <p>Your workspace security snapshot.</p>
                    </div>
                    <ShieldCheck size={21} className="green-icon" />
                  </div>

                  <div className="protection-progress">
                    <div>
                      <strong>{protectionPercentage}%</strong>
                      <span>of checked default branches protected</span>
                    </div>

                    <div className="progress-track">
                      <div
                        style={{
                          width: `${protectionPercentage}%`,
                        }}
                      />
                    </div>

                    <p>
                      {protectedCount} protected out of {checkedCount} checked
                      default branches.
                    </p>
                  </div>
                </div>

                <div className="content-card">
                  <div className="section-heading">
                    <div>
                      <h3>Quick actions</h3>
                      <p>Manage your development workflow.</p>
                    </div>
                  </div>

                  <button
                    className="quick-action"
                    onClick={() => setActivePage("Branch Rules")}
                  >
                    <div className="quick-icon">
                      <ShieldCheck size={19} />
                    </div>

                    <div>
                      <strong>Configure branch rules</strong>
                      <span>Set up branch protection policies</span>
                    </div>

                    <ArrowUpRight size={17} />
                  </button>

                  <button
                    className="quick-action"
                    onClick={() => setActivePage("Repositories")}
                  >
                    <div className="quick-icon">
                      <GitBranch size={19} />
                    </div>

                    <div>
                      <strong>Manage repositories</strong>
                      <span>View your repository list</span>
                    </div>

                    <ArrowUpRight size={17} />
                  </button>
                </div>
              </section>
            </>
          )}

          {activePage !== "Overview" &&
            activePage !== "Repositories" && (
              <section className="content-card placeholder-page">
                <div className="placeholder-icon">
                  {activePage === "Branch Rules" ? (
                    <ShieldCheck size={30} />
                  ) : activePage === "Activity" ? (
                    <Activity size={30} />
                  ) : (
                    <Settings size={30} />
                  )}
                </div>

                <h3>{activePage}</h3>

                <p>
                  This section will be connected to the BranchGuard
                  backend in our next development steps.
                </p>

                {activePage === "Branch Rules" && (
                  <button
                    className="primary-button"
                    onClick={() => setActivePage("Repositories")}
                  >
                    <Plus size={17} /> Select a repository
                  </button>
                )}
              </section>
            )}

          <footer>
            BranchGuard <span>·</span> Secure your workflow, one branch at
            a time.
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
