const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerDocs = require('./config/swagger');
const customerRoutes = require('./routes/customer.routes');
const providerRoutes = require('./routes/provider.routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// 1. Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Swagger Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// 3. Routes
app.use('/api/customer', customerRoutes);
app.use('/api/provider', providerRoutes);

// Root endpoint redirect or message
app.get('/', (req, res) => {
    res.json({ success: true, message: 'BidMaster API is running...' });
});

// 4. Handle 404 (Not Found)
app.use(notFound);

// 5. Global Error Handler (Must be last)
app.use(errorHandler);

module.exports = app;
