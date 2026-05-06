"use client";

import { Box, Loader2, Plus, Edit, Trash2, X, Upload, Link as LinkIcon } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { validateUrl } from "@/lib/appUtils";

const EMPTY_FORM = {
  name: "",
  price: "",
  originalPrice: "",
  stock: "",
  category: "",
  image: "",
  description: "",
  unit: "1 unit",
  unitOptions: "",
  offerPercentage: 0,
};

export default function AdminProducts() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  // Image mode: "url" or "file"
  const [imageMode, setImageMode] = useState("url");
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    try {
      setLoading(true);
      setFormError("");
      
      const res = await fetch("/api/products", { cache: "no-store" });
      const json = await res.json();
      
      if (json.success) {
        setProducts(json.data || []);
      } else {
        throw new Error(json.message || "Failed to fetch products");
      }
    } catch (err) {
      console.error("Admin Fetch Error:", err);
      setFormError("Could not load products. Please refresh or try again later.");
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setFormError("");
    setImageMode("url");
    setShowModal(true);
  }

  function openEditModal(product) {
    setEditingProduct(product);
    setFormData({
      name: product.name || "",
      price: product.price || "",
      // Support both oldPrice (DB schema) and originalPrice (normalized)
      originalPrice: product.oldPrice || product.originalPrice || "",
      stock: product.stock || "",
      category: product.category || "",
      image: product.image || "",
      description: product.description || "",
      unit: product.unit || "1 unit",
      unitOptions: Array.isArray(product.unitOptions) ? product.unitOptions.join(", ") : "",
      offerPercentage: product.offerPercentage || 0,
    });
    setFormError("");
    // If existing image is a URL, default to URL mode, else file mode
    setImageMode("url");
    setShowModal(true);
  }

  // Handle file selection → upload to /api/upload → store returned URL
  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setFormError("Please select a valid image file.");
      return;
    }

    try {
      setUploadingImage(true);
      setFormError("");

      const uploadData = new FormData();
      uploadData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: uploadData,
      });

      const data = await res.json();

      if (res.ok && data.success && data.url) {
        setFormData((prev) => ({ ...prev, image: data.url }));
      } else {
        setFormError(data.message || "Image upload failed. Please try again.");
      }
    } catch (err) {
      console.error("Upload error:", err);
      setFormError("Image upload failed. Check your connection and try again.");
    } finally {
      setUploadingImage(false);
      // Reset file input so same file can be re-selected
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function clearImage() {
    setFormData((prev) => ({ ...prev, image: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // Save product: always sends JSON with image URL
  async function handleSaveProduct(e) {
    e.preventDefault();
    setFormError("");

    if (!formData.name?.trim()) return setFormError("Product name is required.");
    if (!formData.price) return setFormError("Price is required.");
    if (!formData.category?.trim()) return setFormError("Category is required.");
    if (!formData.stock && formData.stock !== 0) return setFormError("Stock is required.");
    
    // Validate Image URL if provided as URL
    if (imageMode === "url" && formData.image?.trim()) {
      if (!validateUrl(formData.image.trim())) {
        return setFormError("Please enter a valid image URL or path.");
      }
    }

    const payload = {
      name: formData.name.trim(),
      price: Number(formData.price),
      originalPrice: Number(formData.originalPrice) || Number(formData.price),
      stock: Number(formData.stock),
      category: formData.category.trim().toLowerCase(),
      image: formData.image?.trim() || "",
      description: formData.description?.trim() || "",
      unit: formData.unit?.trim() || "1 unit",
      unitOptions: formData.unitOptions
        ? formData.unitOptions
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      offerPercentage: Number(formData.offerPercentage) || 0,
    };

    try {
      setFormLoading(true);
      const isEdit = !!editingProduct;
      const productId = editingProduct?.slug || editingProduct?._id || editingProduct?.id;
      const url = isEdit ? `/api/products/${productId}` : "/api/products";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success !== false) {
        setShowModal(false);
        fetchProducts();
      } else {
        setFormError(data.message || data.error || "Failed to save product. Please try again.");
      }
    } catch (err) {
      console.error("Save error:", err);
      setFormError("An unexpected error occurred. Please try again.");
    } finally {
      setFormLoading(false);
    }
  }

  async function handleDeleteProduct(product) {
    if (!confirm(`Are you sure you want to delete "${product.name}"?`)) return;

    const productId = product.slug || product._id || product.id;

    try {
      const res = await fetch(`/api/products/${productId}`, { method: "DELETE" });
      const data = await res.json();

      if (res.ok && data.success) {
        setProducts((prev) =>
          prev.filter(
            (p) => p.slug !== productId && p._id !== productId && p.id !== productId
          )
        );
      } else {
        alert(data.message || data.error || "Error deleting product.");
      }
    } catch (err) {
      console.error("Delete error:", err);
      alert("An error occurred while deleting the product.");
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Manage Products</h1>
          <p className="text-sm text-gray-500">Add, edit, or delete products in your catalog.</p>
        </div>
        <button
          onClick={openAddModal}
          className="mt-4 md:mt-0 bg-[#1a6b3c] text-white px-4 py-2 rounded-md font-semibold text-sm hover:bg-[#14532d] transition-colors flex items-center gap-2"
        >
          <Plus size={16} /> Add Product
        </button>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Stock</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-12">
                    <Loader2 className="animate-spin mx-auto text-[#1a6b3c]" size={28} />
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-12 text-gray-500">
                    No products found. Click "Add Product" to get started.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id || product._id} className="hover:bg-gray-50 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-10 h-10 rounded-lg object-cover border border-gray-100 bg-gray-50 flex-shrink-0"
                            onError={(e) => { e.target.style.display = "none"; }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 flex-shrink-0">
                            <Box size={16} />
                          </div>
                        )}
                        <span className="font-semibold text-sm text-gray-900 line-clamp-1">
                          {product.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-gray-500 capitalize">{product.category}</td>
                    <td className="p-4 text-sm font-medium text-gray-900">₹{product.price}</td>
                    <td className="p-4 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          product.stock > 10
                            ? "bg-green-100 text-green-700"
                            : product.stock > 0
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {product.stock || 0}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product)}
                          className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-start justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg my-8">
            {/* Modal Header */}
            <div className="flex justify-between items-center p-5 border-b border-gray-100">
              <h3 className="font-bold text-lg text-gray-900">
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              {/* Error Banner */}
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                  {formError}
                </div>
              )}

              {/* Product Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                  placeholder="e.g. Fresh Bananas"
                />
              </div>

              {/* Price and Original Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Price (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Original Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Category and Stock */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="e.g. fruits"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Stock <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              {/* Offer Percentage */}
              <div className="bg-green-50/50 p-4 rounded-xl border border-green-100">
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-bold text-gray-800">
                    Offer Percentage (%)
                  </label>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${formData.offerPercentage > 0 ? "bg-orange-500 text-white" : "bg-gray-200 text-gray-500"}`}>
                    {formData.offerPercentage}% OFF
                  </span>
                </div>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={formData.offerPercentage}
                  onChange={(e) => {
                    const val = Math.min(100, Math.max(0, Number(e.target.value)));
                    setFormData({ ...formData, offerPercentage: val });
                  }}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                  placeholder="e.g. 20"
                />
                <p className="text-[10px] text-gray-500 mt-2">
                  Setting this above 0 will show a "SALE" badge on the storefront.
                </p>
              </div>

              {/* Unit and Unit Options */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Base Unit <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="e.g. 1 kg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Unit Options (comma separated)
                  </label>
                  <input
                    type="text"
                    value={formData.unitOptions}
                    onChange={(e) => setFormData({ ...formData, unitOptions: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                    placeholder="e.g. 250g, 500g, 1kg"
                  />
                </div>
              </div>

              {/* Image Section */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Product Image
                </label>

                {/* Toggle */}
                <div className="flex bg-gray-100 rounded-lg p-1 mb-3 w-fit">
                  <button
                    type="button"
                    onClick={() => { setImageMode("url"); setFormError(""); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      imageMode === "url"
                        ? "bg-white text-[#1a6b3c] shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <LinkIcon size={13} /> Image URL
                  </button>
                  <button
                    type="button"
                    onClick={() => { setImageMode("file"); setFormError(""); }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                      imageMode === "file"
                        ? "bg-white text-[#1a6b3c] shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    <Upload size={13} /> Upload File
                  </button>
                </div>

                {/* URL Mode */}
                {imageMode === "url" && (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none"
                      placeholder="https://example.com/image.jpg"
                    />
                    <p className="text-xs text-gray-400">Paste any public image URL. Preview will appear below.</p>
                  </div>
                )}

                {/* File Upload Mode */}
                {imageMode === "file" && (
                  <div className="space-y-2">
                    <label className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                      uploadingImage ? "border-gray-200 bg-gray-50" : "border-gray-300 hover:border-[#1a6b3c] hover:bg-green-50"
                    }`}>
                      {uploadingImage ? (
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Loader2 size={16} className="animate-spin" />
                          Uploading...
                        </div>
                      ) : (
                        <>
                          <Upload size={20} className="text-gray-400 mb-1" />
                          <span className="text-sm font-medium text-gray-600">Click to select image</span>
                          <span className="text-xs text-gray-400">PNG, JPG, WEBP up to 10MB</span>
                        </>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                    {formData.image && (
                      <p className="text-xs text-green-600 font-medium">✓ Image uploaded successfully</p>
                    )}
                  </div>
                )}

                {/* Image Preview */}
                {formData.image && (
                  <div className="mt-3 flex items-center gap-3 bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="relative w-16 h-16 flex-shrink-0">
                      <img
                        src={formData.image}
                        alt="Preview"
                        className="w-full h-full object-cover rounded-lg border border-gray-200 bg-white"
                        onError={(e) => {
                          e.target.style.display = "none";
                          e.target.nextSibling.style.display = "flex";
                        }}
                      />
                      <div
                        className="w-full h-full rounded-lg border border-red-200 bg-red-50 flex items-center justify-center text-red-400 text-[10px] text-center hidden"
                        style={{ display: "none" }}
                      >
                        Image Error
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-700 mb-0.5">Image Preview</p>
                      <p className="text-[10px] text-gray-500 truncate mb-1">{formData.image}</p>
                      {!validateUrl(formData.image) && (
                        <p className="text-[10px] text-red-500 font-medium">⚠ Invalid format</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={clearImage}
                      className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0"
                      title="Remove image"
                    >
                      <X size={16} />
                    </button>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[#1a6b3c] focus:ring-1 focus:ring-[#1a6b3c] outline-none resize-none"
                  placeholder="Short product description..."
                />
              </div>

              {/* Submit */}
              <div className="pt-1">
                <button
                  disabled={formLoading || uploadingImage}
                  type="submit"
                  className="w-full bg-[#1a6b3c] text-white py-2.5 rounded-lg font-bold disabled:opacity-50 hover:bg-[#14532d] transition-colors flex items-center justify-center gap-2 text-sm"
                >
                  {formLoading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      {editingProduct ? "Updating..." : "Adding..."}
                    </>
                  ) : (
                    editingProduct ? "Update Product" : "Add Product"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
