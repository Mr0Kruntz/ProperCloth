import jwt from "jsonwebtoken";

/**
 * Middleware to protect admin-only routes
 * Checks if user has valid token AND is an admin
 * 
 * Usage: router.post("/", protectAdmin, async(req,res)=>{ ... })
 */
export const protectAdmin = (req, res, next) => {
  try {
    // 1. Extract token from Authorization header
    // Expected format: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No token provided. Please login first."
      });
    }

    // Split "Bearer token" and get the token part
    const token = authHeader.split(" ")[1];

    // 2. Verify token is valid and not expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // decoded contains: { id: "user_id", isAdmin: true/false }
    
    // 3. Check if user is admin
    if (!decoded.isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin privileges required."
      });
    }

    // 4. Attach user info to request object for use in route handler
    req.user = decoded;
    
    // 5. Continue to next middleware/route handler
    next();

  } catch (error) {
    // Handle specific JWT errors
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token. Please login again."
      });
    }
    
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please login again."
      });
    }

    // Handle any other errors
    return res.status(500).json({
      success: false,
      message: "Authorization error",
      error: error.message
    });
  }
};

/**
 * Middleware to protect routes for any authenticated user (not just admin)
 * Use this for routes like "view my profile", "update my info"
 */
export const protectUser = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No token provided. Please login first."
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Attach user info to request
    req.user = decoded;
    
    next();

  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid token. Please login again."
      });
    }
    
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired. Please login again."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Authorization error",
      error: error.message
    });
  }
};