import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'hostel-mgmt-jwt-secret-2024-change-in-production';

/**
 * Express middleware that verifies the JWT token from the Authorization header.
 * Attaches decoded admin payload to req.admin on success.
 */
export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
}

/**
 * Middleware to restrict access to specific roles.
 * Must be used AFTER `authenticate` middleware.
 * @param {string[]} allowedRoles Array of roles (e.g. ['Owner', 'Manager'])
 */
export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.admin || !req.admin.role) {
      return res.status(403).json({ success: false, message: 'Access denied. Role not found.' });
    }
    
    // Owner has access to everything
    if (req.admin.role === 'Owner') {
      return next();
    }

    if (allowedRoles.includes(req.admin.role)) {
      return next();
    }

    return res.status(403).json({ success: false, message: `Access denied for role: ${req.admin.role}` });
  };
}

export { JWT_SECRET };
