/**
 * Joi schema validation middleware factory.
 * Usage: router.post('/', validate(schema), controller)
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: true,
    });

    if (error) {
      const message = error.details.map(d => d.message.replace(/["]/g, '')).join(', ');
      return res.status(400).json({ success: false, message });
    }

    req[property] = value;
    next();
  };
};

module.exports = validate;
