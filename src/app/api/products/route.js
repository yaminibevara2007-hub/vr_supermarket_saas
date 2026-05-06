import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";
import { successResponse, errorResponse } from "@/lib/apiResponse";
import { dedupeProducts, normalizeProductList, searchProducts } from "@/lib/models";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET /api/products
 * Fetches products with optional category, search, and limit filters.
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category")?.trim().toLowerCase() || "";
    const q = searchParams.get("q")?.trim() || "";
    const limit = Number(searchParams.get("limit")) || 0;
    const onlyRelatedTo = searchParams.get("relatedTo")?.trim().toLowerCase() || "";
    const dbOnly = searchParams.get("dbOnly") === "true";

    await dbConnect();
 
    // 1. Fetch products (using hard delete now, so no isDeleted filter needed)
    const dbProducts = await Product.find({
      ...(category ? { category } : {})
    }).sort({ createdAt: -1 }).lean();

    // 3. Normalize
    let products = normalizeProductList(dbProducts);

    if (category) {
      products = products.filter((product) => product.category === category);
    }

    if (q) {
      products = searchProducts(products, q);
    }

    if (onlyRelatedTo) {
      products = products.filter((product) => product.slug !== onlyRelatedTo && product.id !== onlyRelatedTo);
    }

    if (limit > 0) {
      products = products.slice(0, limit);
    }

    return successResponse(normalizeProductList(products), `Fetched ${products.length} products`);
  } catch (error) {
    console.error("[API_PRODUCTS_GET]", error);
    return errorResponse("Failed to fetch products", error);
  }
}

/**
 * POST /api/products
 * Creates a new product (Admin only logic)
 */
export async function POST(request) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized: Admins only" }, { status: 401 });
    }

    await dbConnect();
    const body = await request.json();
    
    // auto-generate a unique slug from name
    if (!body.slug && body.name) {
      const baseSlug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      // Append timestamp to guarantee uniqueness
      body.slug = `${baseSlug}-${Date.now()}`;
    }

    // Map originalPrice → oldPrice (schema field)
    if (body.originalPrice !== undefined) {
      body.oldPrice = body.originalPrice;
      delete body.originalPrice;
    }

    // Ensure inStock is set based on stock level
    if (body.stock !== undefined) {
      body.inStock = Number(body.stock) > 0;
    }

    // Ensure unit has a default
    if (!body.unit) body.unit = "1 unit";

    // Allow empty image
    if (!body.image) body.image = "";

    const product = await Product.findOneAndUpdate(
      { slug: body.slug },
      { $set: body },
      { upsert: true, new: true, runValidators: true }
    );
    
    return successResponse(product, "Product created successfully", 201);
  } catch (error) {
    console.error("[API_PRODUCTS_POST]", error);
    return errorResponse("Failed to create product", error, 400);
  }
}
