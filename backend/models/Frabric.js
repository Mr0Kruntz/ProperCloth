import mongoose from "mongoose";

/**
 * Fabric Schema - Represents fabric materials available for shirt customization
 * This is what users select FIRST when building a custom shirt
 */
const fabricSchema = new mongoose.Schema(
  {
    // Basic Information
    name: {
      type: String,
      required: [true, "Fabric name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"]
    },

    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true
      // Example: "OXF-BLU-001"
    },

    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"]
    },

    // Fabric Classification
    fabricType: {
      type: String,
      required: [true, "Fabric type is required"],
      enum: {
        values: [
          "Oxford",
          "Poplin",
          "Twill",
          "Linen",
          "Flannel",
          "Herringbone",
          "Chambray",
          "Denim",
          "Seersucker",
          "Broadcloth"
        ],
        message: "{VALUE} is not a valid fabric type"
      }
    },

    weight: {
      type: String,
      enum: ["Lightweight", "Medium", "Heavyweight"],
      default: "Medium"
    },

    // Pattern & Color
    pattern: {
      type: String,
      required: [true, "Pattern is required"],
      enum: {
        values: [
          "Solid",
          "Striped",
          "Checked",
          "Plaid",
          "Gingham",
          "Herringbone",
          "Paisley",
          "Floral",
          "Textured",
          "Dots"
        ],
        message: "{VALUE} is not a valid pattern"
      }
    },

    primaryColor: {
      type: String,
      required: [true, "Primary color is required"],
      trim: true
      // Examples: "White", "Light Blue", "Navy", "Charcoal"
    },

    secondaryColor: {
      type: String,
      trim: true
      // For striped/checked patterns
    },

    colorFamily: {
      type: String,
      enum: ["White", "Blue", "Pink", "Purple", "Green", "Gray", "Black", "Red", "Yellow", "Orange", "Brown", "Multi"],
      required: true
    },

    // Images
    mainImage: {
      type: String,
      required: [true, "Main image is required"],
      default: "https://via.placeholder.com/600x600?text=Fabric"
    },

    // Multiple images: close-up, texture, worn on model, etc.
    images: {
      type: [String],
      default: []
    },

    // Texture close-up image
    textureImage: {
      type: String
    },

    // Pricing
    basePrice: {
      type: Number,
      required: [true, "Base price is required"],
      min: [0, "Price cannot be negative"]
      // This is the BASE price for this fabric
    },

    // Premium fabrics cost more
    isPremium: {
      type: Boolean,
      default: false
    },

    premiumUpcharge: {
      type: Number,
      default: 0,
      min: 0
      // Additional cost if premium
    },

    // Stock & Availability
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: [0, "Stock cannot be negative"],
      default: 100
      // Stock in yards/meters
    },

    isActive: {
      type: Boolean,
      default: true
    },

    // Seasonal availability
    season: {
      type: [String],
      enum: ["Spring", "Summer", "Fall", "Winter", "All-Season"],
      default: ["All-Season"]
    },

    // Fabric Properties
    composition: {
      cotton: { type: Number, min: 0, max: 100, default: 100 },
      polyester: { type: Number, min: 0, max: 100, default: 0 },
      linen: { type: Number, min: 0, max: 100, default: 0 },
      silk: { type: Number, min: 0, max: 100, default: 0 },
      wool: { type: Number, min: 0, max: 100, default: 0 },
      other: { type: Number, min: 0, max: 100, default: 0 }
      // Total should equal 100%
    },

    threadCount: {
      type: Number,
      min: 0
      // Higher = smoother, more luxurious
    },

    // Care Instructions
    careInstructions: {
      washable: { type: Boolean, default: true },
      dryCleanOnly: { type: Boolean, default: false },
      ironingRequired: { type: Boolean, default: true },
      specialCare: { type: String, trim: true }
    },

    // Features & Benefits
    features: {
      type: [String],
      default: []
      // Example: ["Wrinkle-resistant", "Breathable", "Moisture-wicking"]
    },

    // Best suited for occasions
    occasions: {
      type: [String],
      enum: ["Casual", "Business", "Formal", "Outdoor", "All-Purpose"],
      default: ["All-Purpose"]
    },

    // Admin & Display
    isFeatured: {
      type: Boolean,
      default: false
    },

    isNewArrival: {
      type: Boolean,
      default: false
    },

    isBestSeller: {
      type: Boolean,
      default: false
    },

    displayOrder: {
      type: Number,
      default: 0
      // For controlling sort order on frontend
    },

    // Reviews & Rating
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0
    },

    numReviews: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// INDEXES for faster queries
fabricSchema.index({ fabricType: 1, colorFamily: 1 });
fabricSchema.index({ pattern: 1, colorFamily: 1 });
fabricSchema.index({ isActive: 1, isFeatured: 1 });
fabricSchema.index({ sku: 1 });
fabricSchema.index({ basePrice: 1 });

// VIRTUAL - Calculate total price including premium upcharge
fabricSchema.virtual("totalPrice").get(function () {
  return this.basePrice + this.premiumUpcharge;
});

// VIRTUAL - Check if in stock
fabricSchema.virtual("inStock").get(function () {
  return this.stock > 0 && this.isActive;
});

// VIRTUAL - Full composition string
fabricSchema.virtual("compositionString").get(function () {
  const parts = [];
  if (this.composition.cotton > 0) parts.push(`${this.composition.cotton}% Cotton`);
  if (this.composition.polyester > 0) parts.push(`${this.composition.polyester}% Polyester`);
  if (this.composition.linen > 0) parts.push(`${this.composition.linen}% Linen`);
  if (this.composition.silk > 0) parts.push(`${this.composition.silk}% Silk`);
  if (this.composition.wool > 0) parts.push(`${this.composition.wool}% Wool`);
  if (this.composition.other > 0) parts.push(`${this.composition.other}% Other`);
  return parts.join(", ");
});

// METHOD - Validate composition totals 100%
fabricSchema.methods.validateComposition = function () {
  const total =
    this.composition.cotton +
    this.composition.polyester +
    this.composition.linen +
    this.composition.silk +
    this.composition.wool +
    this.composition.other;
  return total === 100;
};

// PRE-SAVE HOOK - Ensure composition = 100%
fabricSchema.pre("save", function (next) {
  if (!this.validateComposition()) {
    next(new Error("Fabric composition must total 100%"));
  } else {
    next();
  }
});

// Enable virtuals in JSON/Object conversion
fabricSchema.set("toJSON", { virtuals: true });
fabricSchema.set("toObject", { virtuals: true });

export default mongoose.model("Fabric", fabricSchema);