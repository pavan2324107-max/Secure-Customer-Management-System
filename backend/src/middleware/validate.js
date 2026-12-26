const AppError = require('../utils/AppError');

// Validates req.body / req.query / req.params against Zod schemas
function validate(schemas = {}) {
  return (req, _res, next) => {
    const details = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (details.length > 0) {
      return next(new AppError(400, 'VALIDATION_ERROR', 'Request validation failed', details));
    }
    return next();
  };
}

module.exports = validate;
