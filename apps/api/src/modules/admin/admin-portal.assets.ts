/**
 * Non-technical Operations & Management Portal served by apps/api at GET /admin
 * (http://localhost:3000/admin in dev; 127.0.0.1:3000 via SSH tunnel in prod).
 *
 * Raw HTTP/API/UUID developer tools live in apps/tester (:5174); this portal presents
 * plain-language business operations, KPIs, and one-click management workflows.
 */

export const ADMIN_PORTAL_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Administration Portal | UrTicketBuddy</title>
  <link rel="stylesheet" href="/backend/admin/portal.css" />
</head>
<body>
  <!-- Login View -->
  <div id="login-view" class="auth-shell">
    <section class="auth-card">
      <div class="auth-head">
        <p class="eyebrow-brand">Administration Portal</p>
        <h1>Sign In</h1>
        <p class="sub-dim">Sign in with your administrator account to manage event partners, customers, orders, and platform fees.</p>
      </div>
      <div class="auth-body">
        <div id="login-error" class="banner banner-error hidden" role="alert"></div>
        <form id="login-form" novalidate>
          <div class="field">
            <label for="login-email">Email Address</label>
            <input id="login-email" type="email" autocomplete="email" placeholder="name@urticketbuddy.com" required />
          </div>
          <div class="field">
            <label for="login-password">Password</label>
            <div class="password-wrap">
              <input id="login-password" type="password" autocomplete="current-password" placeholder="••••••••" required />
              <button type="button" id="toggle-password" class="pw-toggle" aria-label="Show password" aria-pressed="false">Show</button>
            </div>
          </div>
          <button type="submit" id="login-submit" class="btn btn-primary btn-block">Sign In</button>
        </form>
      </div>
    </section>
  </div>

  <!-- Authenticated Management View -->
  <div id="console-view" class="console-shell hidden">
    <aside class="sidebar">
      <div class="sidebar-top">
        <span class="badge badge-brand">Admin</span>
        <h2 class="brand-title">UrTicketBuddy</h2>
        <p class="small-dim">Management Center</p>
      </div>

      <nav class="side-nav" aria-label="Management sections">
        <button type="button" class="nav-btn active" data-tab="applications">
          <span>Partner Requests</span>
          <span id="nav-pending-badge" class="nav-pill hidden">0</span>
        </button>
        <button type="button" class="nav-btn" data-tab="users">
          <span>Accounts</span>
        </button>
        <button type="button" class="nav-btn" data-tab="orders">
          <span>Orders</span>
        </button>
        <button type="button" class="nav-btn" data-tab="tickets">
          <span>Tickets</span>
        </button>
        <button type="button" class="nav-btn" data-tab="settings">
          <span>Fee Settings</span>
        </button>
        <button type="button" class="nav-btn" data-tab="audit">
          <span>Activity History</span>
        </button>
      </nav>

      <div class="admin-identity">
        <p class="small-dim">Signed in as</p>
        <p id="admin-name" class="identity-name">—</p>
        <p id="admin-email" class="small-dim">—</p>
      </div>

      <div class="sidebar-footer">
        <button type="button" id="refresh-all-btn" class="btn btn-ghost btn-block">↻ Refresh</button>
        <button type="button" id="logout-btn" class="btn btn-secondary btn-block">Sign Out</button>
      </div>
    </aside>

    <main class="main-pane">
      <header class="page-header">
        <div>
          <p class="eyebrow">Operations Overview</p>
          <h1>Platform Management</h1>
        </div>
        <span id="last-synced" class="small-muted">Updating…</span>
      </header>

      <div id="action-banner" class="banner hidden" role="status"></div>

      <!-- Live 6-Card Business KPI Strip -->
      <section class="kpi-grid" aria-label="Business summary">
        <div class="kpi-card">
          <p class="kpi-label">Registered Accounts</p>
          <p id="kpi-users-val" class="kpi-val">—</p>
          <p id="kpi-users-sub" class="kpi-sub">—</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Partner Requests</p>
          <p id="kpi-apps-val" class="kpi-val">—</p>
          <p id="kpi-apps-sub" class="kpi-sub">Waiting for review</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Live Events</p>
          <p id="kpi-events-val" class="kpi-val">—</p>
          <p id="kpi-events-sub" class="kpi-sub">—</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Total Sales</p>
          <p id="kpi-revenue-val" class="kpi-val">—</p>
          <p id="kpi-orders-sub" class="kpi-sub">—</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Active Tickets</p>
          <p id="kpi-tickets-val" class="kpi-val">—</p>
          <p id="kpi-tickets-sub" class="kpi-sub">—</p>
        </div>
        <div class="kpi-card">
          <p class="kpi-label">Resale Market</p>
          <p id="kpi-resale-val" class="kpi-val">—</p>
          <p id="kpi-resale-sub" class="kpi-sub">—</p>
        </div>
      </section>

      <!-- TAB 1: Partner Requests -->
      <section id="tab-applications" class="tab-panel">
        <div class="card">
          <div class="section-toolbar">
            <div>
              <h2>Organizer Partner Requests</h2>
              <p class="muted-xs">Review applications from venues and event promoters requesting permission to host events.</p>
            </div>
            <div class="toolbar-controls">
              <select id="apps-status-filter" class="select-sm" aria-label="Filter requests by status">
                <option value="">All Requests</option>
                <option value="PENDING">Pending Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Declined</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Organization / Venue</th>
                  <th>Applicant</th>
                  <th>Event Details</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="apps-tbody">
                <tr><td colspan="6" class="empty-cell">Loading partner requests…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <button type="button" id="apps-prev" class="btn btn-secondary btn-sm">Previous</button>
            <span id="apps-page-info" class="small-muted">Page 1 of 1</span>
            <button type="button" id="apps-next" class="btn btn-secondary btn-sm">Next</button>
          </div>
        </div>
      </section>

      <!-- TAB 2: Accounts -->
      <section id="tab-users" class="tab-panel hidden">
        <div class="card">
          <div class="section-toolbar">
            <div>
              <h2>Customer &amp; Partner Accounts</h2>
              <p class="muted-xs">Search accounts by name or email, grant organizer privileges, or suspend accounts for policy violations.</p>
            </div>
            <form id="users-search-form" class="toolbar-controls">
              <input id="users-q" type="text" class="input-sm" placeholder="Search by name or email…" />
              <select id="users-role-filter" class="select-sm" aria-label="Filter by account type">
                <option value="ALL">All Account Types</option>
                <option value="CUSTOMER">Customers</option>
                <option value="ORGANIZER">Organizers</option>
                <option value="GATE_STAFF">Gate Staff</option>
                <option value="ADMIN">Administrators</option>
              </select>
              <button type="submit" class="btn btn-secondary btn-sm">Search</button>
            </form>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Account Type</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="users-tbody">
                <tr><td colspan="6" class="empty-cell">Loading accounts…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <button type="button" id="users-prev" class="btn btn-secondary btn-sm">Previous</button>
            <span id="users-page-info" class="small-muted">Page 1 of 1</span>
            <button type="button" id="users-next" class="btn btn-secondary btn-sm">Next</button>
          </div>
        </div>
      </section>

      <!-- TAB 3: Orders -->
      <section id="tab-orders" class="tab-panel hidden">
        <div class="card">
          <div class="section-toolbar">
            <div>
              <h2>Customer Orders</h2>
              <p class="muted-xs">Review ticket purchases. Flagging a suspicious order immediately blocks its tickets from being used at venue gates.</p>
            </div>
            <div class="toolbar-controls">
              <select id="orders-status-filter" class="select-sm" aria-label="Filter orders by status">
                <option value="ALL">All Orders</option>
                <option value="CONFIRMED">Completed</option>
                <option value="PENDING">Pending</option>
                <option value="FLAGGED">Flagged for Review</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Event</th>
                  <th>Total Paid</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="orders-tbody">
                <tr><td colspan="7" class="empty-cell">Loading orders…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <button type="button" id="orders-prev" class="btn btn-secondary btn-sm">Previous</button>
            <span id="orders-page-info" class="small-muted">Page 1 of 1</span>
            <button type="button" id="orders-next" class="btn btn-secondary btn-sm">Next</button>
          </div>
        </div>
      </section>

      <!-- TAB 4: Tickets -->
      <section id="tab-tickets" class="tab-panel hidden">
        <div class="card">
          <div class="section-toolbar">
            <div>
              <h2>Issued Tickets</h2>
              <p class="muted-xs">Cancelling a ticket deactivates the customer's pass and puts the seat back on sale.</p>
            </div>
            <div class="toolbar-controls">
              <select id="tickets-status-filter" class="select-sm" aria-label="Filter tickets by status">
                <option value="ALL">All Tickets</option>
                <option value="ISSUED">Valid</option>
                <option value="CHECKED_IN">Checked In</option>
                <option value="REVOKED">Cancelled</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Pass #</th>
                  <th>Event</th>
                  <th>Seat</th>
                  <th>Ticket Holder</th>
                  <th>Face Value</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody id="tickets-tbody">
                <tr><td colspan="7" class="empty-cell">Loading tickets…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <button type="button" id="tickets-prev" class="btn btn-secondary btn-sm">Previous</button>
            <span id="tickets-page-info" class="small-muted">Page 1 of 1</span>
            <button type="button" id="tickets-next" class="btn btn-secondary btn-sm">Next</button>
          </div>
        </div>
      </section>

      <!-- TAB 5: Fee Settings -->
      <section id="tab-settings" class="tab-panel hidden">
        <div class="card settings-card">
          <div class="card-title-row">
            <h2>Resale Service Fee</h2>
            <span class="badge">Platform Policy</span>
          </div>
          <p class="muted-xs mb-3">Set the percentage retained by UrTicketBuddy whenever a fan resells a ticket on the fan-to-fan marketplace (0% to 50%).</p>
          <form id="commission-form" class="inline-form">
            <div class="field grow">
              <label for="commission-input">Platform Fee Percentage (%)</label>
              <input id="commission-input" type="number" min="0" max="50" step="0.5" value="10" required />
            </div>
            <button type="submit" id="commission-submit" class="btn btn-primary">Save Fee</button>
          </form>
          <div id="fee-preview" class="fee-example">
            Loading current fee policy…
          </div>
        </div>
      </section>

      <!-- TAB 6: Activity History -->
      <section id="tab-audit" class="tab-panel hidden">
        <div class="card">
          <div class="section-toolbar">
            <div>
              <h2>Management Activity History</h2>
              <p class="muted-xs">Chronological record of partner approvals, fee updates, order reviews, and ticket cancellations.</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Activity</th>
                  <th>Details</th>
                  <th>Date &amp; Time</th>
                </tr>
              </thead>
              <tbody id="audit-tbody">
                <tr><td colspan="3" class="empty-cell">Loading activity history…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="pagination">
            <button type="button" id="audit-prev-btn" class="btn btn-secondary btn-sm">Previous</button>
            <span id="audit-page-label" class="small-muted">Page 1 of 1</span>
            <button type="button" id="audit-next-btn" class="btn btn-secondary btn-sm">Next</button>
          </div>
        </div>
      </section>
    </main>
  </div>

  <!-- Confirmation & Note Modal -->
  <div id="confirm-modal" class="modal-backdrop hidden" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
    <div class="modal-card">
      <h3 id="confirm-title">Please Confirm</h3>
      <p id="confirm-body" class="muted"></p>
      <div class="field mt-3">
        <label for="confirm-reason-input">Reason / Internal Note</label>
        <input id="confirm-reason-input" type="text" placeholder="Add a short note…" />
      </div>
      <div class="modal-actions">
        <button type="button" id="confirm-cancel-btn" class="btn btn-secondary">Go Back</button>
        <button type="button" id="confirm-exec-btn" class="btn btn-danger">Confirm</button>
      </div>
    </div>
  </div>

  <script src="/backend/admin/portal.js" defer></script>
</body>
</html>
`;

export const ADMIN_PORTAL_CSS = `:root {
  --ink: #17150f;
  --ink-soft: #26231a;
  --ink-line: #343025;
  --paper: #fbf9f4;
  --surface: #f4f0e6;
  --card: #ffffff;
  --border: #d8d2c5;
  --border-strong: #17150f;
  --text: #17150f;
  --muted: #655f52;
  --brand: #ff4f14;
  --danger: #dc2626;
  --danger-hover: #b91c1c;
  --ok: #059669;
  --warn: #d97706;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--surface);
  color: var(--text);
  line-height: 1.45;
}

.ref-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-weight: 700;
}

.small-dim {
  font-size: 12px;
  color: #b7b0a0;
  margin: 0;
}

.small-muted {
  font-size: 12px;
  color: var(--muted);
}

.hidden {
  display: none !important;
}

.auth-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.auth-card {
  width: 100%;
  max-width: 430px;
  background: var(--card);
  border: 2px solid var(--border-strong);
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 12px 30px rgba(23, 21, 15, 0.08);
}

.auth-head {
  background: var(--ink);
  color: var(--paper);
  padding: 22px 24px;
}

.auth-head h1 {
  margin: 6px 0 6px;
  font-size: 24px;
  font-weight: 800;
}

.eyebrow-brand {
  margin: 0;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--brand);
  font-weight: 700;
}

.sub-dim {
  margin: 0;
  font-size: 13px;
  color: #c8c2b4;
}

.auth-body {
  padding: 24px;
}

.console-shell {
  min-height: 100vh;
  display: flex;
}

@media (max-width: 900px) {
  .console-shell {
    flex-direction: column;
  }
}

.sidebar {
  width: 248px;
  flex-shrink: 0;
  background: var(--ink);
  color: var(--paper);
  padding: 20px 16px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  border-right: 1px solid var(--ink-line);
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  align-self: flex-start;
}

@media (max-width: 900px) {
  .sidebar {
    width: 100%;
    position: static;
    height: auto;
    overflow-y: visible;
  }
}

.brand-title {
  margin: 8px 0 2px;
  font-size: 19px;
  font-weight: 800;
}

.side-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.nav-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 9px 12px;
  border-radius: 4px;
  border: none;
  background: transparent;
  color: #cfc9bc;
  font-size: 13px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}

.nav-btn:hover {
  background: var(--ink-soft);
  color: var(--paper);
}

.nav-btn.active {
  background: var(--paper);
  color: var(--ink);
  font-weight: 800;
}

.nav-pill {
  background: var(--brand);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  padding: 1px 7px;
  border-radius: 99px;
}

.admin-identity {
  padding: 11px 12px;
  border-radius: 4px;
  background: var(--ink-soft);
  border: 1px solid var(--ink-line);
}

.identity-name {
  margin: 3px 0 2px;
  font-weight: 700;
  font-size: 13px;
}

.sidebar-footer {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.main-pane {
  flex: 1;
  min-width: 0;
  padding: 24px 28px 48px;
  max-width: 1320px;
}

.page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  border-bottom: 2px solid var(--border-strong);
  padding-bottom: 14px;
  margin-bottom: 18px;
}

.eyebrow {
  margin: 0;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--brand);
  font-weight: 700;
}

.page-header h1 {
  margin: 4px 0 0;
  font-size: 26px;
  font-weight: 900;
  letter-spacing: -0.02em;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

@media (max-width: 1180px) {
  .kpi-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 13px 14px;
}

.kpi-label {
  margin: 0;
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
}

.kpi-val {
  margin: 6px 0 3px;
  font-size: 22px;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}

.kpi-val.highlight {
  color: var(--brand);
}

.kpi-sub {
  margin: 0;
  font-size: 11px;
  color: var(--muted);
}

.card {
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 20px;
}

.settings-card {
  max-width: 560px;
}

.fee-example {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: 4px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 13px;
  color: var(--text);
}

.section-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 14px;
}

.section-toolbar h2, .card h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 800;
}

.toolbar-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.input-sm, .select-sm {
  height: 34px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 12px;
  background: #fff;
  color: var(--text);
}

.input-sm {
  min-width: 210px;
}

.muted {
  margin: 0;
  color: var(--muted);
  font-size: 13px;
}

.muted-xs {
  margin: 4px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.mb-3 {
  margin-bottom: 14px;
}

.mt-3 {
  margin-top: 12px;
}

.badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 3px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
}

.badge-brand {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
}

.badge-ok {
  background: #ecfdf5;
  border-color: #6ee7b7;
  color: #065f46;
}

.badge-warn {
  background: #fffbeb;
  border-color: #fcd34d;
  color: #92400e;
}

.badge-danger {
  background: #fef2f2;
  border-color: #fca5a5;
  color: #991b1b;
}

.card-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 12px;
}

.inline-form .field {
  margin-bottom: 0;
}

.field label {
  font-size: 12px;
  font-weight: 700;
}

.field input {
  height: 40px;
  padding: 0 11px;
  border: 1px solid var(--border);
  border-radius: 4px;
  font-size: 13px;
  background: #fff;
  color: var(--text);
  width: 100%;
}

.password-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.password-wrap input {
  padding-right: 62px;
}

.pw-toggle {
  position: absolute;
  right: 6px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--surface);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.inline-form {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}

.grow {
  flex: 1;
}

.btn {
  height: 38px;
  padding: 0 14px;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
}

.btn-sm {
  height: 30px;
  padding: 0 10px;
  font-size: 12px;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-block {
  width: 100%;
}

.btn-primary {
  background: var(--ink);
  color: var(--paper);
}

.btn-primary:hover:not(:disabled) {
  background: var(--brand);
}

.btn-secondary {
  background: var(--surface);
  color: var(--text);
  border-color: var(--border);
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.btn-ghost {
  background: transparent;
  color: var(--paper);
  border-color: var(--ink-line);
}

.btn-ghost:hover:not(:disabled) {
  background: var(--ink-soft);
}

.btn-danger {
  background: var(--danger);
  color: #fff;
}

.btn-danger:hover:not(:disabled) {
  background: var(--danger-hover);
}

.row-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.banner {
  padding: 11px 14px;
  border-radius: 4px;
  border: 1px solid var(--border);
  border-left-width: 4px;
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 16px;
  background: var(--card);
}

.banner-error {
  border-left-color: var(--danger);
  color: var(--danger);
  background: #fef2f2;
}

.banner-ok {
  border-left-color: var(--ok);
  color: #065f46;
  background: #ecfdf5;
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  text-align: left;
}

.data-table th {
  padding: 9px 10px;
  border-bottom: 2px solid var(--border-strong);
  font-size: 11px;
  font-weight: 700;
  color: var(--muted);
}

.data-table td {
  padding: 11px 10px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.cell-primary {
  font-weight: 700;
  color: var(--text);
}

.cell-sub {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
}

.empty-cell {
  text-align: center;
  padding: 26px !important;
  color: var(--muted);
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 14px;
  margin-top: 6px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(23, 21, 15, 0.62);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  z-index: 50;
}

.modal-card {
  width: 100%;
  max-width: 450px;
  background: var(--card);
  border: 2px solid var(--border-strong);
  border-radius: 6px;
  padding: 22px;
}

.modal-card h3 {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 800;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}
`;

export const ADMIN_PORTAL_JS = `(function () {
  "use strict";

  var accessToken = null;
  var currentUser = null;
  var activeTab = "applications";
  var pendingConfirm = null;
  var platformCurrency = "PKR";

  var pages = {
    apps: { page: 1, totalPages: 1 },
    users: { page: 1, totalPages: 1 },
    orders: { page: 1, totalPages: 1 },
    tickets: { page: 1, totalPages: 1 },
    audit: { page: 1, totalPages: 1 },
  };

  var ROLE_NAMES = {
    CUSTOMER: "Customer",
    ATTENDEE: "Customer",
    ORGANIZER: "Organizer",
    GATE_STAFF: "Gate Staff",
    ADMIN: "Administrator",
  };

  var ORDER_STATUS_NAMES = {
    CONFIRMED: "Completed",
    PENDING: "Pending",
    FLAGGED: "Flagged",
    CANCELLED: "Cancelled",
  };

  var TICKET_STATUS_NAMES = {
    ISSUED: "Valid",
    CHECKED_IN: "Checked In",
    REVOKED: "Cancelled",
    VOID: "Void",
  };

  var APP_STATUS_NAMES = {
    PENDING: "Pending Review",
    APPROVED: "Approved",
    REJECTED: "Declined",
  };

  function $(id) {
    return document.getElementById(id);
  }

  function formatMoney(minor, currency) {
    var safe = isFinite(Number(minor)) ? Math.trunc(Number(minor)) : 0;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || platformCurrency || "PKR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe / 100);
  }

  function formatDate(val) {
    if (!val) return "—";
    var d = new Date(val);
    return isNaN(d.getTime())
      ? String(val)
      : d.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
  }

  function shortRef(id) {
    return id ? "#" + String(id).slice(0, 8).toUpperCase() : "—";
  }

  function friendlyActivityLabel(rawAction) {
    var a = String(rawAction || "");
    if (a === "ORGANIZER_APPROVED") return "Partner Approved";
    if (a === "ORGANIZER_REJECTED") return "Partner Declined";
    if (a === "PARTNER_APPLICATION_SUBMITTED") return "Partner Request Submitted";
    if (a === "GATE_STAFF_CREATED") return "Gate Staff Added";
    if (a === "GATE_STAFF_UPDATED") return "Gate Staff Updated";
    if (a === "RESALE_LISTING_CREATED") return "Resale Ticket Listed";
    if (a === "RESALE_LISTING_PURCHASED") return "Resale Ticket Purchased";
    if (a === "RESALE_LISTING_UPDATED") return "Resale Listing Updated";
    if (a === "ORDER_FLAGGED") return "Order Flagged";
    if (a === "TICKET_REVOKED") return "Ticket Cancelled";
    if (a === "USER_SUSPENDED") return "Account Suspended";
    if (a === "COMMISSION_RATE_UPDATED") return "Resale Fee Updated";
    if (a.indexOf("applications") !== -1) return "Partner Request Submitted";
    if (a.indexOf("gate-staff") !== -1) return "Gate Staff Added";
    if (a.indexOf("resale") !== -1) return "Resale Listing Activity";
    if (a.indexOf("orders") !== -1 || a.indexOf("checkout") !== -1) return "Order Placed";
    return a.replace(/_/g, " ");
  }

  function friendlyActivitySummary(entry) {
    var s = String(entry.summary || "");
    if (!s || s.indexOf("Mutation completed successfully") === 0) {
      return friendlyActivityLabel(entry.action) + " completed.";
    }
    return s;
  }

  function updateFeePreview() {
    var rate = Number($("commission-input").value);
    if (!isFinite(rate) || rate < 0 || rate > 50) return;
    var feeMinor = Math.round(10000 * (rate / 100));
    var payoutMinor = 10000 - feeMinor;
    $("fee-preview").textContent =
      "Example on a " +
      formatMoney(10000, platformCurrency) +
      " resale ticket: Platform fee " +
      formatMoney(feeMinor, platformCurrency) +
      " · Seller payout " +
      formatMoney(payoutMinor, platformCurrency);
  }

  function readCookie(name) {
    var escaped = name.replace(/[.*+?^\${}()|[\\]\\\\]/g, "\\\\$&");
    var match = document.cookie.match(new RegExp("(?:^|; )" + escaped + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : null;
  }

  function showBanner(el, tone, message) {
    if (!el) return;
    el.textContent = message;
    el.className = "banner " + (tone === "error" ? "banner-error" : "banner-ok");
  }

  function hideBanner(el) {
    if (!el) return;
    el.className = "banner hidden";
    el.textContent = "";
  }

  function clearChildren(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function makeBadge(text, variant) {
    var span = document.createElement("span");
    span.className = "badge" + (variant ? " badge-" + variant : "");
    span.textContent = text;
    return span;
  }

  function setEmptyRow(tbody, colSpan, message) {
    clearChildren(tbody);
    var tr = document.createElement("tr");
    var td = document.createElement("td");
    td.colSpan = colSpan;
    td.className = "empty-cell";
    td.textContent = message;
    tr.appendChild(td);
    tbody.appendChild(tr);
  }

  async function tryRefreshToken() {
    try {
      var headers = { "Content-Type": "application/json" };
      var xsrf = readCookie("XSRF-TOKEN");
      if (xsrf) {
        headers["X-XSRF-TOKEN"] = xsrf;
      }
      var res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: headers,
      });
      if (!res.ok) {
        accessToken = null;
        currentUser = null;
        return false;
      }
      var data = await res.json();
      if (data && data.accessToken) {
        accessToken = data.accessToken;
      }
      if (data && data.user) {
        currentUser = data.user;
      } else if (accessToken) {
        var meRes = await fetch("/api/v1/auth/me", {
          credentials: "include",
          headers: { Authorization: "Bearer " + accessToken },
        });
        if (meRes.ok) {
          var meData = await meRes.json();
          currentUser = meData.user || null;
        }
      }
      return Boolean(accessToken && currentUser && currentUser.role === "ADMIN");
    } catch (_err) {
      accessToken = null;
      currentUser = null;
      return false;
    }
  }

  async function apiCall(path, options) {
    var opts = options || {};
    var headers = Object.assign({}, opts.headers || {});
    if (opts.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (accessToken) {
      headers["Authorization"] = "Bearer " + accessToken;
    }
    var xsrf = readCookie("XSRF-TOKEN");
    if (xsrf) {
      headers["X-XSRF-TOKEN"] = xsrf;
    }

    var exec = function () {
      return fetch("/api/v1" + path, {
        method: opts.method || "GET",
        credentials: "include",
        headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
    };

    var res = await exec();
    if (res.status === 401 && !opts.skipRefresh) {
      var refreshed = await tryRefreshToken();
      if (refreshed) {
        headers["Authorization"] = "Bearer " + accessToken;
        res = await exec();
      } else {
        switchToLogin("Your session has expired. Please sign in again.");
        throw new Error("Session expired");
      }
    }

    var text = await res.text();
    var json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch (_e) {
      json = null;
    }

    if (!res.ok) {
      var msg =
        (json && json.error && json.error.message) ||
        (json && json.message) ||
        res.statusText ||
        "Unable to complete action";
      throw new Error(msg);
    }

    return json;
  }

  function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll(".nav-btn").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabName);
    });
    ["applications", "users", "orders", "tickets", "settings", "audit"].forEach(function (name) {
      var el = $("tab-" + name);
      if (el) {
        el.classList.toggle("hidden", name !== tabName);
      }
    });
    loadActiveTab();
  }

  function loadActiveTab() {
    if (activeTab === "applications") return loadApplications();
    if (activeTab === "users") return loadUsers();
    if (activeTab === "orders") return loadOrders();
    if (activeTab === "tickets") return loadTickets();
    if (activeTab === "audit") return loadAuditLogs();
    return Promise.resolve();
  }

  async function refreshEverything() {
    await Promise.all([loadOverview(), loadActiveTab()]);
  }

  async function loadOverview() {
    try {
      var ov = await apiCall("/admin/overview");
      if (!ov) return;

      $("kpi-users-val").textContent = String(ov.users.total);
      $("kpi-users-sub").textContent =
        ov.users.organizers + " organizers · " + ov.users.suspended + " suspended";

      var pending = ov.applications.pending || 0;
      $("kpi-apps-val").textContent = String(pending);
      $("kpi-apps-val").classList.toggle("highlight", pending > 0);
      var pill = $("nav-pending-badge");
      pill.textContent = String(pending);
      pill.classList.toggle("hidden", pending === 0);

      $("kpi-events-val").textContent = String(ov.events.published);
      $("kpi-events-sub").textContent = ov.events.total + " total scheduled";

      if (ov.orders && ov.orders.currency) {
        platformCurrency = ov.orders.currency;
      }
      $("kpi-revenue-val").textContent = formatMoney(
        ov.orders.grossVolumeMinor,
        platformCurrency,
      );
      $("kpi-orders-sub").textContent =
        ov.orders.total + " orders · " + ov.orders.flagged + " flagged";

      $("kpi-tickets-val").textContent = String(ov.tickets.issued);
      $("kpi-tickets-sub").textContent =
        ov.tickets.checkedIn + " checked in · " + ov.tickets.revoked + " cancelled";

      $("kpi-resale-val").textContent = String(ov.resale.active) + " listed";
      $("kpi-resale-sub").textContent =
        ov.resale.sold + " resold · " + ov.commissionRatePercent + "% fee";

      if (ov.commissionRatePercent !== undefined) {
        $("commission-input").value = String(ov.commissionRatePercent);
        updateFeePreview();
      }
      $("last-synced").textContent = "Updated " + new Date().toLocaleTimeString();
    } catch (err) {
      showBanner($("action-banner"), "error", err.message);
    }
  }

  async function loadApplications() {
    var tbody = $("apps-tbody");
    try {
      var status = $("apps-status-filter").value;
      var qs = new URLSearchParams({
        page: String(pages.apps.page),
        pageSize: "12",
      });
      if (status) qs.set("status", status);

      var data = await apiCall("/admin/organizer-applications?" + qs.toString());
      var items = (data && data.items) || [];
      var total = (data && data.total) || 0;
      pages.apps.totalPages = Math.max(1, Math.ceil(total / ((data && data.pageSize) || 12)));

      $("apps-page-info").textContent =
        "Page " + pages.apps.page + " of " + pages.apps.totalPages + " (" + total + ")";
      $("apps-prev").disabled = pages.apps.page <= 1;
      $("apps-next").disabled = pages.apps.page >= pages.apps.totalPages;

      if (items.length === 0) {
        setEmptyRow(tbody, 6, "No partner requests found.");
        return;
      }

      clearChildren(tbody);
      items.forEach(function (app) {
        var tr = document.createElement("tr");

        var tdOrg = document.createElement("td");
        var orgTitle = document.createElement("div");
        orgTitle.className = "cell-primary";
        orgTitle.textContent = app.organizationName || "—";
        var orgEmail = document.createElement("div");
        orgEmail.className = "cell-sub";
        orgEmail.textContent = app.contactEmail || "";
        tdOrg.appendChild(orgTitle);
        tdOrg.appendChild(orgEmail);
        tr.appendChild(tdOrg);

        var tdApplicant = document.createElement("td");
        var fullName = app.applicant
          ? ((app.applicant.firstName || "") + " " + (app.applicant.lastName || "")).trim()
          : "Applicant";
        var appName = document.createElement("div");
        appName.className = "cell-primary";
        appName.textContent = fullName || "Applicant";
        if (app.applicant && app.applicant.email) {
          var appSub = document.createElement("div");
          appSub.className = "cell-sub";
          appSub.textContent = app.applicant.email;
          tdApplicant.appendChild(appName);
          tdApplicant.appendChild(appSub);
        } else {
          tdApplicant.appendChild(appName);
        }
        tr.appendChild(tdApplicant);

        var tdDesc = document.createElement("td");
        tdDesc.textContent = app.venueDescription || "—";
        if (app.rejectionReason) {
          var rej = document.createElement("div");
          rej.className = "cell-sub";
          rej.textContent = "Note: " + app.rejectionReason;
          tdDesc.appendChild(rej);
        }
        tr.appendChild(tdDesc);

        var tdStatus = document.createElement("td");
        var tone =
          app.status === "APPROVED" ? "ok" : app.status === "REJECTED" ? "danger" : "warn";
        tdStatus.appendChild(makeBadge(APP_STATUS_NAMES[app.status] || app.status, tone));
        tr.appendChild(tdStatus);

        var tdDate = document.createElement("td");
        tdDate.textContent = formatDate(app.createdAt);
        tr.appendChild(tdDate);

        var tdActions = document.createElement("td");
        var wrap = document.createElement("div");
        wrap.className = "row-actions";

        if (app.status !== "APPROVED") {
          var approveBtn = document.createElement("button");
          approveBtn.type = "button";
          approveBtn.className = "btn btn-primary btn-sm";
          approveBtn.textContent = "Approve";
          approveBtn.addEventListener("click", async function () {
            approveBtn.disabled = true;
            try {
              await apiCall("/admin/organizers/" + encodeURIComponent(app.userId) + "/approve", {
                method: "PATCH",
                body: { reason: "Approved partner request for " + app.organizationName },
              });
              showBanner(
                $("action-banner"),
                "ok",
                app.organizationName + " is now approved to host events."
              );
              await refreshEverything();
            } catch (err) {
              showBanner($("action-banner"), "error", err.message);
              approveBtn.disabled = false;
            }
          });
          wrap.appendChild(approveBtn);
        }

        if (app.status === "PENDING") {
          var rejectBtn = document.createElement("button");
          rejectBtn.type = "button";
          rejectBtn.className = "btn btn-danger btn-sm";
          rejectBtn.textContent = "Decline";
          rejectBtn.addEventListener("click", function () {
            openConfirm({
              kind: "reject-organizer",
              title: "Decline Partner Request",
              prompt:
                "Decline the organizer request from " +
                app.organizationName +
                "? Please share a short reason so the applicant knows what to update.",
              successText: "Declined partner request from " + app.organizationName + ".",
              targetId: app.userId,
              requireReason: true,
              defaultReason: "",
            });
          });
          wrap.appendChild(rejectBtn);
        }

        tdActions.appendChild(wrap);
        tr.appendChild(tdActions);
        tbody.appendChild(tr);
      });
    } catch (err) {
      setEmptyRow(tbody, 6, "Unable to load partner requests: " + err.message);
    }
  }

  async function loadUsers() {
    var tbody = $("users-tbody");
    try {
      var q = $("users-q").value.trim();
      var role = $("users-role-filter").value;
      var qs = new URLSearchParams({
        page: String(pages.users.page),
        pageSize: "15",
      });
      if (q) qs.set("q", q);
      if (role && role !== "ALL") qs.set("role", role);

      var data = await apiCall("/admin/users?" + qs.toString());
      var items = (data && data.items) || [];
      var total = (data && data.total) || 0;
      pages.users.totalPages = Math.max(1, Math.ceil(total / ((data && data.pageSize) || 15)));

      $("users-page-info").textContent =
        "Page " + pages.users.page + " of " + pages.users.totalPages + " (" + total + " accounts)";
      $("users-prev").disabled = pages.users.page <= 1;
      $("users-next").disabled = pages.users.page >= pages.users.totalPages;

      if (items.length === 0) {
        setEmptyRow(tbody, 6, "No accounts match your search.");
        return;
      }

      clearChildren(tbody);
      items.forEach(function (u) {
        var tr = document.createElement("tr");
        var displayName = ((u.firstName || "") + " " + (u.lastName || "")).trim() || "—";

        var tdName = document.createElement("td");
        tdName.className = "cell-primary";
        tdName.textContent = displayName;
        tr.appendChild(tdName);

        var tdEmail = document.createElement("td");
        tdEmail.textContent = u.email;
        tr.appendChild(tdEmail);

        var tdRole = document.createElement("td");
        tdRole.appendChild(
          makeBadge(
            ROLE_NAMES[u.role] || u.role,
            u.role === "ADMIN" ? "brand" : u.role === "ORGANIZER" ? "ok" : ""
          )
        );
        tr.appendChild(tdRole);

        var tdState = document.createElement("td");
        tdState.appendChild(
          makeBadge(u.isSuspended ? "Suspended" : "Active", u.isSuspended ? "danger" : "ok")
        );
        tr.appendChild(tdState);

        var tdCreated = document.createElement("td");
        tdCreated.textContent = formatDate(u.createdAt);
        tr.appendChild(tdCreated);

        var tdActions = document.createElement("td");
        var wrap = document.createElement("div");
        wrap.className = "row-actions";

        if (u.role === "CUSTOMER" && !u.isSuspended) {
          var promoteBtn = document.createElement("button");
          promoteBtn.type = "button";
          promoteBtn.className = "btn btn-secondary btn-sm";
          promoteBtn.textContent = "Grant Organizer Access";
          promoteBtn.addEventListener("click", async function () {
            promoteBtn.disabled = true;
            try {
              await apiCall("/admin/organizers/" + encodeURIComponent(u.id) + "/approve", {
                method: "PATCH",
                body: { reason: "Granted organizer access to " + u.email },
              });
              showBanner($("action-banner"), "ok", displayName + " is now an approved Organizer.");
              await refreshEverything();
            } catch (err) {
              showBanner($("action-banner"), "error", err.message);
              promoteBtn.disabled = false;
            }
          });
          wrap.appendChild(promoteBtn);
        }

        if (!u.isSuspended && u.role !== "ADMIN" && (!currentUser || u.id !== currentUser.id)) {
          var suspBtn = document.createElement("button");
          suspBtn.type = "button";
          suspBtn.className = "btn btn-danger btn-sm";
          suspBtn.textContent = "Suspend";
          suspBtn.addEventListener("click", function () {
            openConfirm({
              kind: "suspend-user",
              title: "Suspend Account",
              prompt:
                "Suspend " +
                displayName +
                " (" +
                u.email +
                ")? They will be signed out immediately and unable to access their account.",
              successText: "Suspended account for " + u.email + ".",
              targetId: u.id,
              requireReason: false,
              defaultReason: "Account suspended by management",
            });
          });
          wrap.appendChild(suspBtn);
        }

        tdActions.appendChild(wrap);
        tr.appendChild(tdActions);
        tbody.appendChild(tr);
      });
    } catch (err) {
      setEmptyRow(tbody, 6, "Unable to load accounts: " + err.message);
    }
  }

  async function loadOrders() {
    var tbody = $("orders-tbody");
    try {
      var status = $("orders-status-filter").value;
      var qs = new URLSearchParams({
        page: String(pages.orders.page),
        pageSize: "15",
      });
      if (status && status !== "ALL") qs.set("status", status);

      var data = await apiCall("/admin/orders?" + qs.toString());
      var items = (data && data.items) || [];
      var total = (data && data.total) || 0;
      pages.orders.totalPages = Math.max(1, Math.ceil(total / ((data && data.pageSize) || 15)));

      $("orders-page-info").textContent =
        "Page " + pages.orders.page + " of " + pages.orders.totalPages + " (" + total + " orders)";
      $("orders-prev").disabled = pages.orders.page <= 1;
      $("orders-next").disabled = pages.orders.page >= pages.orders.totalPages;

      if (items.length === 0) {
        setEmptyRow(tbody, 7, "No orders found.");
        return;
      }

      clearChildren(tbody);
      items.forEach(function (o) {
        var tr = document.createElement("tr");

        var tdRef = document.createElement("td");
        tdRef.className = "ref-code";
        tdRef.textContent = shortRef(o.id);
        tr.appendChild(tdRef);

        var tdBuyer = document.createElement("td");
        if (o.buyer) {
          var bName = document.createElement("div");
          bName.className = "cell-primary";
          bName.textContent =
            ((o.buyer.firstName || "") + " " + (o.buyer.lastName || "")).trim() || o.buyer.email;
          var bEmail = document.createElement("div");
          bEmail.className = "cell-sub";
          bEmail.textContent = o.buyer.email;
          tdBuyer.appendChild(bName);
          tdBuyer.appendChild(bEmail);
        } else {
          tdBuyer.textContent = "Customer";
        }
        tr.appendChild(tdBuyer);

        var tdEvent = document.createElement("td");
        tdEvent.textContent = o.eventName || "Event";
        tr.appendChild(tdEvent);

        var tdAmt = document.createElement("td");
        tdAmt.className = "cell-primary";
        tdAmt.textContent = formatMoney(o.totalAmountMinor, o.currency);
        tr.appendChild(tdAmt);

        var tdStatus = document.createElement("td");
        var tone = o.status === "FLAGGED" ? "danger" : o.status === "CONFIRMED" ? "ok" : "warn";
        tdStatus.appendChild(makeBadge(ORDER_STATUS_NAMES[o.status] || o.status, tone));
        tr.appendChild(tdStatus);

        var tdDate = document.createElement("td");
        tdDate.textContent = formatDate(o.createdAt);
        tr.appendChild(tdDate);

        var tdActions = document.createElement("td");
        if (o.status !== "FLAGGED") {
          var flagBtn = document.createElement("button");
          flagBtn.type = "button";
          flagBtn.className = "btn btn-danger btn-sm";
          flagBtn.textContent = "Flag Order";
          flagBtn.addEventListener("click", function () {
            openConfirm({
              kind: "flag-order",
              title: "Flag Suspicious Order",
              prompt:
                "Flag Order " +
                shortRef(o.id) +
                " for review? All tickets in this order will immediately stop working at venue entry gates.",
              successText: "Order " + shortRef(o.id) + " has been flagged and its tickets blocked.",
              targetId: o.id,
              requireReason: false,
              defaultReason: "Flagged for fraud review",
            });
          });
          tdActions.appendChild(flagBtn);
        }
        tr.appendChild(tdActions);
        tbody.appendChild(tr);
      });
    } catch (err) {
      setEmptyRow(tbody, 7, "Unable to load orders: " + err.message);
    }
  }

  async function loadTickets() {
    var tbody = $("tickets-tbody");
    try {
      var status = $("tickets-status-filter").value;
      var qs = new URLSearchParams({
        page: String(pages.tickets.page),
        pageSize: "15",
      });
      if (status && status !== "ALL") qs.set("status", status);

      var data = await apiCall("/admin/tickets?" + qs.toString());
      var items = (data && data.items) || [];
      var total = (data && data.total) || 0;
      pages.tickets.totalPages = Math.max(1, Math.ceil(total / ((data && data.pageSize) || 15)));

      $("tickets-page-info").textContent =
        "Page " + pages.tickets.page + " of " + pages.tickets.totalPages + " (" + total + " tickets)";
      $("tickets-prev").disabled = pages.tickets.page <= 1;
      $("tickets-next").disabled = pages.tickets.page >= pages.tickets.totalPages;

      if (items.length === 0) {
        setEmptyRow(tbody, 7, "No tickets found.");
        return;
      }

      clearChildren(tbody);
      items.forEach(function (t) {
        var tr = document.createElement("tr");

        var tdRef = document.createElement("td");
        tdRef.className = "ref-code";
        tdRef.textContent = shortRef(t.id);
        tr.appendChild(tdRef);

        var tdEvent = document.createElement("td");
        tdEvent.textContent = t.eventName || "Event";
        tr.appendChild(tdEvent);

        var tdSeat = document.createElement("td");
        tdSeat.className = "cell-primary";
        tdSeat.textContent = t.seatCode || "General Admission";
        tr.appendChild(tdSeat);

        var tdOwner = document.createElement("td");
        if (t.owner) {
          var oName = document.createElement("div");
          oName.className = "cell-primary";
          oName.textContent =
            ((t.owner.firstName || "") + " " + (t.owner.lastName || "")).trim() || t.owner.email;
          var oEmail = document.createElement("div");
          oEmail.className = "cell-sub";
          oEmail.textContent = t.owner.email;
          tdOwner.appendChild(oName);
          tdOwner.appendChild(oEmail);
        } else {
          tdOwner.textContent = "Ticket Holder";
        }
        tr.appendChild(tdOwner);

        var tdFace = document.createElement("td");
        tdFace.textContent = formatMoney(t.faceValueMinor);
        tr.appendChild(tdFace);

        var tdStatus = document.createElement("td");
        var tone =
          t.status === "ISSUED" ? "ok" : t.status === "REVOKED" ? "danger" : "";
        tdStatus.appendChild(makeBadge(TICKET_STATUS_NAMES[t.status] || t.status, tone));
        tr.appendChild(tdStatus);

        var tdActions = document.createElement("td");
        if (t.status !== "REVOKED") {
          var revBtn = document.createElement("button");
          revBtn.type = "button";
          revBtn.className = "btn btn-danger btn-sm";
          revBtn.textContent = "Cancel Ticket";
          revBtn.addEventListener("click", function () {
            var seatLabel = t.seatCode || "General Admission";
            openConfirm({
              kind: "revoke-ticket",
              title: "Cancel Ticket & Reopen Seat",
              prompt:
                "Cancel Pass " +
                shortRef(t.id) +
                " (" +
                seatLabel +
                ")? The customer's pass will no longer scan at the gate and seat " +
                seatLabel +
                " will reopen for sale.",
              successText: "Cancelled Pass " + shortRef(t.id) + " and reopened " + seatLabel + ".",
              targetId: t.id,
              requireReason: true,
              defaultReason: "",
            });
          });
          tdActions.appendChild(revBtn);
        }
        tr.appendChild(tdActions);
        tbody.appendChild(tr);
      });
    } catch (err) {
      setEmptyRow(tbody, 7, "Unable to load tickets: " + err.message);
    }
  }

  async function loadAuditLogs() {
    var tbody = $("audit-tbody");
    try {
      var qs = new URLSearchParams({
        page: String(pages.audit.page),
        pageSize: "15",
      });

      var data = await apiCall("/admin/audit-logs?" + qs.toString());
      var rawItems = (data && data.items) || [];
      var items = rawItems.filter(function (entry) {
        return !/^(GET|POST|PUT|PATCH|DELETE)\\s+\\//i.test(String(entry.action || ""));
      });
      var total = (data && data.total) || 0;
      pages.audit.totalPages = Math.max(1, Math.ceil(total / ((data && data.pageSize) || 15)));

      $("audit-page-label").textContent =
        "Page " + pages.audit.page + " of " + pages.audit.totalPages + " (" + total + " records)";
      $("audit-prev-btn").disabled = pages.audit.page <= 1;
      $("audit-next-btn").disabled = pages.audit.page >= pages.audit.totalPages;

      if (items.length === 0) {
        setEmptyRow(tbody, 3, "No management activity recorded yet.");
        return;
      }

      clearChildren(tbody);
      items.forEach(function (entry) {
        var tr = document.createElement("tr");

        var tdAction = document.createElement("td");
        tdAction.appendChild(makeBadge(friendlyActivityLabel(entry.action), ""));
        tr.appendChild(tdAction);

        var tdSummary = document.createElement("td");
        tdSummary.textContent = friendlyActivitySummary(entry);
        tr.appendChild(tdSummary);

        var tdTime = document.createElement("td");
        tdTime.textContent = formatDate(entry.createdAt);
        tr.appendChild(tdTime);

        tbody.appendChild(tr);
      });
    } catch (err) {
      setEmptyRow(tbody, 3, "Unable to load activity history: " + err.message);
    }
  }

  function switchToLogin(errorMessage) {
    accessToken = null;
    currentUser = null;
    $("console-view").classList.add("hidden");
    $("login-view").classList.remove("hidden");
    if (errorMessage) {
      showBanner($("login-error"), "error", errorMessage);
    } else {
      hideBanner($("login-error"));
    }
  }

  async function switchToConsole() {
    $("login-view").classList.add("hidden");
    $("console-view").classList.remove("hidden");
    $("admin-name").textContent =
      ((currentUser.firstName || "") + " " + (currentUser.lastName || "")).trim() ||
      "Administrator";
    $("admin-email").textContent = currentUser.email || "";
    hideBanner($("action-banner"));
    await refreshEverything();
  }

  function openConfirm(action) {
    pendingConfirm = action;
    $("confirm-title").textContent = action.title || "Please Confirm";
    $("confirm-body").textContent = action.prompt || "";
    $("confirm-reason-input").value = action.defaultReason || "";
    $("confirm-reason-input").placeholder = action.requireReason
      ? "Please enter a reason…"
      : "Optional note…";
    $("confirm-modal").classList.remove("hidden");
    $("confirm-reason-input").focus();
  }

  function closeConfirm() {
    pendingConfirm = null;
    $("confirm-modal").classList.add("hidden");
  }

  async function executePendingConfirm() {
    if (!pendingConfirm) return;
    var action = pendingConfirm;
    var reason = $("confirm-reason-input").value.trim();
    if (action.requireReason && !reason) {
      showBanner($("action-banner"), "error", "Please enter a reason before confirming.");
      return;
    }

    $("confirm-exec-btn").disabled = true;
    try {
      if (action.kind === "reject-organizer") {
        await apiCall("/admin/organizers/" + encodeURIComponent(action.targetId) + "/reject", {
          method: "PATCH",
          body: { reason: reason },
        });
      } else if (action.kind === "flag-order") {
        await apiCall("/admin/orders/" + encodeURIComponent(action.targetId) + "/flag", {
          method: "PATCH",
          body: reason ? { reason: reason } : {},
        });
      } else if (action.kind === "suspend-user") {
        await apiCall("/admin/users/" + encodeURIComponent(action.targetId) + "/suspend", {
          method: "PATCH",
          body: reason ? { reason: reason } : {},
        });
      } else if (action.kind === "revoke-ticket") {
        await apiCall("/admin/tickets/" + encodeURIComponent(action.targetId), {
          method: "DELETE",
          body: { reason: reason },
        });
      }
      closeConfirm();
      showBanner($("action-banner"), "ok", action.successText || "Action completed.");
      await refreshEverything();
    } catch (err) {
      closeConfirm();
      showBanner($("action-banner"), "error", err.message);
    } finally {
      $("confirm-exec-btn").disabled = false;
    }
  }

  // Event bindings
  document.querySelectorAll(".nav-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      switchTab(btn.getAttribute("data-tab"));
    });
  });

  $("commission-input").addEventListener("input", updateFeePreview);

  $("toggle-password").addEventListener("click", function () {
    var input = $("login-password");
    var showing = input.type === "text";
    input.type = showing ? "password" : "text";
    $("toggle-password").textContent = showing ? "Show" : "Hide";
    $("toggle-password").setAttribute("aria-label", showing ? "Show password" : "Hide password");
    $("toggle-password").setAttribute("aria-pressed", showing ? "false" : "true");
  });

  $("login-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    hideBanner($("login-error"));
    var email = $("login-email").value.trim();
    var password = $("login-password").value;
    if (!email || !password) {
      showBanner($("login-error"), "error", "Please enter your email and password.");
      return;
    }
    $("login-submit").disabled = true;
    try {
      var res = await apiCall("/auth/login", {
        method: "POST",
        body: { email: email, password: password },
        skipRefresh: true,
      });
      if (!res || !res.user || res.user.role !== "ADMIN") {
        await fetch("/api/v1/auth/logout", { method: "POST", credentials: "include" }).catch(
          function () {}
        );
        showBanner(
          $("login-error"),
          "error",
          "This portal is restricted to Administrator accounts."
        );
        return;
      }
      accessToken = res.accessToken;
      currentUser = res.user;
      $("login-password").value = "";
      await switchToConsole();
    } catch (err) {
      showBanner($("login-error"), "error", err.message);
    } finally {
      $("login-submit").disabled = false;
    }
  });

  $("logout-btn").addEventListener("click", async function () {
    try {
      await apiCall("/auth/logout", { method: "POST", skipRefresh: true });
    } catch (_e) {}
    switchToLogin();
  });

  $("refresh-all-btn").addEventListener("click", function () {
    refreshEverything();
  });

  // Filters & Pagination
  $("apps-status-filter").addEventListener("change", function () {
    pages.apps.page = 1;
    loadApplications();
  });
  $("apps-prev").addEventListener("click", function () {
    if (pages.apps.page > 1) {
      pages.apps.page -= 1;
      loadApplications();
    }
  });
  $("apps-next").addEventListener("click", function () {
    if (pages.apps.page < pages.apps.totalPages) {
      pages.apps.page += 1;
      loadApplications();
    }
  });

  $("users-search-form").addEventListener("submit", function (e) {
    e.preventDefault();
    pages.users.page = 1;
    loadUsers();
  });
  $("users-role-filter").addEventListener("change", function () {
    pages.users.page = 1;
    loadUsers();
  });
  $("users-prev").addEventListener("click", function () {
    if (pages.users.page > 1) {
      pages.users.page -= 1;
      loadUsers();
    }
  });
  $("users-next").addEventListener("click", function () {
    if (pages.users.page < pages.users.totalPages) {
      pages.users.page += 1;
      loadUsers();
    }
  });

  $("orders-status-filter").addEventListener("change", function () {
    pages.orders.page = 1;
    loadOrders();
  });
  $("orders-prev").addEventListener("click", function () {
    if (pages.orders.page > 1) {
      pages.orders.page -= 1;
      loadOrders();
    }
  });
  $("orders-next").addEventListener("click", function () {
    if (pages.orders.page < pages.orders.totalPages) {
      pages.orders.page += 1;
      loadOrders();
    }
  });

  $("tickets-status-filter").addEventListener("change", function () {
    pages.tickets.page = 1;
    loadTickets();
  });
  $("tickets-prev").addEventListener("click", function () {
    if (pages.tickets.page > 1) {
      pages.tickets.page -= 1;
      loadTickets();
    }
  });
  $("tickets-next").addEventListener("click", function () {
    if (pages.tickets.page < pages.tickets.totalPages) {
      pages.tickets.page += 1;
      loadTickets();
    }
  });

  $("audit-prev-btn").addEventListener("click", function () {
    if (pages.audit.page > 1) {
      pages.audit.page -= 1;
      loadAuditLogs();
    }
  });
  $("audit-next-btn").addEventListener("click", function () {
    if (pages.audit.page < pages.audit.totalPages) {
      pages.audit.page += 1;
      loadAuditLogs();
    }
  });

  $("commission-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    var rate = Number($("commission-input").value);
    if (!isFinite(rate) || rate < 0 || rate > 50) {
      showBanner($("action-banner"), "error", "Please enter a fee percentage between 0% and 50%.");
      return;
    }
    $("commission-submit").disabled = true;
    try {
      await apiCall("/admin/settings/commission", {
        method: "PUT",
        body: { commissionRatePercent: rate },
      });
      showBanner($("action-banner"), "ok", "Resale service fee updated to " + rate + "%.");
      await loadOverview();
    } catch (err) {
      showBanner($("action-banner"), "error", err.message);
    } finally {
      $("commission-submit").disabled = false;
    }
  });

  $("confirm-cancel-btn").addEventListener("click", closeConfirm);
  $("confirm-exec-btn").addEventListener("click", executePendingConfirm);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeConfirm();
  });

  (async function bootstrap() {
    var ok = await tryRefreshToken();
    if (ok) {
      await switchToConsole();
    } else {
      switchToLogin();
    }
  })();
})();
`;
