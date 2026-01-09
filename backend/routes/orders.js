import express from "express";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import User from "../models/User.js";
import { protectUser, protectAdmin } from "../middleware/admin.js";

const router = express.Router();

/**
 * @route   POST /api/orders
 * @desc    Create order from cart (checkout)
 * @access  Private
 * 
 * Body:
 * {
 *   shippingAddress: { fullName, addressLine1, city, state, postalCode, country, phone },
 *   billingAddress: { ... } (optional, uses shipping if not provided),
 *   paymentMethod: "credit_card",
 *   cardLast4: "4242",
 *   cardBrand: "Visa",
 *   customerNotes: "Please wrap as gift"
 * }
 */
router.post("/", protectUser, async (req, res) => {
  try {
    const {
      shippingAddress,
      billingAddress,
      paymentMethod,
      cardLast4,
      cardBrand,
      customerNotes
    } = req.body;

    // Validate required fields
    if (!shippingAddress || !paymentMethod) {
      return res.status(400).json({
        success: false,
        message: "Shipping address and payment method required"
      });
    }

    // Get user's cart
    const cart = await Cart.findOne({ user: req.user.id }).populate(
      "items.fabric"
    );

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Cart is empty"
      });
    }

    // Get user info
    const user = await User.findById(req.user.id);

    // Generate unique order number
    const orderNumber = await Order.generateOrderNumber();

    // Convert cart items to order items (snapshot)
    const orderItems = cart.items.map(item => ({
      fabricRef: item.fabric._id,
      fabric: {
        name: item.fabricSnapshot.name,
        sku: item.fabricSnapshot.sku,
        mainImage: item.fabricSnapshot.mainImage,
        fabricType: item.fabricSnapshot.fabricType,
        pattern: item.fabricSnapshot.pattern,
        primaryColor: item.fabricSnapshot.primaryColor,
        basePrice: item.fabricSnapshot.basePrice
      },
      customization: item.customization,
      monogram: item.monogram,
      contrast: item.contrast
        ? {
            collarEnabled: item.contrast.collarEnabled,
            cuffsEnabled: item.contrast.cuffsEnabled,
            fabricName: item.contrast.fabricId
              ? item.contrast.fabricId.name
              : null,
            collarPrice: item.contrast.collarPrice,
            cuffsPrice: item.contrast.cuffsPrice
          }
        : {},
      measurements: item.measurements,
      quantity: item.quantity,
      pricing: item.pricing,
      productionStatus: "pending"
    }));

    // Create order
    const order = await Order.create({
      orderNumber,
      user: req.user.id,
      customerInfo: {
        name: user.name,
        email: user.email,
        phone: shippingAddress.phone
      },
      items: orderItems,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      pricing: {
        subtotal: cart.totals.subtotal,
        tax: cart.totals.tax,
        shipping: cart.totals.shipping,
        discount: cart.totals.discount,
        total: cart.totals.total
      },
      coupon: cart.coupon,
      payment: {
        method: paymentMethod,
        status: "pending",
        cardLast4,
        cardBrand
      },
      status: "pending_payment",
      customerNotes
    });

    // TODO: In real app, process payment here with Stripe/PayPal
    // For now, simulate successful payment
    order.updateStatus("payment_confirmed", "Payment processed successfully");
    order.payment.transactionId = `txn_${Date.now()}`;
    await order.save();

    // Clear the cart after successful order
    cart.clearCart();
    await cart.save();

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/orders
 * @desc    Get current user's orders
 * @access  Private
 * 
 * Query: ?page=1&limit=10&status=shipped
 */
router.get("/", protectUser, async (req, res) => {
  try {
    // Build filter
    const filter = { user: req.user.id };

    if (req.query.status) {
      filter.status = req.query.status;
    }

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get orders
    const orders = await Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-adminNotes"); // Don't show admin notes to customers

    const total = await Order.countDocuments(filter);

    res.json({
      success: true,
      count: orders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/orders/:id
 * @desc    Get single order by ID
 * @access  Private
 */
router.get("/:id", protectUser, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Ensure user can only see their own orders (unless admin)
    if (order.user.toString() !== req.user.id && !req.user.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    res.json({
      success: true,
      order
    });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message
    });
  }
});

/**
 * @route   POST /api/orders/:id/cancel
 * @desc    Cancel an order
 * @access  Private
 * 
 * Body: { reason: "Changed my mind" }
 */
router.post("/:id/cancel", protectUser, async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Ensure user can only cancel their own orders
    if (order.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Access denied"
      });
    }

    if (!order.canBeCancelled) {
      return res.status(400).json({
        success: false,
        message: "Order cannot be cancelled at this stage"
      });
    }

    order.cancelOrder(reason || "Cancelled by customer", req.user.id);
    await order.save();

    res.json({
      success: true,
      message: "Order cancelled successfully",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error cancelling order",
      error: error.message
    });
  }
});

/**
 * ========================================
 * ADMIN ROUTES BELOW
 * ========================================
 */

/**
 * @route   GET /api/orders/admin/all
 * @desc    Get all orders (Admin only)
 * @access  Private/Admin
 * 
 * Query: ?page=1&limit=20&status=in_production&search=PC-2026
 */
router.get("/admin/all", protectAdmin, async (req, res) => {
  try {
    // Build filter
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.paymentStatus) {
      filter["payment.status"] = req.query.paymentStatus;
    }

    // Search by order number or customer email
    if (req.query.search) {
      filter.$or = [
        { orderNumber: new RegExp(req.query.search, "i") },
        { "customerInfo.email": new RegExp(req.query.search, "i") }
      ];
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) {
        filter.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        filter.createdAt.$lte = new Date(req.query.endDate);
      }
    }

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Get orders
    const orders = await Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments(filter);

    // Calculate statistics
    const stats = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$pricing.total" },
          averageOrderValue: { $avg: "$pricing.total" },
          totalOrders: { $sum: 1 }
        }
      }
    ]);

    res.json({
      success: true,
      count: orders.length,
      total,
      page,
      pages: Math.ceil(total / limit),
      orders,
      stats: stats[0] || { totalRevenue: 0, averageOrderValue: 0, totalOrders: 0 }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/orders/:id/status
 * @desc    Update order status (Admin only)
 * @access  Private/Admin
 * 
 * Body: { status: "shipped", note: "Shipped via FedEx", trackingNumber: "123456" }
 */
router.put("/:id/status", protectAdmin, async (req, res) => {
  try {
    const { status, note, trackingNumber, carrier } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        message: "Status is required"
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    order.updateStatus(status, note, req.user.id);

    // Update shipping info if provided
    if (trackingNumber) {
      order.shipping.trackingNumber = trackingNumber;
    }
    if (carrier) {
      order.shipping.carrier = carrier;
    }

    await order.save();

    res.json({
      success: true,
      message: "Order status updated",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message
    });
  }
});

/**
 * @route   PUT /api/orders/:id/admin-notes
 * @desc    Update admin notes (Admin only)
 * @access  Private/Admin
 * 
 * Body: { adminNotes: "Customer requested rush production" }
 */
router.put("/:id/admin-notes", protectAdmin, async (req, res) => {
  try {
    const { adminNotes } = req.body;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { adminNotes },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.json({
      success: true,
      message: "Admin notes updated",
      order
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error updating admin notes",
      error: error.message
    });
  }
});

/**
 * @route   GET /api/orders/admin/stats
 * @desc    Get order statistics (Admin only)
 * @access  Private/Admin
 */
router.get("/admin/stats", protectAdmin, async (req, res) => {
  try {
    // Overall statistics
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: "pending_payment" });
    const inProductionOrders = await Order.countDocuments({ status: "in_production" });
    const shippedOrders = await Order.countDocuments({ status: "shipped" });

    // Revenue statistics
    const revenueStats = await Order.aggregate([
      { $match: { "payment.status": "completed" } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$pricing.total" },
          averageOrderValue: { $avg: "$pricing.total" }
        }
      }
    ]);

    // Orders by status
    const ordersByStatus = await Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Recent orders (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentOrdersCount = await Order.countDocuments({
      createdAt: { $gte: thirtyDaysAgo }
    });

    res.json({
      success: true,
      stats: {
        total: totalOrders,
        pending: pendingOrders,
        inProduction: inProductionOrders,
        shipped: shippedOrders,
        recentOrders: recentOrdersCount,
        revenue: revenueStats[0] || { totalRevenue: 0, averageOrderValue: 0 },
        byStatus: ordersByStatus
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching statistics",
      error: error.message
    });
  }
});

export default router;