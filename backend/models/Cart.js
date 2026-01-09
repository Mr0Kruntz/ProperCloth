import mongoose from "mongoose";

/**
 * Cart Item Schema - Individual customized shirt in cart
 * Each item contains: fabric selection + all customization choices
 */
const cartItemSchema = new mongoose.Schema({
  // Reference to the selected fabric
  fabric: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Fabric",
    required: [true, "Fabric is required"]
  },

  // Snapshot of fabric details at time of adding to cart
  // (in case fabric price changes later)
  fabricSnapshot: {
    name: String,
    sku: String,
    mainImage: String,
    basePrice: Number,
    fabricType: String,
    pattern: String,
    primaryColor: String
  },

  // User's customization selections
  customization: {
    collar: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    cuff: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    sleeve: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    fit: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    pocket: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    placket: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    backStyle: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    bottomStyle: {
      code: String,
      name: String,
      additionalPrice: { type: Number, default: 0 }
    },
    button: {
      code: String,
      name: String,
      material: String,
      additionalPrice: { type: Number, default: 0 }
    }
  },

  // Optional monogram
  monogram: {
    enabled: { type: Boolean, default: false },
    text: {
      type: String,
      maxlength: 3,
      uppercase: true
    },
    position: String,
    font: String,
    threadColor: String,
    price: { type: Number, default: 0 }
  },

  // Optional contrast fabric for collar/cuffs
  contrast: {
    collarEnabled: { type: Boolean, default: false },
    cuffsEnabled: { type: Boolean, default: false },
    fabricId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Fabric"
    },
    collarPrice: { type: Number, default: 0 },
    cuffsPrice: { type: Number, default: 0 }
  },

  // Custom measurements (if provided)
  measurements: {
    neck: Number,
    chest: Number,
    waist: Number,
    sleeve: Number,
    shoulderWidth: Number,
    shirtLength: Number,
    // Store as numbers in inches or cm
    unit: {
      type: String,
      enum: ["inches", "cm"],
      default: "inches"
    }
  },

  // Quantity of this exact configuration
  quantity: {
    type: Number,
    required: true,
    min: [1, "Quantity must be at least 1"],
    default: 1
  },

  // Pricing breakdown
  pricing: {
    fabricPrice: {
      type: Number,
      required: true
    },
    customizationPrice: {
      type: Number,
      default: 0
    },
    monogramPrice: {
      type: Number,
      default: 0
    },
    contrastPrice: {
      type: Number,
      default: 0
    },
    itemTotal: {
      type: Number,
      required: true
    },
    // itemTotal * quantity
    lineTotal: {
      type: Number,
      required: true
    }
  }
}, {
  timestamps: true
});

/**
 * Cart Schema - User's shopping cart
 * One cart per user, contains multiple cart items
 */
const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true // One cart per user
    },

    items: [cartItemSchema],

    // Cart totals
    totals: {
      subtotal: {
        type: Number,
        default: 0
      },
      tax: {
        type: Number,
        default: 0
      },
      shipping: {
        type: Number,
        default: 0
      },
      discount: {
        type: Number,
        default: 0
      },
      total: {
        type: Number,
        default: 0
      }
    },

    // Applied coupon (if any)
    coupon: {
      code: String,
      discountType: {
        type: String,
        enum: ["percentage", "fixed"]
      },
      discountValue: Number,
      appliedDiscount: Number
    },

    // Cart status
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// INDEX for faster user lookups
cartSchema.index({ user: 1 });

// VIRTUAL - Total number of items
cartSchema.virtual("itemCount").get(function () {
  return this.items.reduce((total, item) => total + item.quantity, 0);
});

// METHOD - Calculate cart totals
cartSchema.methods.calculateTotals = function () {
  // Calculate subtotal from all line totals
  this.totals.subtotal = this.items.reduce(
    (sum, item) => sum + item.pricing.lineTotal,
    0
  );

  // Apply coupon discount if exists
  if (this.coupon && this.coupon.code) {
    if (this.coupon.discountType === "percentage") {
      this.totals.discount = (this.totals.subtotal * this.coupon.discountValue) / 100;
    } else {
      this.totals.discount = this.coupon.discountValue;
    }
    this.coupon.appliedDiscount = this.totals.discount;
  } else {
    this.totals.discount = 0;
  }

  // Calculate tax (example: 8% tax rate - adjust per region)
  const taxableAmount = this.totals.subtotal - this.totals.discount;
  this.totals.tax = taxableAmount * 0.08;

  // Calculate shipping (free over $200, else $15)
  this.totals.shipping = this.totals.subtotal >= 200 ? 0 : 15;

  // Calculate final total
  this.totals.total =
    this.totals.subtotal -
    this.totals.discount +
    this.totals.tax +
    this.totals.shipping;

  return this.totals;
};

// METHOD - Add item to cart
cartSchema.methods.addItem = function (itemData) {
  // Check if exact same configuration exists
  const existingItemIndex = this.items.findIndex(item => 
    item.fabric.toString() === itemData.fabric.toString() &&
    JSON.stringify(item.customization) === JSON.stringify(itemData.customization) &&
    JSON.stringify(item.monogram) === JSON.stringify(itemData.monogram)
  );

  if (existingItemIndex > -1) {
    // Item exists, increase quantity
    this.items[existingItemIndex].quantity += itemData.quantity || 1;
    
    // Recalculate line total
    const item = this.items[existingItemIndex];
    item.pricing.lineTotal = item.pricing.itemTotal * item.quantity;
  } else {
    // New item, add to cart
    this.items.push(itemData);
  }

  this.calculateTotals();
};

// METHOD - Remove item from cart
cartSchema.methods.removeItem = function (itemId) {
  this.items = this.items.filter(item => item._id.toString() !== itemId.toString());
  this.calculateTotals();
};

// METHOD - Update item quantity
cartSchema.methods.updateItemQuantity = function (itemId, quantity) {
  const item = this.items.find(item => item._id.toString() === itemId.toString());
  
  if (!item) {
    throw new Error("Item not found in cart");
  }

  if (quantity < 1) {
    throw new Error("Quantity must be at least 1");
  }

  item.quantity = quantity;
  item.pricing.lineTotal = item.pricing.itemTotal * item.quantity;
  
  this.calculateTotals();
};

// METHOD - Clear all items from cart
cartSchema.methods.clearCart = function () {
  this.items = [];
  this.coupon = undefined;
  this.calculateTotals();
};

// METHOD - Apply coupon
cartSchema.methods.applyCoupon = function (couponData) {
  this.coupon = couponData;
  this.calculateTotals();
};

// METHOD - Remove coupon
cartSchema.methods.removeCoupon = function () {
  this.coupon = undefined;
  this.calculateTotals();
};

// PRE-SAVE HOOK - Always recalculate totals before saving
cartSchema.pre("save", function (next) {
  if (this.items.length > 0) {
    this.calculateTotals();
  }
  next();
});

// Enable virtuals in JSON/Object conversion
cartSchema.set("toJSON", { virtuals: true });
cartSchema.set("toObject", { virtuals: true });

export default mongoose.model("Cart", cartSchema);