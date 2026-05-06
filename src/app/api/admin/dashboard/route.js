import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import mongoose from "mongoose";
import connectMongo from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized access" }, { status: 401 });
    }

    await connectMongo();

    const [totalProducts, totalOrders, totalUsers, orders, products] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments(),
      Order.find().sort({ createdAt: -1 }).lean(),
      Product.find().lean()
    ]);

    // Aggregate Sales Analytics
    const totalSales = orders.reduce((sum, order) => sum + order.amount, 0);

    // Get daily sales for the last 7 days
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (6 - i));
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    });

    const dailySales = last7Days.reduce((acc, date) => ({ ...acc, [date]: 0 }), {});
    
    orders.forEach(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (dailySales[dateStr] !== undefined) {
        dailySales[dateStr] += order.amount;
      }
    });

    const salesTrends = Object.entries(dailySales).map(([date, sales]) => ({ date, sales }));

    // Product Insights (Most / Least sold)
    const productSales = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        if (!productSales[item.id]) {
          productSales[item.id] = { name: item.name, quantity: 0, category: item.category || "Unknown" };
        }
        productSales[item.id].quantity += item.quantity;
      });
    });

    const sortedProducts = Object.values(productSales).sort((a, b) => b.quantity - a.quantity);
    const mostSold = sortedProducts.slice(0, 5);
    const leastSold = sortedProducts.slice(-5).reverse(); // those with at least 1 sale
    
    // Low stock
    const lowStock = products.filter(p => (p.stock || 0) < 10).map(p => ({
      name: p.name,
      stock: p.stock,
      category: p.category
    }));

    // Category Distribution
    const categoryDist = products.reduce((acc, p) => {
      const cat = p.category || "Other";
      acc[cat] = (acc[cat] || 0) + 1;
      return acc;
    }, {});
    const categoryData = Object.entries(categoryDist).map(([name, value]) => ({ name, value }));

    return NextResponse.json({
      success: true,
      data: {
        totalSales,
        totalOrders,
        totalProducts,
        totalUsers,
        lowStock,
        salesTrends,
        mostSold,
        leastSold,
        categoryData
      }
    });
  } catch (error) {
    console.error("Admin Dashboard API Error:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
