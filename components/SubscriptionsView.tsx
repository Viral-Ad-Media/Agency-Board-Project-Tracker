import {
  ArrowDown,
  ArrowUp,
  CreditCard,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Tooltip } from "./Tooltip";
import { escapeCsvCell, sanitizeExternalUrl } from "../lib/security";
import {
  RESOURCE_CATEGORIES,
  billingCycleLabel,
  computeMonthlySpend,
  formatDate,
  getAvatarColor,
  getInitials,
  getMemberName,
  isRenewalDueSoon,
  normalizedMonthlyCost,
  resourceCategoryLabel,
  resourceStatusLabel,
  type ResourceCategory,
  type TeamMemberDef,
  type WorkspaceResource,
} from "../lib/tasks";

type SubscriptionsViewProps = {
  resources: WorkspaceResource[];
  teamMembers: TeamMemberDef[];
  onAddResource: () => void;
  onEditResource: (resource: WorkspaceResource) => void;
  onDeleteResource: (resourceId: string) => void;
};

type SortKey = "name" | "category" | "cost" | "status" | "renewalDate";
type StatusFilter = "all" | "active" | "trial" | "due_soon" | "cancelled";

type SortHeaderProps = {
  sortKeyValue: SortKey;
  label: string;
  activeKey: SortKey;
  activeDir: "asc" | "desc";
  onSort: (key: SortKey) => void;
};

function SortHeader({ sortKeyValue, label, activeKey, activeDir, onSort }: SortHeaderProps) {
  const isActive = activeKey === sortKeyValue;
  return (
    <th
      aria-sort={
        isActive ? (activeDir === "asc" ? "ascending" : "descending") : "none"
      }
    >
      <button
        className={`resource-sort-btn${isActive ? " active" : ""}`}
        type="button"
        onClick={() => onSort(sortKeyValue)}
      >
        {label}
        {isActive ? (
          activeDir === "asc" ? (
            <ArrowUp size={11} aria-hidden="true" />
          ) : (
            <ArrowDown size={11} aria-hidden="true" />
          )
        ) : null}
      </button>
    </th>
  );
}

export function SubscriptionsView({
  resources,
  teamMembers,
  onAddResource,
  onEditResource,
  onDeleteResource,
}: SubscriptionsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>("cost");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"" | ResourceCategory>("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const monthlySpend = computeMonthlySpend(resources);
  const activeCount = resources.filter((resource) => resource.status !== "cancelled").length;
  const dueSoonCount = resources.filter(isRenewalDueSoon).length;

  const filteredAndSorted = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = resources.filter((resource) => {
      if (categoryFilter && resource.category !== categoryFilter) return false;
      if (statusFilter === "due_soon" && !isRenewalDueSoon(resource)) return false;
      if (
        statusFilter !== "all" &&
        statusFilter !== "due_soon" &&
        resource.status !== statusFilter
      ) {
        return false;
      }
      if (!query) return true;
      const ownerName = resource.ownerId ? getMemberName(teamMembers, resource.ownerId) : "";
      return (
        resource.name.toLowerCase().includes(query) ||
        resource.notes.toLowerCase().includes(query) ||
        ownerName.toLowerCase().includes(query)
      );
    });

    return filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortKey) {
        case "name":
          comparison = a.name.localeCompare(b.name);
          break;
        case "category":
          comparison = a.category.localeCompare(b.category);
          break;
        case "cost":
          comparison = normalizedMonthlyCost(a) - normalizedMonthlyCost(b);
          break;
        case "status":
          comparison = a.status.localeCompare(b.status);
          break;
        case "renewalDate":
          comparison = (a.renewalDate || "9999-99-99").localeCompare(b.renewalDate || "9999-99-99");
          break;
      }
      return sortDir === "asc" ? comparison : -comparison;
    });
  }, [resources, search, categoryFilter, statusFilter, sortKey, sortDir, teamMembers]);

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "cost" ? "desc" : "asc");
    }
  }

  function handleExportCsv() {
    const headers = [
      "Name",
      "Category",
      "Cost",
      "Billing Cycle",
      "Monthly Equivalent",
      "Status",
      "Renewal Date",
      "Owner",
      "URL",
      "Notes",
    ];

    const rows = resources.map((resource) => [
      resource.name,
      resourceCategoryLabel(resource.category),
      resource.cost.toFixed(2),
      billingCycleLabel(resource.billingCycle),
      normalizedMonthlyCost(resource).toFixed(2),
      resourceStatusLabel(resource.status),
      resource.renewalDate,
      resource.ownerId ? getMemberName(teamMembers, resource.ownerId) : "",
      sanitizeExternalUrl(resource.url) || "",
      resource.notes,
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().split("T")[0];

    const link = document.createElement("a");
    link.href = url;
    link.download = `subscriptions-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <section className="projects-view" aria-label="Subscriptions">
      <div className="projects-view-header">
        <div>
          <h2 className="projects-view-title">Tool Subscriptions</h2>
          <p className="projects-view-subtitle">
            Track agency software, hosting, renewals, and normalized monthly burn in one ledger.
          </p>
        </div>
        <div className="projects-view-header-actions">
          {resources.length > 0 ? (
            <Tooltip label="Download formula-safe CSV ledger">
              <button className="btn-secondary" type="button" onClick={handleExportCsv}>
                <Download size={14} aria-hidden="true" />
                Export CSV
              </button>
            </Tooltip>
          ) : null}
          <button className="btn-primary projects-new-btn" type="button" onClick={onAddResource}>
            <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
            Add Subscription
          </button>
        </div>
      </div>

      <div className="resource-summary-row">
        <div className="resource-summary-stat">
          <span className="resource-summary-value">
            ${monthlySpend.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
          <span className="resource-summary-label">Est. Monthly Burn</span>
        </div>
        <div className="resource-summary-stat">
          <span className="resource-summary-value">
            ${(monthlySpend * 12).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </span>
          <span className="resource-summary-label">Est. Annual Run Rate</span>
        </div>
        <div className="resource-summary-stat">
          <span className="resource-summary-value accent">{activeCount}</span>
          <span className="resource-summary-label">Active Subscriptions</span>
        </div>
        <div className="resource-summary-stat">
          <span className={`resource-summary-value${dueSoonCount > 0 ? " warning" : ""}`}>
            {dueSoonCount}
          </span>
          <span className="resource-summary-label">Renewing Within 14d</span>
        </div>
      </div>

      {resources.length > 0 ? (
        <div className="subview-toolbar">
          <div className="filter-search">
            <Search size={13.5} className="filter-search-icon" aria-hidden="true" />
            <input
              className="filter-input"
              type="search"
              placeholder="Search tools, owners, notes..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search subscriptions"
            />
          </div>

          <select
            className={`filter-select${categoryFilter ? " active-filter" : ""}`}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value as "" | ResourceCategory)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {RESOURCE_CATEGORIES.map((cat) => (
              <option value={cat} key={cat}>
                {resourceCategoryLabel(cat)}
              </option>
            ))}
          </select>

          <div className="pill-filter-group" role="group" aria-label="Filter subscriptions by status">
            {(
              [
                ["all", "All"],
                ["active", "Active"],
                ["trial", "Trial"],
                ["due_soon", "Due Soon"],
                ["cancelled", "Cancelled"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`pill-filter-btn${statusFilter === key ? " active" : ""}`}
                aria-pressed={statusFilter === key}
                onClick={() => setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {resources.length === 0 ? (
        <div className="projects-empty">
          <div className="empty-board-icon" aria-hidden="true">
            <CreditCard size={22} />
          </div>
          <h3>No tool subscriptions tracked yet</h3>
          <p>
            Log Figma, Vercel, Slack, domains, and SaaS seats so renewals and monthly run-rate stay
            visible.
          </p>
          <button className="btn-primary projects-new-btn" type="button" onClick={onAddResource}>
            <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
            Add First Subscription
          </button>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="projects-empty">
          <p>No subscriptions match your current filters.</p>
          <button
            className="btn-secondary"
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("");
              setStatusFilter("all");
            }}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="resource-table-wrap">
          <table className="resource-table">
            <thead>
              <tr>
                <SortHeader
                  sortKeyValue="name"
                  label="Tool"
                  activeKey={sortKey}
                  activeDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  sortKeyValue="category"
                  label="Category"
                  activeKey={sortKey}
                  activeDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  sortKeyValue="cost"
                  label="Billing"
                  activeKey={sortKey}
                  activeDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  sortKeyValue="status"
                  label="Status"
                  activeKey={sortKey}
                  activeDir={sortDir}
                  onSort={handleSort}
                />
                <SortHeader
                  sortKeyValue="renewalDate"
                  label="Next Renewal"
                  activeKey={sortKey}
                  activeDir={sortDir}
                  onSort={handleSort}
                />
                <th>Owner</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((resource) => {
                const dueSoon = isRenewalDueSoon(resource);
                const safeHref = sanitizeExternalUrl(resource.url);
                const ownerName = resource.ownerId
                  ? getMemberName(teamMembers, resource.ownerId)
                  : "";
                const monthlyEq = normalizedMonthlyCost(resource);

                return (
                  <tr key={resource.id}>
                    <td>
                      <div className="resource-table-name-cell">
                        <div className="resource-table-name">
                          <span>{resource.name}</span>
                          {safeHref ? (
                            <a
                              href={safeHref}
                              target="_blank"
                              rel="noreferrer noopener"
                              aria-label={`Open ${resource.name} in new tab`}
                            >
                              <ExternalLink size={12} />
                            </a>
                          ) : null}
                        </div>
                        {resource.notes ? (
                          <span className="resource-table-notes">{resource.notes}</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <span className="detail-pill">{resourceCategoryLabel(resource.category)}</span>
                    </td>
                    <td className="tabular-cell">
                      <div>
                        <strong>${resource.cost.toLocaleString()}</strong>
                        <span className="resource-table-cycle">
                          {" "}
                          / {billingCycleLabel(resource.billingCycle).toLowerCase()}
                        </span>
                      </div>
                      {resource.billingCycle !== "monthly" &&
                      resource.billingCycle !== "one_time" &&
                      resource.status !== "cancelled" ? (
                        <div className="resource-table-subcost">
                          ~${monthlyEq.toFixed(0)}/mo eq.
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <span className={`project-status-badge resource-status-${resource.status}`}>
                        {resourceStatusLabel(resource.status)}
                      </span>
                    </td>
                    <td className={`tabular-cell${dueSoon ? " resource-table-due-soon" : ""}`}>
                      {formatDate(resource.renewalDate)}
                      {dueSoon ? <span className="renewal-soon-tag">Soon</span> : null}
                    </td>
                    <td>
                      {ownerName ? (
                        <span className="table-owner-chip">
                          <span
                            className="assignee-avatar"
                            style={{ background: getAvatarColor(teamMembers, resource.ownerId) }}
                            aria-hidden="true"
                          >
                            {getInitials(ownerName)}
                          </span>
                          <span>{ownerName}</span>
                        </span>
                      ) : (
                        <span className="text-muted-dash">—</span>
                      )}
                    </td>
                    <td>
                      <div className="resource-table-actions">
                        <Tooltip label="Edit">
                          <button
                            className="icon-btn"
                            type="button"
                            onClick={() => onEditResource(resource)}
                            aria-label={`Edit ${resource.name}`}
                          >
                            <Pencil size={13} />
                          </button>
                        </Tooltip>
                        <Tooltip label="Delete">
                          <button
                            className="icon-btn icon-btn-danger"
                            type="button"
                            onClick={() => onDeleteResource(resource.id)}
                            aria-label={`Delete ${resource.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
