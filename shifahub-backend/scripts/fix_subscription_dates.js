
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Subscription from '../models/Subscription.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Store from '../models/Store.js';
import moment from 'moment';

dotenv.config();

const fixDates = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/shifahub_local');
        console.log('Connected to MongoDB');

        const now = new Date();

        // Find subscriptions that were created/activated recently but have very short durations (the bug)
        // Or just find subscriptions that are 'active' but expire within 2 days (unlikely for a new 15k payment)
        const subs = await Subscription.find({
            status: 'active',
            endDate: { $lt: moment().add(5, 'days').toDate() }
        }).populate('planId');

        console.log(`Found ${subs.length} suspicious subscriptions to fix.`);

        for (const sub of subs) {
            if (!sub.planId) continue;

            // If it's a monthly plan and expires too soon, push it by 30 days
            const newEndDate = moment(sub.startDate).add(1, 'month').toDate();

            console.log(`Fixing sub for store ${sub.storeId}: ${sub.endDate} -> ${newEndDate}`);

            sub.endDate = newEndDate;
            sub.nextPaymentDate = newEndDate;
            await sub.save();

            // Sync with store
            await Store.findByIdAndUpdate(sub.storeId, {
                subscriptionExpiryDate: newEndDate,
                subscriptionStatus: 'active',
                isBlocked: false
            });
        }

        console.log('✅ All fixes applied!');
        process.exit();
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

fixDates();
