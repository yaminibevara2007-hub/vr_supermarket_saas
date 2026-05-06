import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";
import User from "@/models/User";
import bcrypt from "bcryptjs";
import { seedProducts } from "@/lib/seedData";
import { successResponse, errorResponse } from "@/lib/apiResponse";

/**
 * GET /api/seed
 * Populates the MongoDB collection with sample product data.
 * WARNING: This will clear the existing collection!
 */
export async function GET() {
  try {
    // 1. Check if we are in development mode (optional safety check)
    // if (process.env.NODE_ENV === 'production') {
    //   return errorResponse("Seeding is disabled in production", null, 403);
    // }

    await dbConnect();

    // 2. Clear existing products to prevent duplicates
    console.log("[SEED] Clearing existing products...");
    await Product.deleteMany({});

    // 3. Insert seed data
    console.log("[SEED] Inserting sample products...");
    const products = await Product.insertMany(seedProducts);

    // 4. Create a default admin user for testing
    console.log("[SEED] Creating test admin account...");
    await User.deleteMany({ email: "admin@vrsupermarket.com" });
    const hashedAdminPassword = await bcrypt.hash("vr-supermarketadmin123", 12);
    await User.create({
      name: "Super Admin",
      email: "admin@vrsupermarket.com",
      password: hashedAdminPassword,
      role: "admin",
    });

    return successResponse(
      { productCount: products.length, testAccount: "admin@vrsupermarket.com / vr-supermarketadmin123" },
      "Database seeded successfully with products and a test admin account."
    );
  } catch (error) {
    console.error("[SEED_ERROR]", error);
    return errorResponse("Failed to seed database", error);
  }
}
