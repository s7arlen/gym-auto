"use client";

import React, { useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { MembershipPlan, PaymentStatus } from "@/types/gym";

const PLAN_OPTIONS: ("All" | MembershipPlan)[] = [
  "All",
  "Monthly",
  "Quarterly",
  "Half-yearly",
  "Yearly",
];

const PAYMENT_OPTIONS: ("All" | PaymentStatus)[] = ["All", "Paid", "Pending"];

export function SearchFilterBar({
  title,
  subtitle,
  action,
  searchQuery,
  onSearchChange,
  planFilter,
  onPlanFilterChange,
  paymentFilter,
  onPaymentFilterChange,
  placeholder = "Search name or phone...",
}: {
  title: string;
  subtitle: string;
  action?: React.ReactNode;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  planFilter: "All" | MembershipPlan;
  onPlanFilterChange: (plan: "All" | MembershipPlan) => void;
  paymentFilter: "All" | PaymentStatus;
  onPaymentFilterChange: (status: "All" | PaymentStatus) => void;
  placeholder?: string;
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const hasActiveFilters = planFilter !== "All" || paymentFilter !== "All";

  return (
    <div className="space-y-6">
      {/* Open MedSync Page Header */}
      <header className="ms-page-header">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-[clamp(2.2rem,5vw,3.5rem)] font-bold leading-[1.03] tracking-[-0.04em] text-[var(--color-text-primary)]">
            {title}
          </h1>
          <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.55] text-[var(--color-text-secondary)]">
            {subtitle}
          </p>
        </div>

        {action && <div className="w-full sm:w-auto">{action}</div>}
      </header>

      {/* Sleek Pill Search & Filter Toolbar */}
      <div className="space-y-3">
        <div className="ms-filter-bar max-w-[580px]">
          <Search className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            aria-label="Search members"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] placeholder:opacity-75 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="rounded-full p-1.5 text-[var(--color-text-secondary)] transition hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-label="Toggle filters"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`relative inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-semibold transition active:scale-95 ${
              filtersOpen || hasActiveFilters
                ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                : "text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="h-2 w-2 rounded-full bg-[var(--color-success)]" />
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="ms-card max-w-[580px] p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
                Filter Members
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onPlanFilterChange("All");
                    onPaymentFilterChange("All");
                  }}
                  className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="mt-3.5">
              <div className="mb-2 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                Plan
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PLAN_OPTIONS.map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => onPlanFilterChange(plan)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      planFilter === plan
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                        : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3.5">
              <div className="mb-2 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                Payment Status
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onPaymentFilterChange(status)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      paymentFilter === status
                        ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)]"
                        : "bg-[var(--color-elevated)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
