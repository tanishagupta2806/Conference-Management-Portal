const mongoose = require('mongoose');
require('dotenv').config();
const Conference = require('./models/Conference');
mongoose.connect(process.env.MONGO_URI).then(async () => {
    const conf = await Conference.findOne({ shortName: 'TC26' });
    console.log(conf._id.toString());
    process.exit(0);
});
