import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/mongodb";
import Product from "@/models/Product";
import { successResponse, errorResponse } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * GET /api/products/[slug]
 */
export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    await dbConnect();

    const product = await Product.findOne({
      $or: [
        { slug },
        ...(/^[a-fA-F0-9]{24}$/.test(slug) ? [{ _id: slug }] : []),
      ],
    }).lean();

    if (!product) {
      return errorResponse("Product not found", null, 404);
    }

    return successResponse(product);
  } catch (error) {
    console.error("[API_PRODUCT_GET]", error);
    return errorResponse("Failed to fetch product", error);
  }
}

/**
 * PUT /api/products/[slug]
 * Updates a product (Admin only).
 */
export async function PUT(request, { params }) {
  try {
    // Use getToken (JWT) for reliable auth in App Router
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized: Admins only" }, { status: 401 });
    }

    const { slug } = await params;
    const body = await request.json();

    // Map originalPrice → oldPrice (schema field name)
    if (body.originalPrice !== undefined) {
      body.oldPrice = body.originalPrice;
      delete body.originalPrice;
    }

    // Auto-set inStock based on stock
    if (body.stock !== undefined) {
      body.inStock = Number(body.stock) > 0;
    }

    // Ensure unit has a value
    if (!body.unit) body.unit = "1 unit";

    await dbConnect();

    // 1. Update in DB (slug or ID)
    const product = await Product.findOneAndUpdate(
      { $or: [{ slug }, ...(/^[a-fA-F0-9]{24}$/.test(slug) ? [{ _id: slug }] : [])] },
      { $set: body },
      { new: true, runValidators: false }
    );
 
    if (!product) {
      return NextResponse.json({ success: false, message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: product, message: "Product updated successfully" });
  } catch (error) {
    console.error("[API_PRODUCTS_PUT]", error);
    return NextResponse.json({ success: false, message: error.message || "Failed to update product" }, { status: 400 });
  }
}

/**
 * DELETE /api/products/[slug]
 * Deletes a product (Admin only).
 */
export async function DELETE(request, { params }) {
  try {
    // Use getToken (JWT) for reliable auth in App Router
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized: Admins only" }, { status: 401 });
    }

    const { slug } = await params;
    await dbConnect();

    // 1. Permanently remove from DB (slug or ID)
    const product = await Product.findOneAndDelete({
      $or: [
        { slug },
        ...(/^[a-fA-F0-9]{24}$/.test(slug) ? [{ _id: slug }] : []),
      ],
    });
 
    if (!product) {
      return NextResponse.json({ success: false, message: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error("[API_PRODUCTS_DELETE]", error);
    return NextResponse.json({ success: false, message: error.message || "Failed to delete product" }, { status: 400 });
  }
}
