import mongoose from "mongoose";

/**
 * Order Item Schema - Snapshot of purchased customized shirt
 * This is immutable once order is placed
 */
const orderItemSchema = new mongoose.Schema({
  // Reference to original fabric (for reference only)
  fabricRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Fabric"
  },

  // Complete snapshot of fabric at time of purchase
  fabric: {
    name: { type: String, required: true },
    sku: { type: String, required: true },
    mainImage: String,
    fabricType: String,
    pattern: String,
    primaryColor: String,
    basePrice: { type: Number, required: true }
  },

  // Complete customization snapshot
  customization: {
    collar: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    cuff: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    sleeve: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    fit: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    pocket: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    placket: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    backStyle: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    bottomStyle: {
      code: String,
      name: String,
      additionalPrice: Number
    },
    button: {
      code: String,
      name: String,
      material: String,
      additionalPrice: Number
    }
  },

  // Monogram details
  monogram: {
    enabled: Boolean,
    text: String,
    position: String,
    font: String,
    threadColor: String,
    price: Number
  },

  // Contrast fabric details
  contrast: {
    collarEnabled: Boolean,
    cuffsEnabled: Boolean,
    fabricName: String,
    collarPrice: Number,
    cuffsPrice: Number
  },

  // Customer measurements
  measurements: {
    neck: Number,
    chest: Number,
    waist: Number,
    sleeve: Number,
    shoulderWidth: Number,
    shirtLength: Number,
    unit: String
  },

  // Quantity ordered
  quantity: {
    type: Number,
    required: true,
    min: 1
  },

  // Pricing breakdown for this item
  pricing: {
    fabricPrice: Number,
    customizationPrice: Number,
    monogramPrice: Number,
    contrastPrice: Number,
    itemTotal: Number,
    lineTotal: Number
  },

  // Production status for this specific item
  productionStatus: {
    type: String,
    enum: [
      "pending",
      "fabric_cutting",
      "sewing",
      "quality_check",
      "completed"
    ],
    default: "pending"
  },

  // Expected completion date for this item
  estimatedCompletion: Date
});

/**
 * Order Schema - Complete purchase record
 */
const orderSchema = new mongoose.Schema(
  {
    // Order identification
    orderNumber: {
      type: String,
      required: true,
      unique: true
      // Format: "PC-2026-00001"
    },

    // Customer reference
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Customer info snapshot (in case user updates their profile later)
    customerInfo: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      phone: String
    },

    // Ordered items
    items: [orderItemSchema],

    // Shipping address
    shippingAddress: {
      fullName: { type: String, required: true },
      addressLine1: { type: String, required: true },
      addressLine2: String,
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, required: true, default: "USA" },
      phone: String
    },

    // Billing address (can be same as shipping)
    billingAddress: {
      fullName: String,
      addressLine1: String,
      addressLine2: String,
      city: String,
      state: String,
      postalCode: String,
      country: String,
      phone: String
    },

    // Order totals
    pricing: {
      subtotal: { type: Number, required: true },
      tax: { type: Number, default: 0 },
      shipping: { type: Number, default: 0 },
      discount: { type: Number, default: 0 },
      total: { type: Number, required: true }
    },

    // Applied coupon
    coupon: {
      code: String,
      discountType: String,
      discountValue: Number,
      appliedDiscount: Number
    },

    // Payment information
    payment: {
      method: {
        type: String,
        enum: ["credit_card", "debit_card", "paypal", "stripe", "other"],
        required: true
      },
      status: {
        type: String,
        enum: ["pending", "processing", "completed", "failed", "refunded"],
        default: "pending"
      },
      transactionId: String,
      paidAt: Date,
      // Partial payment info (last 4 digits only for security)
      cardLast4: String,
      cardBrand: String
    },

    // Order status tracking
    status: {
      type: String,
      enum: [
        "pending_payment",
        "payment_confirmed",
        "in_production",
        "quality_check",
        "shipped",
        "delivered",
        "cancelled",
        "refunded"
      ],
      default: "pending_payment"
    },

    // Status history for tracking
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        note: String,
        updatedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        }
      }
    ],

    // Shipping information
    shipping: {
      carrier: String,
      trackingNumber: String,
      shippedAt: Date,
      estimatedDelivery: Date,
      deliveredAt: Date,
      shippingMethod: {
        type: String,
        enum: ["standard", "express", "overnight"],
        default: "standard"
      }
    },

    // Customer notes/special instructions
    customerNotes: {
      type: String,
      maxlength: 500
    },

    // Admin notes (internal)
    adminNotes: {
      type: String,
      maxlength: 1000
    },

    // Cancellation/refund info
    cancellation: {
      cancelledAt: Date,
      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      },
      reason: String,
      refundAmount: Number,
      refundedAt: Date
    }
  },
  {
    timestamps: true
  }
);

// INDEXES for faster queries
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ "payment.status": 1 });

// VIRTUAL - Total number of items in order
orderSchema.virtual("totalItems").get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

// VIRTUAL - Is order in production
orderSchema.virtual("isInProduction").get(function () {
  return ["in_production", "quality_check"].includes(this.status);
});

// VIRTUAL - Can order be cancelled
orderSchema.virtual("canBeCancelled").get(function () {
  return ["pending_payment", "payment_confirmed"].includes(this.status);
});

// STATIC METHOD - Generate unique order number
orderSchema.statics.generateOrderNumber = async function () {
  const year = new Date().getFullYear();
  
  // Find the last order of current year
  const lastOrder = await this.findOne({
    orderNumber: new RegExp(`^PC-${year}`)
  })
    .sort({ createdAt: -1 })
    .select("orderNumber");

  let nextNumber = 1;
  
  if (lastOrder) {
    const lastNumber = parseInt(lastOrder.orderNumber.split("-")[2]);
    nextNumber = lastNumber + 1;
  }

  // Format: PC-2026-00001
  return `PC-${year}-${nextNumber.toString().padStart(5, "0")}`;
};

// METHOD - Add status update
orderSchema.methods.updateStatus = function (newStatus, note, updatedBy) {
  this.status = newStatus;
  
  this.statusHistory.push({
    status: newStatus,
    timestamp: new Date(),
    note,
    updatedBy
  });

  // Set specific timestamps based on status
  if (newStatus === "payment_confirmed" && !this.payment.paidAt) {
    this.payment.paidAt = new Date();
    this.payment.status = "completed";
  }

  if (newStatus === "shipped" && !this.shipping.shippedAt) {
    this.shipping.shippedAt = new Date();
  }

  if (newStatus === "delivered" && !this.shipping.deliveredAt) {
    this.shipping.deliveredAt = new Date();
  }
};

// METHOD - Calculate estimated completion
orderSchema.methods.calculateEstimatedCompletion = function () {
  // Base production time: 7 business days
  const baseProductionDays = 7;
  
  // Add time based on order size
  const additionalDays = Math.floor(this.totalItems / 5);
  
  const estimatedDays = baseProductionDays + additionalDays;
  
  const estimatedDate = new Date();
  estimatedDate.setDate(estimatedDate.getDate() + estimatedDays);
  
  return estimatedDate;
};

// METHOD - Cancel order
orderSchema.methods.cancelOrder = function (reason, cancelledBy) {
  if (!this.canBeCancelled) {
    throw new Error("Order cannot be cancelled at this stage");
  }

  this.status = "cancelled";
  this.cancellation = {
    cancelledAt: new Date(),
    cancelledBy,
    reason
  };

  this.statusHistory.push({
    status: "cancelled",
    timestamp: new Date(),
    note: `Order cancelled. Reason: ${reason}`,
    updatedBy: cancelledBy
  });
};

// PRE-SAVE HOOK - Add initial status to history
orderSchema.pre("save", function (next) {
  if (this.isNew) {
    this.statusHistory.push({
      status: this.status,
      timestamp: new Date(),
      note: "Order created"
    });
  }
  next();
});

// Enable virtuals in JSON/Object conversion
orderSchema.set("toJSON", { virtuals: true });
orderSchema.set("toObject", { virtuals: true });

export default mongoose.model("Order", orderSchema);