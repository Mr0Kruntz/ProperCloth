import express from "express";
import Product from "../models/Products.js";
import { protectAdmin } from "../middleware/admin.js";

const router = express.Router();

/**
 * @route   GET /api/products
 * @desc    Get all products with optional filtering and pagination
 * @access  Public
 * 
 * Query params: 
 *   - category (Fabric, Shirt, etc.)
 *   - fabricType (Oxford, Poplin, etc.)
 *   - color
 *   - pattern
 *   - page (default: 1)
 *   - limit (default: 12)
 *   - sort (price, -price, name, -name, createdAt, -createdAt)
 */
router.get("/", async (req, res) => {
  try {
    // Build filter object from query parameters
    const filter = { isActive: true }; // Only show active products

    if (req.query.category) filter.category = req.query.category;
    if (req.query.fabricType) filter.fabricType = req.query.fabricType;
    if (req.query.color) filter.color = new RegExp(req.query.color, "i"); // Case-insensitive
    if (req.query.pattern) filter.pattern = req.query.pattern;
    if (req.query.isFeatured) filter.isFeatured = req.query.isFeatured === "true";

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Sorting
    let sort = {};
    if (req.query.sort) {
      const sortField = req.query.sort.startsWith("-") 
        ? req.query.sort.substring(1) 
        : req.query.sort;
      const sortOrder = req.query.sort.startsWith("-") ? -1 : 1;
      sort[sortField] = sortOrder;
    } else {
      sort = { createdAt: -1 }; // Default: newest first
    }

    // Execute query
    const products = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      count: products.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      products
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching products",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/:id
 * @desc    Get single product by ID
 * @access  Public
 */
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      product
    });

  } catch (error) {
    // Handle invalid MongoDB ObjectId
    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error fetching product",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/products
 * @desc    Create new product (Admin only)
 * @access  Private/Admin
 * 
 * Headers: Authorization: Bearer <admin_token>
 * Body: Product data (see Product model)
 */
router.post("/", protectAdmin, async (req, res) => {
  try {
    // Create product with data from request body
    const product = await Product.create(req.body);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product
    });

  } catch (error) {
    // Handle validation errors
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: messages
      });
    }

    res.status(500).json({
      success: false,
      message: "Error creating product",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/products/:id
 * @desc    Update product (Admin only)
 * @access  Private/Admin
 * 
 * Headers: Authorization: Bearer <admin_token>
 * Body: Fields to update
 */
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    // Find product and update with new data
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true, // Return updated document
        runValidators: true // Run schema validators on update
      }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      message: "Product updated successfully",
      product
    });

  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: "Validation error",
        errors: messages
      });
    }

    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error updating product",
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/products/:id
 * @desc    Delete product (Admin only)
 * @access  Private/Admin
 * 
 * Headers: Authorization: Bearer <admin_token>
 */
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully",
      deletedProduct: {
        id: product._id,
        name: product.name
      }
    });

  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error deleting product",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/products/featured/list
 * @desc    Get featured products only
 * @access  Public
 */
router.get("/featured/list", async (req, res) => {
  try {
    const products = await Product.find({ 
      isActive: true, 
      isFeatured: true 
    }).limit(8);

    res.json({
      success: true,
      count: products.length,
      products
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching featured products",
      error: error.message
    });
  }
});

export default router;