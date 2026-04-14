/**
 * Role-Based Access Control middleware factory.
 * Usage: authorize('Super Admin', 'Admin')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user.role}' is not authorized to perform this action.`,
      });
    }
    next();
  };
};

/**
 * Checks if the user is an Admin or higher.
 * Used for project/task management operations.
 */
const isAdminOrAbove = authorize('Super Admin', 'Admin', 'Manager');

/**
 * Check if requesting user is same as target user, OR is an admin.
 * Used for self-update operations.
 */
const isSelfOrAdmin = (req, res, next) => {
  const targetId = req.params.id;
  const currentUserId = req.user._id.toString();
  const role = req.user.role;

  if (role === 'Super Admin' || role === 'Admin' || currentUserId === targetId) {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'You can only update your own profile.',
  });
};

module.exports = { authorize, isAdminOrAbove, isSelfOrAdmin };
