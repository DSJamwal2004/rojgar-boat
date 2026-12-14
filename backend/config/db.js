const mongoose = require("mongoose");

async function connectDB(url) {
  mongoose.set("strictQuery", true);
  await mongoose.connect(url);
  // Do not log the host: it may reveal infrastructure details.
  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
  return mongoose.connection;
}

module.exports = connectDB;
