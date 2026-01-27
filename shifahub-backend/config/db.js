// config/db.js
import mongoose from 'mongoose';

const connectDB = async (retryCount = 5) => {
  const mongoOptions = {
    connectTimeoutMS: 30000,
    socketTimeoutMS: 45000,
  };

  const MONGO_URI = process.env.MONGO_URI;
  const LOCAL_URI = 'mongodb://localhost:27017/shifahub_local';

  for (let i = 0; i < retryCount; i++) {
    try {
      console.log(`🔌 Attempting DB Connection (Attempt ${i + 1}/${retryCount})...`);
      await mongoose.connect(MONGO_URI, mongoOptions);
      console.log('✅ MongoDB Atlas Connected Successfully');
      return;
    } catch (err) {
      console.error(`⚠️ Atlas Connection Attempt ${i + 1} Failed:`, err.message);

      if (i === retryCount - 1) {
        if (process.env.NODE_ENV === 'development') {
          console.log('🔄 All Atlas attempts failed. Falling back to LOCAL MongoDB...');
          try {
            await mongoose.connect(LOCAL_URI, mongoOptions);
            console.log('✅ Local MongoDB Connected (Dev Fallback)');
            return;
          } catch (localErr) {
            console.error('❌ Local DB Fallback Also Failed:', localErr.message);
          }
        }
        console.error('🔴 Critical DB Error: System cannot start without database.');
        process.exit(1);
      }

      // Wait before next retry with exponential backoff
      const waitTime = Math.min(1000 * Math.pow(2, i), 10000);
      console.log(`⏱️ Waiting ${waitTime}ms before next retry...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
};

export default connectDB;