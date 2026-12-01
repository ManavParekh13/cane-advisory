// Validates req.body against a zod schema. On success, req.body is replaced with the
// parsed data, so unknown fields (e.g. farmerId on a farm update) are dropped and
// cannot be mass-assigned. On failure, responds 400 with per-field errors.
const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message
    }));
    return res.status(400).json({
      success: false,
      message: errors.map((e) => e.message).join(', '),
      errors
    });
  }
  req.body = result.data;
  next();
};

module.exports = { validateBody };
