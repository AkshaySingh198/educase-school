require('dotenv').config();
const express = require('express');
const { z } = require('zod');
const db = require('./db');

const app = express();
app.use(express.json());

// Zod schema for validating the addSchool payload
const schoolSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  address: z.string().min(1, 'Address is required'),
  latitude: z.number({ required_error: 'Latitude is required', invalid_type_error: 'Latitude must be a number' })
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z.number({ required_error: 'Longitude is required', invalid_type_error: 'Longitude must be a number' })
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
});

// Add School API
app.post('/addSchool', async (req, res) => {
  try {
    // Validate request body
    const validatedData = schoolSchema.parse(req.body);
    const { name, address, latitude, longitude } = validatedData;
    
    // Insert into database
    const query = 'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)';
    const [result] = await db.execute(query, [name, address, latitude, longitude]);
    
    res.status(201).json({
      message: 'School added successfully',
      schoolId: result.insertId
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        message: 'Validation error',
        errors: error.errors.map(err => ({ field: err.path.join('.'), message: err.message }))
      });
    }
    console.error('Error adding school:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// List Schools API
app.get('/listSchools', async (req, res) => {
  try {
    // Extract query parameters
    const lat = parseFloat(req.query.userLat);
    const lng = parseFloat(req.query.userLng);

    // Basic validation for query parameters
    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ message: 'Invalid or missing userLat / userLng query parameters.' });
    }

    // Haversine formula directly in SQL to compute geographic distance dynamically
    const query = `
      SELECT *, 
        ( 6371 * acos( 
            cos( radians(?) ) 
            * cos( radians( latitude ) ) 
            * cos( radians( longitude ) - radians(?) ) 
            + sin( radians(?) ) 
            * sin( radians( latitude ) ) 
          )
        ) AS distance 
      FROM schools 
      ORDER BY distance ASC
    `;

    // Execute query with user lat/lng parameters for the distance formula
    // Parameters map to: userLat, userLng, userLat
    const [rows] = await db.query(query, [lat, lng, lat]);
    
    res.status(200).json({
      message: 'Schools retrieved successfully',
      count: rows.length,
      data: rows
    });

  } catch (error) {
    console.error('Error retrieving schools:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
