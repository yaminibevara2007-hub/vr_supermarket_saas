import mongoose from "mongoose";

/**
 * Product Schema
 * 
 * Defines the structure for supermarket products.
 * Includes automatic timestamps and slug-based indexing for SEO.
 */
const ProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please provide a name for this product."],
      maxlength: [60, "Name cannot be more than 60 characters"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Please provide a slug for SEO."],
      unique: true,
      index: true,
    },
    price: {
      type: Number,
      required: [true, "Please provide a price."],
    },
    oldPrice: {
      type: Number,
    },
    category: {
      type: String,
      required: [true, "Please provide a category."],
      lowercase: true,
      trim: true,
    },
    unit: {
      type: String,
      default: "1 unit",
    },
    unitOptions: {
      type: [String],
      default: [],
    },
    image: {
      type: String,
      default: "",
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    stock: {
      type: Number,
      default: 0,
    },
    description: {
      type: String,
      default: "Premium quality supermarket product.",
    },
    rating: {
      type: Number,
      default: 4.5,
    },
    reviews: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    offerPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent model overwrite in development due to hot reloading
export default mongoose.models.Product || mongoose.model("Product", ProductSchema);
