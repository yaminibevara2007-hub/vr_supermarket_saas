"use client";

import { Megaphone, Loader2, Plus, Edit, Trash2, X } from "lucide-react";
import { useState, useEffect } from "react";

export default function AdminAnnouncements() {
  const [loading, setLoading] = useState(true);
  const [announcements, setAnnouncements] = useState([]);
  
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({ title: "", content: "", category: "Offer", isActive: true });
  const [formLoading, setFormLoading] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  async function fetchAnnouncements() {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/announcements');
      const json = await res.json();
      if (json.success) {
        setAnnouncements(json.data);
      }
    } catch (err) {
      console.error("Fetch announcements failed", err);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const isEdit = !!editingItem;
      const url = isEdit ? `/api/admin/announcements/${editingItem._id}` : '/api/admin/announcements';
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setShowModal(false);
        fetchAnnouncements();
      } else {
        alert(data.message || data.error || "Error saving announcement");
      }
    } catch (err) {
      alert("Error saving announcement");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure?")) return;
    try {
      const res = await fetch(`/api/admin/announcements/${id}`, { method: 'DELETE' });
      if (res.ok) fetchAnnouncements();
    } catch (err) {
      alert("Error deleting announcement");
    }
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Announcements / Posts</h1>
          <p className="text-sm text-gray-500">Manage promotional banners and important updates for users.</p>
        </div>
        <button 
          onClick={() => { setEditingItem(null); setFormData({ title: "", content: "", category: "Offer", isActive: true }); setShowModal(true); }} 
          className="mt-4 md:mt-0 bg-[#1a6b3c] text-white px-4 py-2 rounded-md font-semibold text-sm hover:bg-[#14532d] transition-colors flex items-center gap-2"
        >
          <Plus size={16} /> New Post
        </button>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <th className="p-4">Title</th>
                <th className="p-4">Category</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan="4" className="text-center py-12"><Loader2 className="animate-spin mx-auto text-[#1a6b3c]" /></td></tr>
              ) : announcements.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-12 text-gray-500">No announcements found.</td></tr>
              ) : announcements.map((item) => (
                <tr key={item._id} className="hover:bg-gray-50">
                  <td className="p-4 font-semibold text-sm text-gray-900 flex items-center gap-3">
                    <Megaphone size={18} className="text-[#1a6b3c]" />
                    <span className="line-clamp-1">{item.title}</span>
                  </td>
                  <td className="p-4 text-sm text-gray-500 capitalize">{item.category}</td>
                  <td className="p-4 text-sm">
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${item.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => { setEditingItem(item); setFormData(item); setShowModal(true); }} className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"><Edit size={16} /></button>
                      <button onClick={() => handleDelete(item._id)} className="p-1.5 bg-red-50 text-red-600 rounded hover:bg-red-100"><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-gray-100 bg-white z-10">
              <h3 className="font-bold text-lg">{editingItem ? 'Edit Post' : 'Add New Post'}</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleSave} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Post Title</label>
                <input required type="text" placeholder="e.g. IPL Mega Sale!" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:border-[#1a6b3c] outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                  <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:border-[#1a6b3c] outline-none">
                    <option value="Offer">Offer</option>
                    <option value="General">General</option>
                    <option value="Important">Important</option>
                    <option value="Event">Event</option>
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={formData.isActive} onChange={e => setFormData({...formData, isActive: e.target.checked})} className="w-4 h-4 accent-[#1a6b3c]" />
                    <span className="text-sm font-medium text-gray-700">Display this post</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description / Message</label>
                <textarea required rows="4" placeholder="Enter your announcement content here..." value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:border-[#1a6b3c] outline-none" />
              </div>
              <div className="pt-2">
                <button disabled={formLoading} type="submit" className="w-full bg-[#1a6b3c] text-white py-2.5 rounded-md font-bold disabled:opacity-50 hover:bg-[#14532d] transition-colors flex items-center justify-center gap-2">
                  {formLoading ? <><Loader2 className="animate-spin" size={18} /> Saving...</> : 'Publish Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
