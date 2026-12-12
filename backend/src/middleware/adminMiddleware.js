const jwt = require("jsonwebtoken");

function adminMiddleware(req, res, next) {
  const authorization = req.get("Authorization");
  const tokenMatch =
    authorization && authorization.match(/^Bearer\s+(\S+)$/i);

  if (!tokenMatch) {
    return res.status(401).json({
      message: "Admin authentication token is required.",
    });
  }

  const secret = process.env.ADMIN_JWT_SECRET;

  if (!secret) {
    return res.status(500).json({
      message: "Admin authentication is not configured.",
    });
  }

  try {
    const decoded = jwt.verify(tokenMatch[1], secret, {
      issuer: "ipl-admin",
    });

    if (decoded.type !== "admin") {
      return res.status(403).json({
        message: "Admin access required.",
      });
    }

    req.admin = {
      email: decoded.email,
      role: "admin",
    };

    return next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired admin token.",
    });
  }
}

module.exports = adminMiddleware;