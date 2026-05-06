import mongoose from "mongoose";

/**
 * Order Schema
 * 
 * Records successful transactions and product purchases.
 */
const OrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    paymentId: {
      type: String,
      required: true,
    },
    customerName: {
      type: String,
      required: true,
    },
    customerEmail: {
      type: String,
      required: true,
    },
    items: [
      {
        id: String,
        name: String,
        price: Number,
        quantity: Number,
        image: String,
      }
    ],
    deliveryAddress: {
      type: String,
      default: "",
    },
    paymentMethod: {
      type: String,
      default: "card",
    },
    amount: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["Processing", "Delivered", "Out for Delivery", "Cancelled"],
      default: "Processing",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.Order || mongoose.model("Order", OrderSchema);
