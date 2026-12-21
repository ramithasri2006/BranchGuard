
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  GitBranch,
  ShieldCheck,
  Activity,
  Settings,
  Search,
  Bell,
  ChevronDown,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Menu,
  X,
  Code2,
  Save,
  RefreshCw,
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

type Branch = {
  name: string;
  protected: boolean;
};

type ProtectionSettings = {
  required_approving_review_count: number;
  require_code_owner_reviews: boolean;
  dismiss_stale_reviews: boolean;
  require_status_checks: boolean;
  strict_status_checks: boolean;
  enforce_admins: boolean;
  allow_force_pushes: boolean;
  allow_deletions: boolean;
};

const defaultSettings: ProtectionSettings = {
  required_approving_review_count: 1,
  require_code_owner_reviews: false,
  dismiss_stale_reviews: true,
  require_status_checks: false,
  strict_status_checks: false,
  enforce_admins: false,
  allow_force_pushes: false,
  allow_deletions: false,
};

function App() {
  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedRepo, setSelectedRepo] = useState("");
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("");

  const [settings, setSettings] =
    useState<ProtectionSettings>(defaultSettings);

  const [rulesLoading, setRulesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const [branchError, setBranchError] = useState("");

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

            const branchData: Branch[] = await branchResponse.json();

            const defaultBranch = branchData.find(
              (branch) => branch.name === repo.default_branch
            );

            return {
              ...repo,
              protected: defaultBranch ? defaultBranch.protected : null,
            };
          } catch {
            return { ...repo, protected: null };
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

  async function fetchBranches(fullName: string) {
    const [owner, repo] = fullName.split("/");

    setRulesLoading(true);
    setBranchError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`
      );

      if (!response.ok) {
        throw new Error("Unable to load repository branches.");
      }

      const data: Branch[] = await response.json();

      setBranches(data);

      const defaultBranch =
        repositories.find((item) => item.full_name === fullName)
          ?.default_branch;

      const firstBranch =
        data.find((branch) => branch.name === defaultBranch) || data[0];

      if (firstBranch) {
        setSelectedBranch(firstBranch.name);
        await fetchProtection(fullName, firstBranch.name);
      } else {
        setSelectedBranch("");
        setSettings(defaultSettings);
        setBranchError("No branches were found in this repository.");
      }
    } catch (err) {
      setBranchError(
        err instanceof Error ? err.message : "Unable to load branches."
      );
    } finally {
      setRulesLoading(false);
    }
  }

  async function fetchProtection(fullName: string, branch: string) {
    const [owner, repo] = fullName.split("/");

    setRulesLoading(true);
    setNotice("");
    setBranchError("");

    try {
      const response = await fetch(
        `${API_URL}/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches/${encodeURIComponent(branch)}/protection`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve protection settings.");
      }

      const data = await response.json();

      if (!data.protected) {
        setSettings(defaultSettings);
        setNotice("This branch currently has no protection rules.");
        return;
      }

      const rules = data.rules;

      setSettings({
        required_approving_review_count:
          rules.required_pull_request_reviews
            ?.required_approving_review_count ?? 1,

        require_code_owner_reviews:
          rules.required_pull_request_reviews
            ?.require_code_owner_reviews ?? false,

        dismiss_stale_reviews:
          rules.required_pull_request_reviews
            ?.dismiss_stale_reviews ?? false,

        require_status_checks: Boolean(rules.required_status_checks),

        strict_status_checks:
          rules.required_status_checks?.strict ?? false,

        enforce_admins: rules.enforce_admins?.enabled ?? false,

        allow_force_pushes:
          rules.allow_force_pushes?.enabled ?? false,

        allow_deletions:
          rules.allow_deletions?.enabled ?? false,
      });

      setNotice("Protection settings loaded from GitHub.");
    } catch (err) {
      setBranchError(
        err instanceof Error
          ? err.message
          : "Unable to load protection settings."
      );
    } finally {
      setRulesLoading(false);
    }
  }

  async function handleRepositoryChange(fullName: string) {
    setSelectedRepo(fullName);
    setSelectedBranch("");
    setBranches([]);
    setSettings(defaultSettings);

    if (fullName) {
      await fetchBranches(fullName);
    }
  }

  async function handleBranchChange(branch: string) {
    setSelectedBranch(branch);

    if (selectedRepo && branch) {
      await fetchProtection(selectedRepo, branch);
    }
  }

  async function saveProtectionRules() {
    if (!selectedRepo || !selectedBranch) {
      setBranchError("Select a repository and branch first.");
      return;
    }

    const [owner, repo] = selectedRepo.split("/");

    setSaving(true);
    setNotice("");
    setBranchError("");

    try {
      const response = await fetch(
        `${API_URL}/api/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches/${encodeURIComponent(selectedBranch)}/protection`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(settings),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to save protection settings."
        );
      }

      setNotice("Protection rules saved successfully to GitHub!");
      setNoticeError(false);

      await fetchRepositories();
    } catch (err) {
      setNoticeError(true);
      setBranchError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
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

  function updateSetting<K extends keyof ProtectionSettings>(
    key: K,
    value: ProtectionSettings[K]
  ) {
    setSettings((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  function settingToggle(
    title: string,
    description: string,
    key: keyof ProtectionSettings
  ) {
    const checked = settings[key] as boolean;

    return (
      <div className="rule-item" key={key}>
        <div className="rule-description">
          <strong>{title}</strong>
          <p>{description}</p>
        </div>

        <label className="switch">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) =>
              updateSetting(key, event.target.checked as never)
            }
          />
          <span className="slider" />
        </label>
      </div>
    );
  }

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
              <RefreshCw size={17} />
              {loading ? "Loading..." : "Refresh repositories"}
            </button>
          </div>

          {error && (
            <section className="content-card">
              <p className="warning-text">{error}</p>
              <button className="primary-button" onClick={fetchRepositories}>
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
                  <h2>
                    {repositories.some((repo) => repo.protected) ? "Active" : "—"}
                  </h2>
                  <p>GitHub protection status</p>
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
                    onChange={(event) => setSearch(event.target.value)}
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
                      <div style={{ width: `${protectionPercentage}%` }} />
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

          {activePage === "Branch Rules" && (
            <section className="content-card rules-page">
              <div className="section-heading">
                <div>
                  <h3>
                    <ShieldCheck size={19} className="green-icon" /> Branch
                    protection manager
                  </h3>
                  <p>
                    Configure protection policies for your GitHub branches.
                  </p>
                </div>

                <button
                  className="text-button"
                  onClick={() =>
                    selectedRepo &&
                    selectedBranch &&
                    fetchProtection(selectedRepo, selectedBranch)
                  }
                  disabled={!selectedRepo || !selectedBranch || rulesLoading}
                >
                  <RefreshCw size={14} /> Reload rules
                </button>
              </div>

              <div className="selector-grid">
                <div className="selector-field">
                  <label>REPOSITORY</label>
                  <select
                    value={selectedRepo}
                    onChange={(event) =>
                      handleRepositoryChange(event.target.value)
                    }
                  >
                    <option value="">Select a repository</option>
                    {repositories.map((repo) => (
                      <option key={repo.id} value={repo.full_name}>
                        {repo.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="selector-field">
                  <label>BRANCH</label>
                  <select
                    value={selectedBranch}
                    onChange={(event) =>
                      handleBranchChange(event.target.value)
                    }
                    disabled={!branches.length}
                  >
                    <option value="">Select a branch</option>
                    {branches.map((branch) => (
                      <option key={branch.name} value={branch.name}>
                        {branch.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {rulesLoading && (
                <p className="rules-message">Loading branch settings...</p>
              )}

              {branchError && (
                <div className="rules-alert error-alert">
                  <AlertTriangle size={17} />
                  {branchError}
                </div>
              )}

              {notice && (
                <div
                  className={`rules-alert ${
                    noticeError ? "error-alert" : "success-alert"
                  }`}
                >
                  <CheckCircle2 size={17} />
                  {notice}
                </div>
              )}

              <div className="rules-section">
                <h3>Pull request requirements</h3>
                <p>Control the reviews required before merging changes.</p>

                <div className="rule-item">
                  <div className="rule-description">
                    <strong>Required approving reviews</strong>
                    <p>Number of approvals needed before merging.</p>
                  </div>

                  <select
                    className="number-select"
                    value={settings.required_approving_review_count}
                    onChange={(event) =>
                      updateSetting(
                        "required_approving_review_count",
                        Number(event.target.value)
                      )
                    }
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((number) => (
                      <option key={number} value={number}>
                        {number}
                      </option>
                    ))}
                  </select>
                </div>

                {settingToggle(
                  "Require code owner reviews",
                  "Require approval from designated code owners.",
                  "require_code_owner_reviews"
                )}

                {settingToggle(
                  "Dismiss stale approvals",
                  "Dismiss approvals when new commits are pushed.",
                  "dismiss_stale_reviews"
                )}
              </div>

              <div className="rules-section">
                <h3>Status checks</h3>
                <p>Require automated checks before changes can merge.</p>

                {settingToggle(
                  "Require status checks",
                  "Require selected status checks to pass.",
                  "require_status_checks"
                )}

                {settings.require_status_checks &&
                  settingToggle(
                    "Require branches to be up to date",
                    "Require the branch to be updated before merging.",
                    "strict_status_checks"
                  )}

                {settings.require_status_checks && (
                  <p className="field-note">
                    Note: This version sends an empty list of required check
                    names. We'll add status-check selection in a later step.
                  </p>
                )}
              </div>

              <div className="rules-section">
                <h3>Branch restrictions</h3>
                <p>Control who can change or remove this branch.</p>

                {settingToggle(
                  "Enforce rules for administrators",
                  "Apply these protection rules to repository administrators.",
                  "enforce_admins"
                )}

                {settingToggle(
                  "Allow force pushes",
                  "Permit force pushes to this branch.",
                  "allow_force_pushes"
                )}

                {settingToggle(
                  "Allow branch deletion",
                  "Permit this protected branch to be deleted.",
                  "allow_deletions"
                )}
              </div>

              <div className="save-row">
                <p>
                  <Lock size={14} /> Changes will be applied directly to GitHub.
                </p>

                <button
                  className="primary-button"
                  onClick={saveProtectionRules}
                  disabled={!selectedRepo || !selectedBranch || saving || rulesLoading}
                >
                  <Save size={17} />
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </section>
          )}

          {activePage !== "Overview" &&
            activePage !== "Repositories" &&
            activePage !== "Branch Rules" && (
              <section className="content-card placeholder-page">
                <div className="placeholder-icon">
                  {activePage === "Activity" ? (
                    <Activity size={30} />
                  ) : (
                    <Settings size={30} />
                  )}
                </div>

                <h3>{activePage}</h3>

                <p>
                  This section will be connected to the BranchGuard backend
                  in our next development steps.
                </p>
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
