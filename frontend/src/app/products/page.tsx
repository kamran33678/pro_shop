'use client';

import React, { useState, useEffect } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import {
  Package,
  Plus,
  Search,
  ScanBarcode,
  Smartphone,
  Layers,
  AlertCircle,
  CheckCircle,
  Tag,
  Boxes,
  X,
  Filter
} from 'lucide-react';
import { api, formatPKR } from '@/lib/api';
import Link from 'next/link';

interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string | null;
  brand: string | null;
  model: string | null;
  purchaseCost: number;
  sellingPrice: number;
  currentStock: number;
  minStockLevel: number;
  isTrackedByImei: boolean;
  category: { id: string; name: string };
  imeiRecords?: { id: string; imei: string; status: string }[];
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    brand: '',
    model: '',
    barcode: '',
    sku: '',
    purchaseCost: '',
    sellingPrice: '',
    currentStock: '1',
    minStockLevel: '2',
    isTrackedByImei: false,
    imeisText: '',
    warrantyDetails: '',
    description: '',
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Debounce search query to prevent excessive network calls while maintaining instant UI filtering
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (selectedCategory) params.categoryId = selectedCategory;

      const [prodRes, catRes] = await Promise.all([
        api.get('/products', { params }),
        api.get('/products/categories'),
      ]);

      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
      if (!formData.categoryId && catRes.data && catRes.data.length > 0) {
        setFormData((prev) => ({ ...prev, categoryId: catRes.data[0].id }));
      }
    } catch (err: any) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [debouncedSearch, selectedCategory]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('add') === '1' || params.get('add') === 'true') {
        setShowAddModal(true);
      }
    }
  }, []);

  // Multi-word intelligent client-side filter across all fields (Instant 0ms latency)
  const filteredProducts = products.filter((prod) => {
    if (selectedCategory && prod.category?.id !== selectedCategory) {
      return false;
    }

    if (selectedBrand && (prod.brand || '').toLowerCase() !== selectedBrand.toLowerCase()) {
      return false;
    }

    if (!search.trim()) return true;

    const queryWords = search.toLowerCase().trim().split(/\s+/).filter(Boolean);

    return queryWords.every((word) => {
      const nameMatch = (prod.name || '').toLowerCase().includes(word);
      const brandMatch = (prod.brand || '').toLowerCase().includes(word);
      const modelMatch = (prod.model || '').toLowerCase().includes(word);
      const categoryMatch = (prod.category?.name || '').toLowerCase().includes(word);
      const skuMatch = (prod.sku || '').toLowerCase().includes(word);
      const barcodeMatch = (prod.barcode || '').toLowerCase().includes(word);
      const imeiMatch = (prod.imeiRecords || []).some((r) =>
        (r.imei || '').toLowerCase().includes(word),
      );

      return (
        nameMatch ||
        brandMatch ||
        modelMatch ||
        categoryMatch ||
        skuMatch ||
        barcodeMatch ||
        imeiMatch
      );
    });
  });

  // Extract all distinct brand names from registered products for fast 1-click filter
  const availableBrands = Array.from(
    new Set(
      products
        .map((p) => p.brand?.trim())
        .filter((b): b is string => Boolean(b && b.length > 0)),
    ),
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!formData.categoryId) {
      setFormError('Please select a category.');
      return;
    }

    const imeisArray = formData.isTrackedByImei
      ? formData.imeisText
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (formData.isTrackedByImei && imeisArray.length === 0) {
      setFormError('Please enter at least one IMEI number for this tracked device.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/products', {
        name: formData.name,
        categoryId: formData.categoryId,
        brand: formData.brand || undefined,
        model: formData.model || undefined,
        barcode: formData.barcode || undefined,
        sku: formData.sku || undefined,
        purchaseCost: parseFloat(formData.purchaseCost) || 0,
        sellingPrice: parseFloat(formData.sellingPrice) || 0,
        currentStock: formData.isTrackedByImei ? imeisArray.length : parseInt(formData.currentStock) || 0,
        minStockLevel: parseInt(formData.minStockLevel) || 2,
        isTrackedByImei: formData.isTrackedByImei,
        imeis: imeisArray,
        warrantyDetails: formData.warrantyDetails || undefined,
        description: formData.description || undefined,
      });

      setFormSuccess('Product saved successfully!');
      setTimeout(() => {
        setShowAddModal(false);
        setFormSuccess('');
        setFormData({
          name: '',
          categoryId: categories[0]?.id || '',
          brand: '',
          model: '',
          barcode: '',
          sku: '',
          purchaseCost: '',
          sellingPrice: '',
          currentStock: '1',
          minStockLevel: '2',
          isTrackedByImei: false,
          imeisText: '',
          warrantyDetails: '',
          description: '',
        });
        fetchProducts();
      }, 1000);
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to save product. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Products & Inventory</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage stock, IMEIs, accessories, barcodes, and pricing in PKR
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/scanner"
              className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition"
            >
              <ScanBarcode className="w-4 h-4 text-blue-600" />
              <span>Barcode / IMEI Scanner</span>
            </Link>

            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-sm rounded-xl shadow-sm shadow-blue-500/25 transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Search brand (Samsung, Tecno, itel...), model, name, barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200"
                  title="Clear Search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 font-medium w-full sm:w-auto"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Brand Filter Pills */}
          {availableBrands.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-400 font-semibold mr-1">Brands:</span>
              <button
                type="button"
                onClick={() => setSelectedBrand('')}
                className={`px-2.5 py-1 rounded-lg font-bold transition ${
                  selectedBrand === ''
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                All
              </button>
              {availableBrands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(selectedBrand === b ? '' : b)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    selectedBrand.toLowerCase() === b.toLowerCase()
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          )}

          {/* Results Summary Bar */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <span>
              Showing <strong className="text-slate-800">{filteredProducts.length}</strong> items
              {search && <span> for &ldquo;{search}&rdquo;</span>}
              {selectedBrand && <span> in brand &ldquo;{selectedBrand}&rdquo;</span>}
            </span>
            {filteredProducts.some((p) => p.currentStock <= 0) && (
              <span className="text-rose-600 font-semibold">
                ⚠️ {filteredProducts.filter((p) => p.currentStock <= 0).length} Out of stock (خریداری درکار)
              </span>
            )}
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5">Product &amp; Model</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Barcode / SKU</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5 text-right">Cost Price</th>
                  <th className="px-5 py-3.5 text-right">Selling Price</th>
                  <th className="px-5 py-3.5 text-center">Stock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                      Loading products from database...
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      <Boxes className="w-12 h-12 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold text-slate-700">No matching products found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        {search || selectedBrand
                          ? 'Try clearing your search query or check spelling.'
                          : 'Click "Add New Product" to register mobile phones with IMEI or accessories with barcode.'}
                      </p>
                      {(search || selectedBrand) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearch('');
                            setSelectedBrand('');
                          }}
                          className="mt-3 px-3 py-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg text-xs font-bold transition"
                        >
                          Reset Filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/80 transition">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {prod.brand && (
                            <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                              {prod.brand}
                            </span>
                          )}
                          {prod.model && (
                            <span className="text-xs font-bold text-slate-700">
                              {prod.model}
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-slate-900 mt-1">
                          {prod.name}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-slate-100 text-slate-700">
                          {prod.category?.name}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-500">
                        {prod.barcode || prod.sku}
                      </td>
                      <td className="px-5 py-4">
                        {prod.isTrackedByImei ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                            <Smartphone className="w-3 h-3" /> IMEI Tracked ({prod.imeiRecords?.length || 0})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <Layers className="w-3 h-3" /> Qty Based
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right text-slate-500">{formatPKR(prod.purchaseCost)}</td>
                      <td className="px-5 py-4 text-right font-bold text-slate-900">{formatPKR(prod.sellingPrice)}</td>
                      <td className="px-5 py-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                            prod.currentStock <= 0
                              ? 'bg-rose-100 text-rose-700 border border-rose-300'
                              : prod.currentStock <= prod.minStockLevel
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {prod.currentStock <= 0 ? 'Out of Stock (ختم شدہ)' : `${prod.currentStock} in stock`}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="relative bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] sm:max-h-[90vh] my-auto shadow-2xl border border-slate-100 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              {/* Sticky Modal Header */}
              <div className="flex items-center justify-between px-5 sm:px-7 py-4 border-b border-slate-100 bg-white flex-shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                    <Package className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">Add New Product</h3>
                    <p className="text-xs text-slate-500">Register mobile phone, smartwatch, accessory, or part</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form with Scrollable Body and Sticky Footer */}
              <form onSubmit={handleCreateProduct} className="flex flex-col flex-1 overflow-hidden min-h-0">
                <div className="overflow-y-auto px-5 sm:px-7 py-5 space-y-4 flex-1">
                  {formError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-xs flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSuccess && (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-700 text-xs flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 flex-shrink-0" />
                      <span>{formSuccess}</span>
                    </div>
                  )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder="e.g. iPhone 15 Pro Max / Fast Charger 25W"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Category *
                    </label>
                    <select
                      name="categoryId"
                      required
                      value={formData.categoryId}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Barcode / UPC
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        name="barcode"
                        placeholder="Scan or type barcode"
                        value={formData.barcode}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <ScanBarcode className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Brand
                    </label>
                    <input
                      type="text"
                      name="brand"
                      placeholder="e.g. Apple, Samsung, Xiaomi"
                      value={formData.brand}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Model / Variant
                    </label>
                    <input
                      type="text"
                      name="model"
                      placeholder="e.g. 256GB Natural Titanium"
                      value={formData.model}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Purchase Cost (PKR) *
                    </label>
                    <input
                      type="number"
                      name="purchaseCost"
                      required
                      min="0"
                      placeholder="e.g. 280000"
                      value={formData.purchaseCost}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
                      Selling Price (PKR) *
                    </label>
                    <input
                      type="number"
                      name="sellingPrice"
                      required
                      min="0"
                      placeholder="e.g. 310000"
                      value={formData.sellingPrice}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {/* Track by IMEI Toggle */}
                <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      name="isTrackedByImei"
                      checked={formData.isTrackedByImei}
                      onChange={handleInputChange}
                      className="w-4 h-4 mt-0.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                    />
                    <div>
                      <span className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4 text-blue-600" />
                        Track individually by IMEI / Serial (Mobile Phones & Watches)
                      </span>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Enable this for devices that have unique 15-digit IMEI numbers. Stock quantity will match registered IMEIs.
                      </p>
                    </div>
                  </label>

                  {formData.isTrackedByImei ? (
                    <div className="mt-3">
                      <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                        Enter Opening Stock IMEIs (One per line or comma-separated)
                      </label>
                      <textarea
                        rows={3}
                        name="imeisText"
                        placeholder="356987123456781&#10;356987123456782"
                        value={formData.imeisText}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 bg-white border border-blue-200 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4 mt-3">
                      <div>
                        <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                          Opening Stock Quantity
                        </label>
                        <input
                          type="number"
                          name="currentStock"
                          min="0"
                          value={formData.currentStock}
                          onChange={handleInputChange}
                          className="w-full px-3.5 py-2 bg-white border border-blue-200 rounded-xl text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase text-slate-700 mb-1">
                          Low Stock Alert Level
                        </label>
                        <input
                          type="number"
                          name="minStockLevel"
                          min="1"
                          value={formData.minStockLevel}
                          onChange={handleInputChange}
                          className="w-full px-3.5 py-2 bg-white border border-blue-200 rounded-xl text-sm"
                        />
                      </div>
                    </div>
                  )}
                </div>

                </div>

                {/* Sticky Modal Footer with Action Buttons */}
                <div className="flex items-center justify-end gap-3 px-5 sm:px-7 py-3.5 bg-slate-50 border-t border-slate-100 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 sm:px-5 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 sm:px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-md shadow-blue-500/20 disabled:opacity-50 transition-colors"
                  >
                    {saving ? 'Saving Product...' : 'Save Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

