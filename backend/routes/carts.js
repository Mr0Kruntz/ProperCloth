import express from "express";
import Cart from "../models/Cart.js";
import Fabric from "../models/Frabric.js";
import { protectUser } from "../middleware/admin.js";

const router = express.Router();

// All cart routes require authentication
router.use(protectUser);

/**
 * @route   GET /api/cart
 * @desc    Get current user's cart
 * @access  Private
 */
router.get("/", async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id })
      .populate("items.fabric", "name sku mainImage basePrice fabricType pattern primaryColor")
      .populate("items.contrast.fabricId", "name mainImage");

    // Create empty cart if doesn't exist
    if (!cart) {
      cart = await Cart.create({
        user: req.user.id,
        items: []
      });
    }

    res.json({
      success: true,
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching cart",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/cart/items
 * @desc    Add item to cart
 * @access  Private
 * 
 * Body example:
 * {
 *   fabricId: "fabric_id_here",
 *   customization: {
 *     collar: { code: "SPREAD", name: "Spread Collar", additionalPrice: 0 },
 *     cuff: { code: "BARREL", name: "Barrel Cuff", additionalPrice: 0 },
 *     ...
 *   },
 *   monogram: { enabled: true, text: "JDM", position: "Cuff", price: 15 },
 *   measurements: { neck: 15.5, chest: 40, ... },
 *   quantity: 1
 * }
 */
router.post("/items", async (req, res) => {
  try {
    const { fabricId, customization, monogram, contrast, measurements, quantity } = req.body;

    // Validate fabric exists
    const fabric = await Fabric.findById(fabricId);
    if (!fabric) {
      return res.status(404).json({
        success: false,
        message: "Fabric not found"
      });
    }

    if (!fabric.inStock) {
      return res.status(400).json({
        success: false,
        message: "Fabric is out of stock"
      });
    }

    // Calculate pricing
    const fabricPrice = fabric.totalPrice; // basePrice + premiumUpcharge
    
    let customizationPrice = 0;
    if (customization) {
      Object.values(customization).forEach(option => {
        if (option && option.additionalPrice) {
          customizationPrice += option.additionalPrice;
        }
      });
    }

    const monogramPrice = monogram?.enabled ? (monogram.price || 0) : 0;
    
    let contrastPrice = 0;
    if (contrast) {
      if (contrast.collarEnabled) contrastPrice += contrast.collarPrice || 0;
      if (contrast.cuffsEnabled) contrastPrice += contrast.cuffsPrice || 0;
    }

    const itemTotal = fabricPrice + customizationPrice + monogramPrice + contrastPrice;
    const lineTotal = itemTotal * (quantity || 1);

    // Create item object
    const newItem = {
      fabric: fabricId,
      fabricSnapshot: {
        name: fabric.name,
        sku: fabric.sku,
        mainImage: fabric.mainImage,
        basePrice: fabric.basePrice,
        fabricType: fabric.fabricType,
        pattern: fabric.pattern,
        primaryColor: fabric.primaryColor
      },
      customization: customization || {},
      monogram: monogram || { enabled: false },
      contrast: contrast || {},
      measurements: measurements || {},
      quantity: quantity || 1,
      pricing: {
        fabricPrice,
        customizationPrice,
        monogramPrice,
        contrastPrice,
        itemTotal,
        lineTotal
      }
    };

    // Find or create cart
    let cart = await Cart.findOne({ user: req.user.id });
    
    if (!cart) {
      cart = new Cart({
        user: req.user.id,
        items: [newItem]
      });
    } else {
      cart.addItem(newItem);
    }

    await cart.save();

    // Populate fabric details before sending response
    await cart.populate("items.fabric", "name sku mainImage basePrice");

    res.status(201).json({
      success: true,
      message: "Item added to cart",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding item to cart",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/cart/items/:itemId
 * @desc    Update item quantity
 * @access  Private
 * 
 * Body: { quantity: 2 }
 */
router.put("/items/:itemId", async (req, res) => {
  try {
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be at least 1"
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    cart.updateItemQuantity(req.params.itemId, quantity);
    await cart.save();

    await cart.populate("items.fabric", "name sku mainImage basePrice");

    res.json({
      success: true,
      message: "Item quantity updated",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating item",
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/cart/items/:itemId
 * @desc    Remove item from cart
 * @access  Private
 */
router.delete("/items/:itemId", async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    cart.removeItem(req.params.itemId);
    await cart.save();

    await cart.populate("items.fabric", "name sku mainImage basePrice");

    res.json({
      success: true,
      message: "Item removed from cart",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error removing item",
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/cart
 * @desc    Clear entire cart
 * @access  Private
 */
router.delete("/", async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    cart.clearCart();
    await cart.save();

    res.json({
      success: true,
      message: "Cart cleared",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error clearing cart",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/cart/coupon
 * @desc    Apply coupon to cart
 * @access  Private
 * 
 * Body: { code: "SAVE20" }
 */
router.post("/coupon", async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({
        success: false,
        message: "Coupon code required"
      });
    }

    // TODO: In real app, validate coupon in Coupon model
    // For now, hardcode some example coupons
    const coupons = {
      SAVE20: { discountType: "percentage", discountValue: 20 },
      FIRST15: { discountType: "fixed", discountValue: 15 },
      WELCOME10: { discountType: "percentage", discountValue: 10 }
    };

    const couponData = coupons[code.toUpperCase()];

    if (!couponData) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon code"
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    cart.applyCoupon({
      code: code.toUpperCase(),
      ...couponData
    });

    await cart.save();
    await cart.populate("items.fabric", "name sku mainImage basePrice");

    res.json({
      success: true,
      message: "Coupon applied successfully",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error applying coupon",
      error: error.message
    });
  }
});

/**
 * @route   DELETE /api/cart/coupon
 * @desc    Remove coupon from cart
 * @access  Private
 */
router.delete("/coupon", async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    cart.removeCoupon();
    await cart.save();

    await cart.populate("items.fabric", "name sku mainImage basePrice");

    res.json({
      success: true,
      message: "Coupon removed",
      cart
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error removing coupon",
      error: error.message
    });
  }
});

export default router;