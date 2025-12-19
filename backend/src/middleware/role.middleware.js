module.exports = function requireRole(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((role) => String(role).toLowerCase());

  return (req, res, next) => {
    const userRole = req.user?.role ? String(req.user.role).toLowerCase() : null;
    if (!userRole || !normalizedAllowed.includes(userRole)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    next();
  };
};
