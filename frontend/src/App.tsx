
import { useState } from "react";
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

const repositories = [
  {
    name: "branchguard-frontend",
    branch: "main",
    language: "TypeScript",
    rules: "Protected",
    status: "Active",
  },
  {
    name: "branchguard-backend",
    branch: "main",
    language: "Python",
    rules: "Protected",
    status: "Active",
  },
  {
    name: "portfolio-website",
    branch: "develop",
    language: "JavaScript",
    rules: "Not protected",
    status: "Warning",
  },
];

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigation = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Repositories", icon: GitBranch },
    { name: "Branch Rules", icon: ShieldCheck },
    { name: "Activity", icon: Activity },
    { name: "Settings", icon: Settings },
  ];

  const filteredRepositories = repositories.filter((repo) =>
    repo.name.toLowerCase().includes(search.toLowerCase())
  );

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
              <span /> GitHub connected soon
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
              onClick={() => setActivePage("Repositories")}
            >
              <Plus size={18} /> Add repository
            </button>
          </div>

          {activePage === "Overview" ||
          activePage === "Repositories" ? (
            <>
              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total repositories</span>
                    <GitBranch size={19} />
                  </div>
                  <h2>03</h2>
                  <p>Across your workspace</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Protected branches</span>
                    <ShieldCheck size={19} />
                  </div>
                  <h2>02</h2>
                  <p className="positive">
                    <CheckCircle2 size={14} /> Protection enabled
                  </p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Unprotected branches</span>
                    <AlertTriangle size={19} />
                  </div>
                  <h2>01</h2>
                  <p className="warning-text">Needs your attention</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Active rules</span>
                    <Lock size={19} />
                  </div>
                  <h2>08</h2>
                  <p>Across protected branches</p>
                </div>
              </section>

              <section className="content-card">
                <div className="section-heading">
                  <div>
                    <h3>Repositories</h3>
                    <p>Manage your connected GitHub repositories.</p>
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
                        <th>LANGUAGE</th>
                        <th>PROTECTION</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredRepositories.map((repo) => (
                        <tr key={repo.name}>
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
                              {repo.branch}
                            </span>
                          </td>

                          <td>{repo.language}</td>

                          <td>
                            <span
                              className={`protection ${
                                repo.rules === "Protected"
                                  ? "protected"
                                  : "unprotected"
                              }`}
                            >
                              {repo.rules === "Protected" ? (
                                <ShieldCheck size={14} />
                              ) : (
                                <AlertTriangle size={14} />
                              )}
                              {repo.rules}
                            </span>
                          </td>

                          <td>
                            <span className="status-dot">
                              {repo.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {filteredRepositories.length === 0 && (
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
                      <strong>67%</strong>
                      <span>of repositories protected</span>
                    </div>

                    <div className="progress-track">
                      <div />
                    </div>

                    <p>
                      2 out of 3 repositories currently have protection
                      enabled.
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
          ) : (
            <section className="content-card placeholder-page">
              <div className="placeholder-icon">
                {activePage === "Branch Rules" ? (
                  <ShieldCheck size={30} />
                ) : activePage === "Activity" ? (
                  <Activity size={30} />
                ) : activePage === "Settings" ? (
                  <Settings size={30} />
                ) : (
                  <GitBranch size={30} />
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
