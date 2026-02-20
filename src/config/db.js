const mongoose = require('mongoose');
const dotenv = require('dotenv');
const dns = require('dns');

dotenv.config();

// Set DNS servers to resolve SRV records properly in some environments
dns.setServers(['8.8.8.8', '8.8.4.4']);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      family: 4,
    });
    console.log('✔ MongoDB Connected Successfully');
  } catch (error) {
    console.error(`✘ MongoDB Connection Error: ${error.message}`);
    if (error.name === 'MongooseServerSelectionError') {
      console.error('Tip: Check if your IP is whitelisted in MongoDB Atlas.');
    }
  }
};

module.exports = connectDB;
