"use client";

import { useState, useEffect } from "react";
import { Loader2, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("7days");
  const [data, setData] = useState({
    totalSales: 0,
    highestSelling: null,
    lowestSelling: null,
    barChartData: [],
    pieChartData: []
  });

  const COLORS = ['#1a6b3c', '#f97316', '#3b82f6', '#eab308', '#8b5cf6', '#ef4444', '#14b8a6'];

  useEffect(() => {
    fetchSalesData(range);
  }, [range]);

  async function fetchSalesData(selectedRange) {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/sales?range=${selectedRange}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch analytics data", err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales Analytics</h1>
          <p className="text-sm text-gray-500">Monitor your store's real-time sales performance.</p>
        </div>
        <div className="mt-4 md:mt-0 flex bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
          <button 
            onClick={() => setRange("7days")} 
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${range === "7days" ? "bg-[#1a6b3c] text-white" : "text-gray-600 hover:bg-gray-50"}`}
          >
            Last 7 Days
          </button>
          <button 
            onClick={() => setRange("30days")} 
            className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${range === "30days" ? "bg-[#1a6b3c] text-white" : "text-gray-600 hover:bg-gray-50"}`}
          >
            Last 30 Days
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="animate-spin text-[#1a6b3c]" size={40} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Total Sales */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">Total Sales ({range === '7days' ? '7 Days' : '30 Days'})</p>
                <h3 className="text-3xl font-bold text-gray-900">₹{data.totalSales.toLocaleString()}</h3>
              </div>
              <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-[#1a6b3c]">
                <DollarSign size={24} />
              </div>
            </div>

            {/* Highest Selling */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center justify-between">
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-gray-500 mb-1">Highest Selling Product</p>
                {data.highestSelling ? (
                  <>
                    <h3 className="text-xl font-bold text-gray-900 truncate" title={data.highestSelling.name}>{data.highestSelling.name}</h3>
                    <p className="text-sm font-bold text-green-600 mt-1">{data.highestSelling.quantity} units sold</p>
                  </>
                ) : (
                  <p className="text-sm font-semibold text-gray-400">No data</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600 shrink-0 ml-4">
                <TrendingUp size={24} />
              </div>
            </div>

            {/* Lowest Selling */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 flex items-center justify-between">
              <div className="overflow-hidden">
                <p className="text-sm font-medium text-gray-500 mb-1">Lowest Selling Product</p>
                {data.lowestSelling ? (
                  <>
                    <h3 className="text-xl font-bold text-gray-900 truncate" title={data.lowestSelling.name}>{data.lowestSelling.name}</h3>
                    <p className="text-sm font-bold text-red-500 mt-1">{data.lowestSelling.quantity} units sold</p>
                  </>
                ) : (
                  <p className="text-sm font-semibold text-gray-400">No data</p>
                )}
              </div>
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-500 shrink-0 ml-4">
                <TrendingDown size={24} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* Bar Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Quantity Sold by Product</h2>
              {data.barChartData?.length > 0 ? (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.barChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={60} />
                      <YAxis axisLine={false} tickLine={false} />
                      <RechartsTooltip cursor={{fill: '#f3f4f6'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                      <Bar dataKey="quantity" fill="#1a6b3c" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-80 flex justify-center items-center text-gray-400">No sales data available.</div>
              )}
            </div>

            {/* Pie Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Sales Distribution</h2>
              {data.pieChartData?.length > 0 ? (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.pieChartData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={2} dataKey="value" nameKey="name">
                        {data.pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-80 flex justify-center items-center text-gray-400">No sales data available.</div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
