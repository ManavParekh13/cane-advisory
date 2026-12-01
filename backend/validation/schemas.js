const { z } = require('zod');
const User = require('../models/User');
const Farm = require('../models/Farm');
const Plot = require('../models/Plot');

// Enum values come from the Mongoose models so the two never drift apart.
const enumOf = (model, path) => model.schema.path(path).enumValues;

const requiredText = (label, max = 100) =>
  z
    .string({ error: (iss) => (iss.input === undefined ? `${label} is required` : `${label} must be text`) })
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be at most ${max} characters`);

const optionalText = (label, max = 200) =>
  z.string({ error: `${label} must be text` }).trim().max(max, `${label} must be at most ${max} characters`).optional();

const positiveNumber = (label) =>
  z
    .number({ error: (iss) => (iss.input === undefined ? `${label} is required` : `${label} must be a number`) })
    .min(0.1, `${label} must be at least 0.1`)
    .max(100000, `${label} is too large`);

const oneOf = (label, values) =>
  z.enum(values, { error: `${label} must be one of: ${values.join(', ')}` });

const objectId = (label) =>
  z
    .string({ error: (iss) => (iss.input === undefined ? `${label} is required` : `${label} must be a valid id`) })
    .regex(/^[0-9a-fA-F]{24}$/, `${label} must be a valid id`);

// ---- Auth ----

const register = z.object({
  name: requiredText('Name'),
  email: z
    .string({ error: (iss) => (iss.input === undefined ? 'Email is required' : 'Email must be text') })
    .trim()
    .toLowerCase()
    .pipe(z.email('Please provide a valid email')),
  password: z
    .string({ error: (iss) => (iss.input === undefined ? 'Password is required' : 'Password must be text') })
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be at most 128 characters'),
  phone: optionalText('Phone', 20),
  // Public sign-up can only create farmers. Admins/agronomists are created by seed or an admin.
  role: z.literal('farmer', { error: 'Only farmer accounts can be created by sign-up' }).optional(),
  preferredLanguage: oneOf('Preferred language', enumOf(User, 'preferredLanguage')).optional(),
  location: optionalText('Location')
});

const login = z.object({
  email: z.string({ error: 'Please provide both email and password' }).trim().min(1, 'Please provide both email and password'),
  password: z.string({ error: 'Please provide both email and password' }).min(1, 'Please provide both email and password')
});

// ---- Farms ----

const farmFields = {
  farmName: requiredText('Farm name'),
  location: requiredText('Location', 200),
  totalArea: positiveNumber('Total area'),
  soilType: oneOf('Soil type', enumOf(Farm, 'soilType')).optional()
};

const createFarm = z.object(farmFields);
const updateFarm = z.object(farmFields).partial();

// ---- Plots ----

const plotFields = {
  farmId: objectId('Farm'),
  plotName: requiredText('Plot name'),
  area: positiveNumber('Area'),
  crop: optionalText('Crop', 50),
  cropVariety: oneOf('Crop variety', enumOf(Plot, 'cropVariety')).optional(),
  cropStage: oneOf('Crop stage', enumOf(Plot, 'cropStage')).optional(),
  latitude: z.number({ error: 'Latitude must be a number' }).min(-90, 'Latitude must be between -90 and 90').max(90, 'Latitude must be between -90 and 90').optional(),
  longitude: z.number({ error: 'Longitude must be a number' }).min(-180, 'Longitude must be between -180 and 180').max(180, 'Longitude must be between -180 and 180').optional(),
  boundary: z.array(z.tuple([z.number(), z.number()]), { error: 'Boundary must be a list of [lat, lng] pairs' }).max(500).optional(),
  soilType: optionalText('Soil type', 100),
  plantingDate: z.coerce.date({ error: 'Planting date must be a valid date' }).optional(),
  status: oneOf('Status', enumOf(Plot, 'status')).optional()
};

const createPlot = z.object(plotFields);
const updatePlot = z.object(plotFields).partial();

// ---- Recommendations ----

const language = oneOf('Language', enumOf(User, 'preferredLanguage'));

const generateRecommendation = z.object({
  plotId: objectId('Plot'),
  language: language.optional()
});

// ---- Assistant ----

const chat = z.object({
  message: requiredText('Message', 1000),
  language: language.optional(),
  plotId: objectId('Plot').optional()
});

module.exports = {
  register,
  login,
  createFarm,
  updateFarm,
  createPlot,
  updatePlot,
  generateRecommendation,
  chat
};
