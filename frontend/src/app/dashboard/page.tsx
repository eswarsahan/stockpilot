"use client";

import { useEffect, useState } from "react";

type DashboardStats = {
  total_products: number;
  total_stock: number;
  low_stock_products: number;
  out_of_stock_products: number;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const token = localStorage.getItem("access_token");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const response = await fetch(
          "http://localhost:8080/api/dashboard/stats",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await response.json();

        if (response.status === 401) {
          localStorage.removeItem("access_token");
          window.location.href = "/login";
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.error || "Failed to load dashboard",
          );
        }

        setStats(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load dashboard",
        );
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  function handleLogout() {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm text-slate-500">
          Loading dashboard...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Brand */}
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              StockPilot
            </h1>

            <p className="text-sm text-slate-500">
              Inventory management
            </p>
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-3">
            <a
              href="/"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Dashboard
            </a>

            <a
              href="/products"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Products
            </a>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Dashboard
          </h2>

          <p className="mt-2 text-slate-500">
            Overview of your inventory.
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Statistics */}
        {stats && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Total Products"
              value={stats.total_products}
              description="Products in inventory"
              color="blue"
            />

            <StatCard
              title="Total Stock"
              value={stats.total_stock}
              description="Units currently available"
              color="green"
            />

            <StatCard
              title="Low Stock"
              value={stats.low_stock_products}
              description="Products below threshold"
              color="amber"
            />

            <StatCard
              title="Out of Stock"
              value={stats.out_of_stock_products}
              description="Products with zero stock"
              color="red"
            />
          </div>
        )}

        {/* Quick actions */}
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Quick Actions
          </h3>

          <p className="mt-1 text-sm text-slate-500">
            Manage your inventory from the products page.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href="/products"
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Manage Products
            </a>

            <a
              href="/products"
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              View Inventory
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

type StatCardProps = {
  title: string;
  value: number;
  description: string;
  color: "blue" | "green" | "amber" | "red";
};

function StatCard({
  title,
  value,
  description,
  color,
}: StatCardProps) {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div
        className={`mb-5 inline-flex rounded-lg px-3 py-2 text-sm font-medium ${colors[color]}`}
      >
        {title}
      </div>

      <div className="text-4xl font-bold text-slate-900">
        {value}
      </div>

      <p className="mt-2 text-sm text-slate-500">
        {description}
      </p>
    </div>
  );
}