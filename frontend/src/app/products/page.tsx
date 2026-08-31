"use client";

import { useEffect, useState } from "react";

type Product = {
  id: number;
  name: string;
  price: number;
  stock: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
};

type Transaction = {
  id: number;
  product_id: number;
  type: "IN" | "OUT";
  quantity: number;
  reason: string;
  created_at: string;
};

type FormMode = "create" | "edit" | null;
type InventoryMode = "in" | "out" | null;

const API_URL = "http://localhost:8080/api";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [formMode, setFormMode] = useState<FormMode>(null);
  const [inventoryMode, setInventoryMode] =
    useState<InventoryMode>(null);

  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [transactions, setTransactions] = useState<Transaction[]>(
    [],
  );
  const [showTransactions, setShowTransactions] = useState(false);
  const [transactionsLoading, setTransactionsLoading] =
    useState(false);

  const [formName, setFormName] = useState("");
  const [formPrice, setFormPrice] = useState("");
  const [formStock, setFormStock] = useState("");
  const [formThreshold, setFormThreshold] = useState("");

  const [inventoryQuantity, setInventoryQuantity] = useState("");
  const [inventoryReason, setInventoryReason] = useState("");

  const [submitting, setSubmitting] = useState(false);

  function getToken() {
    return localStorage.getItem("access_token");
  }

  function handleUnauthorized() {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  }

  async function loadProducts() {
    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/products`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to load products",
        );
      }

      setProducts(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load products",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function handleLogout() {
    localStorage.removeItem("access_token");
    window.location.href = "/login";
  }

  function resetProductForm() {
    setFormName("");
    setFormPrice("");
    setFormStock("");
    setFormThreshold("");
    setSelectedProduct(null);
    setFormMode(null);
  }

  function openCreateForm() {
    setError("");
    resetProductForm();
    setFormMode("create");
  }

  function openEditForm(product: Product) {
    setError("");
    setSelectedProduct(product);

    setFormName(product.name);
    setFormPrice(String(product.price));
    setFormStock(String(product.stock));
    setFormThreshold(String(product.low_stock_threshold));

    setFormMode("edit");
  }

  async function handleProductSubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const body = {
        name: formName.trim(),
        price: Number(formPrice),
        stock: Number(formStock),
        low_stock_threshold: Number(formThreshold),
      };

      const isEdit = formMode === "edit";

      const url = isEdit
        ? `${API_URL}/products/${selectedProduct?.id}`
        : `${API_URL}/products`;

      const response = await fetch(url, {
        method: isEdit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
            `Failed to ${isEdit ? "update" : "create"} product`,
        );
      }

      if (isEdit) {
        setProducts((current) =>
          current.map((product) =>
            product.id === data.id ? data : product,
          ),
        );
      } else {
        setProducts((current) => [...current, data]);
      }

      resetProductForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to save product",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`,
    );

    if (!confirmed) {
      return;
    }

    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    setError("");

    try {
      const response = await fetch(
        `${API_URL}/products/${product.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data =
        response.status === 204
          ? null
          : await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data?.error || "Failed to delete product",
        );
      }

      setProducts((current) =>
        current.filter(
          (item) => item.id !== product.id,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete product",
      );
    }
  }

  function openInventoryForm(
    product: Product,
    mode: InventoryMode,
  ) {
    setSelectedProduct(product);
    setInventoryMode(mode);
    setInventoryQuantity("");
    setInventoryReason("");
    setError("");
  }

  function closeInventoryForm() {
    setSelectedProduct(null);
    setInventoryMode(null);
    setInventoryQuantity("");
    setInventoryReason("");
  }

  async function handleInventorySubmit(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    if (!selectedProduct || !inventoryMode) {
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const endpoint =
        inventoryMode === "in"
          ? "stock-in"
          : "stock-out";

      const response = await fetch(
        `${API_URL}/products/${selectedProduct.id}/${endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            quantity: Number(inventoryQuantity),
            reason: inventoryReason.trim(),
          }),
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error ||
            `Failed to perform stock ${inventoryMode}`,
        );
      }

      closeInventoryForm();

      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update inventory",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function openTransactionHistory(product: Product) {
    const token = getToken();

    if (!token) {
      handleUnauthorized();
      return;
    }

    setSelectedProduct(product);
    setShowTransactions(true);
    setTransactionsLoading(true);
    setTransactions([]);
    setError("");

    try {
      const response = await fetch(
        `${API_URL}/products/${product.id}/transactions`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to load transactions",
        );
      }

      setTransactions(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load transactions",
      );
    } finally {
      setTransactionsLoading(false);
    }
  }

  function closeTransactions() {
    setShowTransactions(false);
    setTransactions([]);
    setSelectedProduct(null);
  }

  function getStockStatus(product: Product) {
    if (product.stock === 0) {
      return {
        label: "Out of stock",
        className: "bg-red-50 text-red-700",
      };
    }

    if (product.stock <= product.low_stock_threshold) {
      return {
        label: "Low stock",
        className: "bg-amber-50 text-amber-700",
      };
    }

    return {
      label: "In stock",
      className: "bg-green-50 text-green-700",
    };
  }

  return (
    <main className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              StockPilot
            </h1>

            <p className="text-sm text-slate-500">
              Inventory management
            </p>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/dashboard"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Dashboard
            </a>

            <a
              href="/products"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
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

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              Products
            </h2>

            <p className="mt-2 text-slate-500">
              View and manage your inventory products.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Add Product
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Product Table */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <p className="text-slate-500">
              Loading products...
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-slate-900">
              No products
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              There are currently no products in your
              inventory.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px]">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Product
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Price
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Stock
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Threshold
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => {
                    const status =
                      getStockStatus(product);

                    return (
                      <tr
                        key={product.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-6 py-5">
                          <div className="font-medium text-slate-900">
                            {product.name}
                          </div>

                          <div className="mt-1 text-xs text-slate-400">
                            ID #{product.id}
                          </div>
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-700">
                          ${product.price.toFixed(2)}
                        </td>

                        <td className="px-6 py-5 text-sm font-medium text-slate-900">
                          {product.stock}
                        </td>

                        <td className="px-6 py-5 text-sm text-slate-700">
                          {product.low_stock_threshold}
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() =>
                                openInventoryForm(
                                  product,
                                  "in",
                                )
                              }
                              className="rounded-md bg-green-50 px-3 py-2 text-xs font-medium text-green-700 hover:bg-green-100"
                            >
                              Stock In
                            </button>

                            <button
                              onClick={() =>
                                openInventoryForm(
                                  product,
                                  "out",
                                )
                              }
                              className="rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-100"
                            >
                              Stock Out
                            </button>

                            <button
                              onClick={() =>
                                openTransactionHistory(
                                  product,
                                )
                              }
                              className="rounded-md bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100"
                            >
                              History
                            </button>

                            <button
                              onClick={() =>
                                openEditForm(product)
                              }
                              className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() =>
                                handleDelete(product)
                              }
                              className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">
                  {formMode === "create"
                    ? "Add Product"
                    : "Edit Product"}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {formMode === "create"
                    ? "Create a new inventory product."
                    : "Update product information."}
                </p>
              </div>

              <button
                onClick={resetProductForm}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <form
              onSubmit={handleProductSubmit}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Product Name
                </label>

                <input
                  value={formName}
                  onChange={(event) =>
                    setFormName(event.target.value)
                  }
                  required
                  placeholder="Gaming Laptop"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Price
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formPrice}
                  onChange={(event) =>
                    setFormPrice(event.target.value)
                  }
                  required
                  placeholder="1299.99"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Stock
                </label>

                <input
                  type="number"
                  min="0"
                  value={formStock}
                  onChange={(event) =>
                    setFormStock(event.target.value)
                  }
                  required
                  placeholder="10"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Low Stock Threshold
                </label>

                <input
                  type="number"
                  min="0"
                  value={formThreshold}
                  onChange={(event) =>
                    setFormThreshold(event.target.value)
                  }
                  required
                  placeholder="5"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : formMode === "create"
                      ? "Create Product"
                      : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In / Stock Out Modal */}
      {inventoryMode && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-slate-900">
                {inventoryMode === "in"
                  ? "Stock In"
                  : "Stock Out"}
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {selectedProduct.name} · Current stock:{" "}
                {selectedProduct.stock}
              </p>
            </div>

            <form
              onSubmit={handleInventorySubmit}
              className="space-y-4"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Quantity
                </label>

                <input
                  type="number"
                  min="1"
                  value={inventoryQuantity}
                  onChange={(event) =>
                    setInventoryQuantity(
                      event.target.value,
                    )
                  }
                  required
                  placeholder="10"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Reason
                </label>

                <input
                  value={inventoryReason}
                  onChange={(event) =>
                    setInventoryReason(
                      event.target.value,
                    )
                  }
                  placeholder={
                    inventoryMode === "in"
                      ? "New shipment"
                      : "Customer order"
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-slate-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeInventoryForm}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`rounded-lg px-5 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50 ${
                    inventoryMode === "in"
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  }`}
                >
                  {submitting
                    ? "Processing..."
                    : inventoryMode === "in"
                      ? "Add Stock"
                      : "Remove Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction History Modal */}
      {showTransactions && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">
                  Transaction History
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {selectedProduct.name}
                </p>
              </div>

              <button
                onClick={closeTransactions}
                className="text-sm text-slate-500 hover:text-slate-900"
              >
                Close
              </button>
            </div>

            <div className="max-h-[500px] overflow-y-auto p-6">
              {transactionsLoading ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  Loading transactions...
                </div>
              ) : transactions.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500">
                  No transactions found.
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full">
                    <thead className="border-b border-slate-200 bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Type
                        </th>

                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Quantity
                        </th>

                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Reason
                        </th>

                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Date
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {transactions.map(
                        (transaction) => (
                          <tr key={transaction.id}>
                            <td className="px-4 py-4">
                              <span
                                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                  transaction.type ===
                                  "IN"
                                    ? "bg-green-50 text-green-700"
                                    : "bg-red-50 text-red-700"
                                }`}
                              >
                                {transaction.type}
                              </span>
                            </td>

                            <td className="px-4 py-4 text-sm font-medium text-slate-900">
                              {transaction.quantity}
                            </td>

                            <td className="px-4 py-4 text-sm text-slate-700">
                              {transaction.reason ||
                                "—"}
                            </td>

                            <td className="px-4 py-4 text-sm text-slate-500">
                              {new Date(
                                transaction.created_at,
                              ).toLocaleString()}
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}