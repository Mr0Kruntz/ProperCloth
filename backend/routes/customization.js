import express from "express";
import CustomizationOptions from "../models/CustomizationOptions.js";
import { protectAdmin } from "../middleware/admin.js";

const router = express.Router();

/**
 * @route   GET /api/customization/options
 * @desc    Get all active customization options
 * @access  Public
 * 
 * This is what the frontend uses to populate the customization UI
 */
router.get("/options", async (req, res) => {
  try {
    const options = await CustomizationOptions.getActiveOptions();

    if (!options) {
      return res.status(404).json({
        success: false,
        message: "Customization options not found. Please contact admin."
      });
    }

    res.json({
      success: true,
      options
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching customization options",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/customization/options/full
 * @desc    Get full customization options including inactive items (Admin only)
 * @access  Private/Admin
 */
router.get("/options/full", protectAdmin, async (req, res) => {
  try {
    const options = await CustomizationOptions.findOne();

    if (!options) {
      return res.status(404).json({
        success: false,
        message: "Customization options not found"
      });
    }

    res.json({
      success: true,
      options
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching customization options",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/customization/calculate-price
 * @desc    Calculate total price for selected customizations
 * @access  Public
 * 
 * Body example:
 * {
 *   fabricPrice: 89,
 *   selections: {
 *     collar: { code: "SPREAD", additionalPrice: 0 },
 *     cuff: { code: "FRENCH", additionalPrice: 10 },
 *     sleeve: { code: "LONG", additionalPrice: 0 },
 *     fit: { code: "SLIM", additionalPrice: 0 },
 *     monogram: { enabled: true, basePrice: 15 },
 *     contrast: { collar: true, collarPrice: 20 }
 *   }
 * }
 */
router.post("/calculate-price", async (req, res) => {
  try {
    const { fabricPrice, selections } = req.body;

    if (!fabricPrice || !selections) {
      return res.status(400).json({
        success: false,
        message: "Fabric price and selections required"
      });
    }

    // Calculate customization add-ons
    const customizationPrice = CustomizationOptions.calculatePrice(selections);

    // Total = fabric base price + customization extras
    const totalPrice = fabricPrice + customizationPrice;

    res.json({
      success: true,
      pricing: {
        fabricPrice,
        customizationPrice,
        totalPrice,
        breakdown: {
          collar: selections.collar?.additionalPrice || 0,
          cuff: selections.cuff?.additionalPrice || 0,
          sleeve: selections.sleeve?.additionalPrice || 0,
          fit: selections.fit?.additionalPrice || 0,
          pocket: selections.pocket?.additionalPrice || 0,
          placket: selections.placket?.additionalPrice || 0,
          backStyle: selections.backStyle?.additionalPrice || 0,
          bottomStyle: selections.bottomStyle?.additionalPrice || 0,
          button: selections.button?.additionalPrice || 0,
          monogram: selections.monogram?.enabled ? selections.monogram.basePrice : 0,
          contrastCollar: selections.contrast?.collar ? selections.contrast.collarPrice : 0,
          contrastCuffs: selections.contrast?.cuffs ? selections.contrast.cuffPrice : 0
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error calculating price",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/customization/validate
 * @desc    Validate customization selections
 * @access  Public
 * 
 * Checks if selected options exist and are active
 */
router.post("/validate", async (req, res) => {
  try {
    const { selections } = req.body;

    if (!selections) {
      return res.status(400).json({
        success: false,
        message: "Selections required"
      });
    }

    const options = await CustomizationOptions.findOne();
    if (!options) {
      return res.status(404).json({
        success: false,
        message: "Customization options not found"
      });
    }

    const errors = [];

    // Validate collar
    if (selections.collarCode) {
      const collar = options.collars.find(
        c => c.code === selections.collarCode && c.isActive
      );
      if (!collar) errors.push("Invalid or inactive collar selection");
    }

    // Validate cuff
    if (selections.cuffCode) {
      const cuff = options.cuffs.find(
        c => c.code === selections.cuffCode && c.isActive
      );
      if (!cuff) errors.push("Invalid or inactive cuff selection");
    }

    // Validate sleeve
    if (selections.sleeveCode) {
      const sleeve = options.sleeves.find(
        s => s.code === selections.sleeveCode && s.isActive
      );
      if (!sleeve) errors.push("Invalid or inactive sleeve selection");
    }

    // Validate fit
    if (selections.fitCode) {
      const fit = options.fits.find(
        f => f.code === selections.fitCode && f.isActive
      );
      if (!fit) errors.push("Invalid or inactive fit selection");
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors
      });
    }

    res.json({
      success: true,
      message: "All selections are valid"
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error validating selections",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/customization/initialize
 * @desc    Initialize customization options (Admin only - run once)
 * @access  Private/Admin
 * 
 * Creates the initial customization options document with defaults
 */
router.post("/initialize", protectAdmin, async (req, res) => {
  try {
    // Check if already exists
    const existing = await CustomizationOptions.findOne();
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Customization options already initialized"
      });
    }

    // Create default customization options
    const defaultOptions = {
      collars: [
        {
          name: "Spread Collar",
          code: "SPREAD",
          description: "Classic collar that works with or without a tie",
          additionalPrice: 0,
          isActive: true,
          isPopular: true
        },
        {
          name: "Button-Down Collar",
          code: "BUTTON_DOWN",
          description: "Casual collar with buttons securing the points",
          additionalPrice: 0,
          isActive: true,
          isPopular: true
        },
        {
          name: "Cutaway Collar",
          code: "CUTAWAY",
          description: "Modern wide-spread collar, great for larger tie knots",
          additionalPrice: 5,
          isActive: true,
          isPopular: false
        }
      ],
      cuffs: [
        {
          name: "Barrel Cuff",
          code: "BARREL",
          description: "Standard cuff with button closure",
          additionalPrice: 0,
          requiresCufflinks: false,
          isActive: true
        },
        {
          name: "French Cuff",
          code: "FRENCH",
          description: "Double cuff requiring cufflinks",
          additionalPrice: 10,
          requiresCufflinks: true,
          isActive: true
        }
      ],
      sleeves: [
        {
          name: "Long Sleeve",
          code: "LONG",
          description: "Full-length sleeves",
          additionalPrice: 0,
          isActive: true
        },
        {
          name: "Short Sleeve",
          code: "SHORT",
          description: "Shorter sleeves for warm weather",
          additionalPrice: -5,
          isActive: true
        }
      ],
      fits: [
        {
          name: "Slim Fit",
          code: "SLIM",
          description: "Tailored close to the body",
          additionalPrice: 0,
          isActive: true,
          isPopular: true
        },
        {
          name: "Classic Fit",
          code: "CLASSIC",
          description: "Traditional comfortable fit",
          additionalPrice: 0,
          isActive: true,
          isPopular: true
        },
        {
          name: "Athletic Fit",
          code: "ATHLETIC",
          description: "Extra room in chest and shoulders",
          additionalPrice: 5,
          isActive: true,
          isPopular: false
        }
      ],
      pockets: [
        {
          name: "No Pocket",
          code: "NO_POCKET",
          description: "Clean front with no pocket",
          additionalPrice: 0,
          isActive: true
        },
        {
          name: "Single Pocket",
          code: "SINGLE",
          description: "One chest pocket",
          additionalPrice: 0,
          isActive: true
        }
      ],
      plackets: [
        {
          name: "Standard Placket",
          code: "STANDARD",
          description: "Traditional visible button strip",
          additionalPrice: 0,
          isActive: true
        }
      ],
      backStyles: [
        {
          name: "No Pleat",
          code: "NO_PLEAT",
          description: "Clean back with no pleats",
          additionalPrice: 0,
          isActive: true
        }
      ],
      bottomStyles: [
        {
          name: "Straight Hem",
          code: "STRAIGHT",
          description: "Straight bottom for tucking in",
          isTuckable: true,
          additionalPrice: 0,
          isActive: true
        }
      ],
      buttons: [
        {
          name: "White Plastic",
          code: "WHITE_PLASTIC",
          material: "Plastic",
          color: "White",
          additionalPrice: 0,
          isActive: true
        }
      ],
      monogramOptions: {
        enabled: true,
        basePrice: 15,
        maxCharacters: 3
      },
      contrastOptions: {
        enabled: true,
        collarContrastPrice: 20,
        cuffContrastPrice: 15
      },
      version: "1.0",
      lastUpdatedBy: req.user.id
    };

    const options = await CustomizationOptions.create(defaultOptions);

    res.status(201).json({
      success: true,
      message: "Customization options initialized successfully",
      options
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error initializing customization options",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/customization/options
 * @desc    Update customization options (Admin only)
 * @access  Private/Admin
 */
router.put("/options", protectAdmin, async (req, res) => {
  try {
    const options = await CustomizationOptions.findOne();

    if (!options) {
      return res.status(404).json({
        success: false,
        message: "Customization options not found. Please initialize first."
      });
    }

    // Update with new data
    Object.assign(options, req.body);
    options.lastUpdatedBy = req.user.id;
    await options.save();

    res.json({
      success: true,
      message: "Customization options updated successfully",
      options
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

    res.status(500).json({
      success: false,
      message: "Error updating customization options",
      error: error.message
    });
  }
});

export default router;