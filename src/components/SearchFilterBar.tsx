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
  searchQuery,
  onSearchChange,
  planFilter,
  onPlanFilterChange,
  paymentFilter,
  onPaymentFilterChange,
  placeholder = "Search members, phone...",
}: {
  title: string;
  subtitle: string;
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
    <div className="px-4 pt-3.5 lg:px-6 lg:pt-4">
      <section className="relative overflow-hidden rounded-[28px] ms-glass-strong p-4 lg:p-6">
        {/* Subtle MedSync-style slate-teal corner orb accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-[radial-gradient(circle_at_38%_34%,#8fa3b0,#57707a_46%,transparent_72%)] opacity-25 blur-xl dark:opacity-20"
        />

        <div className="relative mb-4 hidden items-center justify-between lg:flex">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.03em] text-[var(--color-text-primary)]">
              {title}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-[var(--color-text-secondary)]">
              {subtitle}
            </p>
          </div>
        </div>

        <div className="relative flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={placeholder}
              aria-label="Search members"
              className="ms-field h-[48px] w-full pr-10 pl-11 text-sm font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-[var(--color-text-secondary)] hover:bg-[var(--color-elevated)] hover:text-[var(--color-text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-label="Toggle filters"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`relative flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full text-xs font-semibold transition active:scale-95 lg:w-auto lg:gap-2 lg:px-5 ${
              filtersOpen || hasActiveFilters
                ? "bg-[var(--color-accent-strong)] text-[var(--on-strong)] shadow-[var(--shadow-sm)]"
                : "ms-btn-secondary"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden lg:inline">Filters</span>
            {hasActiveFilters && (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[var(--color-success)] lg:static" />
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="relative mt-3.5 rounded-[20px] border border-[var(--color-border)]/70 bg-[var(--field-bg)] p-4">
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

            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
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

            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-semibold text-[var(--color-text-secondary)]">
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
      </section>
    </div>
  );
}
