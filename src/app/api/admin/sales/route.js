import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import mongoose from "mongoose";
import connectMongo from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";

export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const range = searchParams.get('range') || '7days'; // '7days' or '30days'
    
    await connectMongo();

    const days = range === '30days' ? 30 : 7;
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - days);

    const [orders, products] = await Promise.all([
      Order.find({ createdAt: { $gte: pastDate } }).lean(),
      Product.find().lean()
    ]);

    // 1. Total Sales
    const totalSales = orders.reduce((sum, order) => sum + order.amount, 0);

    // 2. Total Sales per product & Top/Low selling
    const productSalesMap = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        if (!productSalesMap[item.id]) {
          productSalesMap[item.id] = { name: item.name, quantity: 0, category: item.category || "Unknown" };
        }
        productSalesMap[item.id].quantity += item.quantity;
      });
    });

    const productSalesArray = Object.values(productSalesMap);
    let highestSelling = null;
    let lowestSelling = null;

    if (productSalesArray.length > 0) {
      const sorted = [...productSalesArray].sort((a, b) => b.quantity - a.quantity);
      highestSelling = sorted[0];
      lowestSelling = sorted[sorted.length - 1];
    }

    // 3. Bar Chart Data (X: Product name, Y: Quantity sold)
    const barChartData = productSalesArray.map(p => ({
      name: p.name,
      quantity: p.quantity
    }));

    // 4. Pie Chart Data (Product-wise sales distribution)
    const pieChartData = productSalesArray.map(p => ({
      name: p.name,
      value: p.quantity
    }));

    return NextResponse.json({
      success: true,
      data: {
        totalSales,
        highestSelling,
        lowestSelling,
        barChartData,
        pieChartData
      }
    });
  } catch (error) {
    console.error("Admin Sales API Error:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
