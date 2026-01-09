import express from "express";
import Fabric from "../models/Frabric.js";
import { protectAdmin } from "../middleware/admin.js";

const router = express.Router();

/**
 * @route   GET /api/fabrics
 * @desc    Get all fabrics with advanced filtering, sorting, pagination
 * @access  Public
 * 
 * Query params:
 *   - fabricType: Oxford, Poplin, Twill, etc.
 *   - pattern: Solid, Striped, Checked, etc.
 *   - colorFamily: White, Blue, Pink, etc.
 *   - weight: Lightweight, Medium, Heavyweight
 *   - season: Spring, Summer, Fall, Winter, All-Season
 *   - occasion: Casual, Business, Formal, etc.
 *   - isPremium: true/false
 *   - isFeatured: true/false
 *   - isNewArrival: true/false
 *   - isBestSeller: true/false
 *   - minPrice: number
 *   - maxPrice: number
 *   - search: text search in name/description
 *   - page: page number (default: 1)
 *   - limit: items per page (default: 12)
 *   - sort: price, -price, name, -name, createdAt, -createdAt
 */
router.get("/", async (req, res) => {
  try {
    // Build filter object
    const filter = { isActive: true };

    // Filter by fabric type
    if (req.query.fabricType) {
      filter.fabricType = req.query.fabricType;
    }

    // Filter by pattern
    if (req.query.pattern) {
      filter.pattern = req.query.pattern;
    }

    // Filter by color family
    if (req.query.colorFamily) {
      filter.colorFamily = req.query.colorFamily;
    }

    // Filter by weight
    if (req.query.weight) {
      filter.weight = req.query.weight;
    }

    // Filter by season
    if (req.query.season) {
      filter.season = req.query.season;
    }

    // Filter by occasion
    if (req.query.occasion) {
      filter.occasions = req.query.occasion;
    }

    // Filter by premium status
    if (req.query.isPremium !== undefined) {
      filter.isPremium = req.query.isPremium === "true";
    }

    // Filter by featured status
    if (req.query.isFeatured !== undefined) {
      filter.isFeatured = req.query.isFeatured === "true";
    }

    // Filter by new arrival
    if (req.query.isNewArrival !== undefined) {
      filter.isNewArrival = req.query.isNewArrival === "true";
    }

    // Filter by best seller
    if (req.query.isBestSeller !== undefined) {
      filter.isBestSeller = req.query.isBestSeller === "true";
    }

    // Price range filter
    if (req.query.minPrice || req.query.maxPrice) {
      filter.basePrice = {};
      if (req.query.minPrice) {
        filter.basePrice.$gte = parseFloat(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        filter.basePrice.$lte = parseFloat(req.query.maxPrice);
      }
    }

    // Text search in name and description
    if (req.query.search) {
      filter.$or = [
        { name: new RegExp(req.query.search, "i") },
        { description: new RegExp(req.query.search, "i") },
        { sku: new RegExp(req.query.search, "i") }
      ];
    }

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
      // Default sort by display order, then newest first
      sort = { displayOrder: -1, createdAt: -1 };
    }

    // Execute query
    const fabrics = await Fabric.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Get total count
    const total = await Fabric.countDocuments(filter);

    // Get unique values for filters (to show in frontend filter UI)
    const filterOptions = await Fabric.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          fabricTypes: { $addToSet: "$fabricType" },
          patterns: { $addToSet: "$pattern" },
          colorFamilies: { $addToSet: "$colorFamily" },
          weights: { $addToSet: "$weight" },
          minPrice: { $min: "$basePrice" },
          maxPrice: { $max: "$basePrice" }
        }
      }
    ]);

    res.json({
      success: true,
      count: fabrics.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      fabrics,
      filters: filterOptions[0] || {}
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching fabrics",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/fabrics/featured
 * @desc    Get featured fabrics only
 * @access  Public
 */
router.get("/featured", async (req, res) => {
  try {
    const fabrics = await Fabric.find({
      isActive: true,
      isFeatured: true
    })
      .sort({ displayOrder: -1 })
      .limit(8);

    res.json({
      success: true,
      count: fabrics.length,
      fabrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching featured fabrics",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/fabrics/new-arrivals
 * @desc    Get new arrival fabrics
 * @access  Public
 */
router.get("/new-arrivals", async (req, res) => {
  try {
    const fabrics = await Fabric.find({
      isActive: true,
      isNewArrival: true
    })
      .sort({ createdAt: -1 })
      .limit(12);

    res.json({
      success: true,
      count: fabrics.length,
      fabrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching new arrivals",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/fabrics/best-sellers
 * @desc    Get best selling fabrics
 * @access  Public
 */
router.get("/best-sellers", async (req, res) => {
  try {
    const fabrics = await Fabric.find({
      isActive: true,
      isBestSeller: true
    })
      .sort({ averageRating: -1, numReviews: -1 })
      .limit(12);

    res.json({
      success: true,
      count: fabrics.length,
      fabrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching best sellers",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/fabrics/:id
 * @desc    Get single fabric by ID
 * @access  Public
 */
router.get("/:id", async (req, res) => {
  try {
    const fabric = await Fabric.findById(req.params.id);

    if (!fabric) {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.json({
      success: true,
      fabric
    });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error fetching fabric",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/fabrics
 * @desc    Create new fabric (Admin only)
 * @access  Private/Admin
 */
router.post("/", protectAdmin, async (req, res) => {
  try {
    const fabric = await Fabric.create(req.body);

    res.status(201).json({
      success: true,
      message: "Fabric created successfully",
      fabric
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

    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "SKU already exists"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error creating fabric",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/fabrics/:id
 * @desc    Update fabric (Admin only)
 * @access  Private/Admin
 */
router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const fabric = await Fabric.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!fabric) {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.json({
      success: true,
      message: "Fabric updated successfully",
      fabric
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
        message: "Fabric not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error updating fabric",
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/fabrics/:id
 * @desc    Delete fabric (Admin only)
 * @access  Private/Admin
 */
router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const fabric = await Fabric.findByIdAndDelete(req.params.id);

    if (!fabric) {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.json({
      success: true,
      message: "Fabric deleted successfully",
      deletedFabric: {
        id: fabric._id,
        name: fabric.name,
        sku: fabric.sku
      }
    });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error deleting fabric",
      error: error.message
    });
  }
});

/**
 * @route   PATCH /api/fabrics/:id/stock
 * @desc    Update fabric stock (Admin only)
 * @access  Private/Admin
 */
router.patch("/:id/stock", protectAdmin, async (req, res) => {
  try {
    const { stock } = req.body;

    if (stock === undefined || stock < 0) {
      return res.status(400).json({
        success: false,
        message: "Valid stock value required"
      });
    }

    const fabric = await Fabric.findByIdAndUpdate(
      req.params.id,
      { stock },
      { new: true }
    );

    if (!fabric) {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    res.json({
      success: true,
      message: "Stock updated successfully",
      fabric: {
        id: fabric._id,
        name: fabric.name,
        stock: fabric.stock
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating stock",
      error: error.message
    });
  }
});

export default router;