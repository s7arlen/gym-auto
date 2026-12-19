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
  placeholder = "Search members, phone, ID...",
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
    <section className="relative overflow-hidden bg-gradient-to-r from-[#172554] via-[#1E3A8A] to-[#1D4ED8] px-4 pb-4 pt-1 text-white shadow-sm lg:rounded-b-3xl lg:px-6 lg:pb-6 lg:pt-6">
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden h-full w-full opacity-25 lg:block"
        preserveAspectRatio="none"
        viewBox="0 0 800 180"
      >
        <defs>
          <radialGradient id="bannerBlueGlow" cx="88%" cy="18%" r="55%">
            <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="800" height="180" fill="url(#bannerBlueGlow)" />
        <path
          d="M-30 140 Q 200 75 420 125 T 830 85"
          fill="none"
          stroke="#93C5FD"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M-20 165 Q 250 110 490 150 T 830 115"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="1"
        />
      </svg>

      <div className="relative">
        <div className="mb-4 hidden items-center justify-between lg:flex">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {title}
            </h1>
            <p className="mt-0.5 flex items-center gap-2 text-xs font-medium text-blue-100">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={placeholder}
              aria-label="Search members"
              className="h-11 w-full rounded-xl bg-white pr-9 pl-10 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-300 dark:bg-slate-900 dark:text-white dark:ring-1 dark:ring-slate-700 lg:rounded-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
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
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition active:scale-95 lg:w-auto lg:gap-2 lg:rounded-full lg:px-4 ${
              filtersOpen || hasActiveFilters
                ? "bg-sky-400 font-bold text-slate-950"
                : "bg-white text-[#1E3A8A] hover:bg-blue-50 dark:bg-slate-900 dark:text-sky-300 dark:ring-1 dark:ring-slate-700"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden text-xs font-bold lg:inline">Filters</span>
            {hasActiveFilters && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[#1E3A8A] lg:static lg:ring-0" />
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="mt-3 rounded-2xl border border-slate-200/80 bg-white p-4 text-slate-900 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Filter Members
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onPlanFilterChange("All");
                    onPaymentFilterChange("All");
                  }}
                  className="text-xs font-bold text-[#2563EB] hover:underline dark:text-sky-400"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Plan
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PLAN_OPTIONS.map((plan) => (
                  <button
                    key={plan}
                    type="button"
                    onClick={() => onPlanFilterChange(plan)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      planFilter === plan
                        ? "bg-[#1E3A8A] text-white dark:bg-blue-500 dark:text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {plan}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3">
              <div className="mb-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                Payment Status
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PAYMENT_OPTIONS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onPaymentFilterChange(status)}
                    className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                      paymentFilter === status
                        ? "bg-[#1E3A8A] text-white dark:bg-blue-500 dark:text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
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
    </section>
  );
}
