const Joi = require('joi');

const validate = (schema) => (req, res, next) => {
  const toValidate = {
    body: req.body,
    query: req.query,
    params: req.params,
  };

  const { error, value } = schema.validate(toValidate, { abortEarly: false, stripUnknown: true });
  if (error) {
    const details = error.details.map(d => d.message.replace(/"/g, ''));
    return res.status(400).json({ error: 'Validation failed', details });
  }

  req.body = value.body || req.body;
  req.query = value.query || req.query;
  req.params = value.params || req.params;
  next();
};

module.exports = { validate };


