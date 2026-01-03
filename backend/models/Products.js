import mongoose from "mongoose";

/**
 * Product Schema - Defines structure for fabric/shirt products
 * Proper Cloth focuses on custom shirts with various options
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      maxlength: [100, "Product name cannot exceed 100 characters"]
    },
    
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"]
    },
    
    image: {
      type: String,
      required: [true, "Product image is required"],
      default: "https://via.placeholder.com/400x400?text=No+Image"
    },
    
    // Additional images for gallery view
    images: {
      type: [String],
      default: []
    },
    
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
      default: 0
    },
    
    stock: {
      type: Number,
      required: [true, "Stock quantity is required"],
      min: [0, "Stock cannot be negative"],
      default: 0
    },
    
    // Product category (Fabric, Ready-made, Accessories, etc.)
    category: {
      type: String,
      enum: ["Fabric", "Shirt", "Pants", "Accessory"],
      default: "Fabric"
    },
    
    // Fabric-specific properties
    fabricType: {
      type: String,
      enum: ["Oxford", "Poplin", "Twill", "Linen", "Flannel", "Other"],
      default: "Poplin"
    },
    
    pattern: {
      type: String,
      enum: ["Solid", "Striped", "Checked", "Plaid", "Textured", "Other"],
      default: "Solid"
    },
    
    color: {
      type: String,
      required: [true, "Color is required"],
      default: "White"
    },
    
    // Customization options for shirts
    options: {
      collar: {
        type: [String],
        default: ["Spread", "Button-Down", "Cutaway", "Classic"]
      },
      sleeve: {
        type: [String],
        default: ["Long", "Short"]
      },
      cuff: {
        type: [String],
        default: ["Barrel", "French"]
      },
      fit: {
        type: [String],
        default: ["Slim", "Classic", "Athletic"]
      },
      pocket: {
        type: [String],
        default: ["No Pocket", "Single Pocket", "Double Pocket"]
      }
    },
    
    // Additional pricing for premium options (if needed later)
    optionPricing: {
      type: Map,
      of: Number,
      default: new Map()
      // Example: { "French Cuff": 10, "Monogram": 15 }
    },
    
    // Product availability
    isActive: {
      type: Boolean,
      default: true
    },
    
    // Featured products (for homepage display)
    isFeatured: {
      type: Boolean,
      default: false
    },
    
    // Rating system (for future use)
    rating: {
      type: Number,
      min: [0, "Rating cannot be less than 0"],
      max: [5, "Rating cannot be more than 5"],
      default: 0
    },
    
    numReviews: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true // Adds createdAt and updatedAt
  }
);

/**
 * INDEX for faster queries
 * Useful when filtering by category, fabricType, color
 */
productSchema.index({ category: 1, fabricType: 1, color: 1 });
productSchema.index({ isActive: 1, isFeatured: 1 });

/**
 * VIRTUAL - Calculate if product is in stock
 * Doesn't save to database but can be accessed like a property
 */
productSchema.virtual("inStock").get(function () {
  return this.stock > 0;
});

// Ensure virtuals are included when converting to JSON
productSchema.set("toJSON", { virtuals: true });
productSchema.set("toObject", { virtuals: true });

export default mongoose.model("Product", productSchema);