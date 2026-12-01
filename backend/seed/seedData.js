const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load environment variables if run directly
dotenv.config();

const User = require('../models/User');
const Farm = require('../models/Farm');
const Plot = require('../models/Plot');
const Sensor = require('../models/Sensor');
const Weather = require('../models/Weather');
const Irrigation = require('../models/Irrigation');
const AIRecommendation = require('../models/Recommendation');
const Alert = require('../models/Alert');
const ChatMessage = require('../models/ChatMessage');

const seedData = async (isCli = true) => {
  try {
    console.log('[Seeder] Clearing old collections...');
    await User.deleteMany({});
    await Farm.deleteMany({});
    await Plot.deleteMany({});
    await Sensor.deleteMany({});
    await Weather.deleteMany({});
    await Irrigation.deleteMany({});
    await AIRecommendation.deleteMany({});
    await Alert.deleteMany({});
    await ChatMessage.deleteMany({});

    console.log('[Seeder] Creating Demo Users...');
    const adminPassword = 'Admin@123';
    const farmerPassword = 'Farmer@123';

    const users = await User.create([
      {
        name: 'Dr. Sanjay Kulkarni (Chief Agronomist)',
        email: 'admin@example.com',
        phone: '+91 98220 11223',
        password: adminPassword,
        role: 'admin',
        preferredLanguage: 'en',
        location: 'Pune Regional Agricultural Center, Maharashtra'
      },
      {
        name: 'Dr. Meena Patil (Agronomy Advisor)',
        email: 'agronomist@example.com',
        phone: '+91 98220 44556',
        password: adminPassword,
        role: 'agronomist',
        preferredLanguage: 'mr',
        location: 'Vasantdada Sugar Institute, Pune'
      },
      {
        name: 'Ramesh Patil (Lead Farmer)',
        email: 'farmer@example.com',
        phone: '+91 98450 12345',
        password: farmerPassword,
        role: 'farmer',
        preferredLanguage: 'en',
        location: 'Kolhapur Sugarcane Valley, Maharashtra'
      },
      {
        name: 'Suresh Gaikwad',
        email: 'suresh@example.com',
        phone: '+91 98450 23456',
        password: farmerPassword,
        role: 'farmer',
        preferredLanguage: 'mr',
        location: 'Sangli Krishna Basin, Maharashtra'
      },
      {
        name: 'Anita Deshmukh',
        email: 'anita@example.com',
        phone: '+91 98450 34567',
        password: farmerPassword,
        role: 'farmer',
        preferredLanguage: 'hi',
        location: 'Pune Haveli Taluka, Maharashtra'
      },
      {
        name: 'Rajesh Hegde',
        email: 'rajesh@example.com',
        phone: '+91 98450 45678',
        password: farmerPassword,
        role: 'farmer',
        preferredLanguage: 'kn',
        location: 'Belagavi Ghataprabha Belt, Karnataka'
      },
      {
        name: 'Virendra Singh',
        email: 'virendra@example.com',
        phone: '+91 98450 56789',
        password: farmerPassword,
        role: 'farmer',
        preferredLanguage: 'hi',
        location: 'Meerut Cane Valley, Uttar Pradesh'
      }
    ]);

    const adminUser = users[0];
    const leadFarmer = users[2];
    const farmerSuresh = users[3];
    const farmerAnita = users[4];
    const farmerRajesh = users[5];
    const farmerVirendra = users[6];

    console.log('[Seeder] Creating 8 Farms across Sugarcane Belts...');
    const farms = await Farm.create([
      {
        farmerId: leadFarmer._id,
        farmName: 'Panchaganga Green Agro Farm',
        location: 'Shirol, Kolhapur, Maharashtra',
        totalArea: 12.5,
        soilType: 'Black Soil (Clay Loam)'
      },
      {
        farmerId: leadFarmer._id,
        farmName: 'Radhanagari Riverside Plantation',
        location: 'Radhanagari, Kolhapur, Maharashtra',
        totalArea: 8.0,
        soilType: 'Alluvial Soil'
      },
      {
        farmerId: farmerSuresh._id,
        farmName: 'Krishna Valley Cane Estate',
        location: 'Miraj, Sangli, Maharashtra',
        totalArea: 15.0,
        soilType: 'Black Soil (Clay Loam)'
      },
      {
        farmerId: farmerSuresh._id,
        farmName: 'Tasgaon Drip Plantation',
        location: 'Tasgaon, Sangli, Maharashtra',
        totalArea: 6.5,
        soilType: 'Red Loam'
      },
      {
        farmerId: farmerAnita._id,
        farmName: 'Mutha Valley Sugarcane Fields',
        location: 'Daund, Pune, Maharashtra',
        totalArea: 9.0,
        soilType: 'Loamy'
      },
      {
        farmerId: farmerRajesh._id,
        farmName: 'Ghataprabha Organic Cane Estate',
        location: 'Athani, Belagavi, Karnataka',
        totalArea: 14.0,
        soilType: 'Black Soil (Clay Loam)'
      },
      {
        farmerId: farmerRajesh._id,
        farmName: 'Malaprabha High-Tech Farm',
        location: 'Gokak, Belagavi, Karnataka',
        totalArea: 7.5,
        soilType: 'Sandy Loam'
      },
      {
        farmerId: farmerVirendra._id,
        farmName: 'Ganga-Yamuna Doab Sugarfield',
        location: 'Daurala, Meerut, Uttar Pradesh',
        totalArea: 18.0,
        soilType: 'Alluvial Soil'
      }
    ]);

    console.log('[Seeder] Creating 15 Plots with GPS coordinates & boundaries...');
    const plotDefinitions = [
      // Lead Farmer Plots (Kolhapur)
      {
        farmId: farms[0]._id,
        plotName: 'Plot A-101 (River Edge)',
        area: 2.8,
        crop: 'Sugarcane',
        cropVariety: 'Co 86032 (Nira)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 16.7128,
        longitude: 74.3214,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Irrigation Required'
      },
      {
        farmId: farms[0]._id,
        plotName: 'Plot A-102 (Drip Sector North)',
        area: 3.2,
        crop: 'Sugarcane',
        cropVariety: 'CoM 0265 (Phule 265)',
        cropStage: 'Tillering (35-100d)',
        latitude: 16.7145,
        longitude: 74.3235,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Healthy'
      },
      {
        farmId: farms[0]._id,
        plotName: 'Plot A-103 (Canal Front)',
        area: 2.5,
        crop: 'Sugarcane',
        cropVariety: 'Co 0238 (Karan 4)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 16.7160,
        longitude: 74.3260,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Water Stress'
      },
      {
        farmId: farms[1]._id,
        plotName: 'Plot B-201 (Lower Terrace)',
        area: 4.0,
        crop: 'Sugarcane',
        cropVariety: 'Co 86032 (Nira)',
        cropStage: 'Maturation (270-360d)',
        latitude: 16.6950,
        longitude: 74.3100,
        soilType: 'Alluvial Soil',
        status: 'Healthy'
      },
      {
        farmId: farms[1]._id,
        plotName: 'Plot B-202 (Upper Terrace)',
        area: 4.0,
        crop: 'Sugarcane',
        cropVariety: 'VSI 434',
        cropStage: 'Germination (0-35d)',
        latitude: 16.6980,
        longitude: 74.3140,
        soilType: 'Alluvial Soil',
        status: 'Recently Irrigated'
      },
      // Suresh Plots (Sangli)
      {
        farmId: farms[2]._id,
        plotName: 'Plot S-1 (Krishna Front)',
        area: 5.0,
        crop: 'Sugarcane',
        cropVariety: 'CoM 0265 (Phule 265)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 16.8524,
        longitude: 74.5815,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Healthy'
      },
      {
        farmId: farms[2]._id,
        plotName: 'Plot S-2 (Central Drip)',
        area: 4.5,
        crop: 'Sugarcane',
        cropVariety: 'Co 86032 (Nira)',
        cropStage: 'Tillering (35-100d)',
        latitude: 16.8550,
        longitude: 74.5840,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Irrigation Required'
      },
      {
        farmId: farms[3]._id,
        plotName: 'Plot S-3 (Tasgaon East)',
        area: 3.5,
        crop: 'Sugarcane',
        cropVariety: 'Co 92005',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 17.0340,
        longitude: 74.6020,
        soilType: 'Red Loam',
        status: 'Water Stress'
      },
      // Anita Plots (Pune)
      {
        farmId: farms[4]._id,
        plotName: 'Plot P-101 (Daund North)',
        area: 4.2,
        crop: 'Sugarcane',
        cropVariety: 'Co 86032 (Nira)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 18.4650,
        longitude: 74.5820,
        soilType: 'Loamy',
        status: 'Healthy'
      },
      {
        farmId: farms[4]._id,
        plotName: 'Plot P-102 (Daund South)',
        area: 4.8,
        crop: 'Sugarcane',
        cropVariety: 'CoM 0265 (Phule 265)',
        cropStage: 'Maturation (270-360d)',
        latitude: 18.4680,
        longitude: 74.5860,
        soilType: 'Loamy',
        status: 'Recently Irrigated'
      },
      // Rajesh Plots (Belagavi)
      {
        farmId: farms[5]._id,
        plotName: 'Plot K-1 (Athani East)',
        area: 4.5,
        crop: 'Sugarcane',
        cropVariety: 'Co 86032 (Nira)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 16.7320,
        longitude: 75.0620,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Irrigation Required'
      },
      {
        farmId: farms[5]._id,
        plotName: 'Plot K-2 (Athani West)',
        area: 5.0,
        crop: 'Sugarcane',
        cropVariety: 'Co 8021',
        cropStage: 'Tillering (35-100d)',
        latitude: 16.7350,
        longitude: 75.0660,
        soilType: 'Black Soil (Clay Loam)',
        status: 'Healthy'
      },
      {
        farmId: farms[6]._id,
        plotName: 'Plot K-3 (Gokak Falls)',
        area: 3.8,
        crop: 'Sugarcane',
        cropVariety: 'Co 0238 (Karan 4)',
        cropStage: 'Germination (0-35d)',
        latitude: 16.1680,
        longitude: 74.8210,
        soilType: 'Sandy Loam',
        status: 'Water Stress'
      },
      // Virendra Plots (Meerut)
      {
        farmId: farms[7]._id,
        plotName: 'Plot UP-1 (Daurala High Sugar)',
        area: 6.0,
        crop: 'Sugarcane',
        cropVariety: 'Co 0238 (Karan 4)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 29.1120,
        longitude: 77.7120,
        soilType: 'Alluvial Soil',
        status: 'Healthy'
      },
      {
        farmId: farms[7]._id,
        plotName: 'Plot UP-2 (Daurala East)',
        area: 5.5,
        crop: 'Sugarcane',
        cropVariety: 'Co 0238 (Karan 4)',
        cropStage: 'Grand Growth (100-270d)',
        latitude: 29.1150,
        longitude: 77.7180,
        soilType: 'Alluvial Soil',
        status: 'Irrigation Required'
      }
    ];

    const plots = await Plot.create(plotDefinitions);

    console.log('[Seeder] Generating 7-day Historical IoT Sensor Telemetry for all plots...');
    const sensorDocs = [];
    const now = Date.now();

    for (const plot of plots) {
      // Baseline moisture according to plot status
      let baseMoisture = 38;
      if (plot.status === 'Water Stress') baseMoisture = 22;
      if (plot.status === 'Irrigation Required') baseMoisture = 28;
      if (plot.status === 'Recently Irrigated') baseMoisture = 52;

      // 7 days historical data, 4 samples per day = 28 points
      for (let day = 6; day >= 0; day--) {
        for (let hour of [6, 12, 18, 22]) {
          const pointTime = new Date(now - (day * 24 * 60 * 60 * 1000) + (hour * 3600 * 1000));
          
          // Fluctuation
          const dayFactor = Math.sin(day) * 2;
          const tempHourFactor = hour === 12 ? 6 : (hour === 6 ? -3 : 0);
          
          const moistureVal = Number(Math.max(16, Math.min(62, baseMoisture + dayFactor + (Math.random() * 2 - 1))).toFixed(1));
          const tempVal = Number((28 + tempHourFactor + (Math.random() * 2)).toFixed(1));
          const humidityVal = Number((68 - tempHourFactor * 2 + (Math.random() * 5)).toFixed(1));
          const soilTempVal = Number((23 + (tempHourFactor * 0.4) + (Math.random() * 1.5)).toFixed(1));

          sensorDocs.push(
            { plotId: plot._id, sensorType: 'Soil Moisture', value: moistureVal, unit: '%', timestamp: pointTime, batteryLevel: 94 },
            { plotId: plot._id, sensorType: 'Temperature', value: tempVal, unit: '°C', timestamp: pointTime, batteryLevel: 94 },
            { plotId: plot._id, sensorType: 'Humidity', value: humidityVal, unit: '%', timestamp: pointTime, batteryLevel: 94 },
            { plotId: plot._id, sensorType: 'Soil Temperature', value: soilTempVal, unit: '°C', timestamp: pointTime, batteryLevel: 94 }
          );
        }
      }
    }
    await Sensor.insertMany(sensorDocs);

    console.log('[Seeder] Creating 7-day Weather Forecast Records...');
    const weatherList = [];
    const locations = ['Kolhapur, Maharashtra', 'Sangli, Maharashtra', 'Pune, Maharashtra', 'Belagavi, Karnataka', 'Meerut, Uttar Pradesh'];
    const weatherConditions = ['Sunny', 'Partly Cloudy', 'Partly Cloudy', 'Light Rain', 'Clear', 'Partly Cloudy', 'Sunny'];
    const baseRainProbs = [15, 20, 35, 75, 20, 10, 5];

    for (const loc of locations) {
      for (let i = 0; i < 7; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        weatherList.push({
          location: loc,
          date: d,
          temperature: 29 + (i % 4),
          humidity: 58 + (i * 3) % 25,
          rainProbability: baseRainProbs[i],
          rainfall: baseRainProbs[i] > 50 ? 18.2 : (baseRainProbs[i] > 30 ? 3.5 : 0),
          windSpeed: 12 + (i % 5),
          condition: weatherConditions[i],
          evapotranspiration: Number((4.6 + (i % 3) * 0.4).toFixed(1))
        });
      }
    }
    await Weather.insertMany(weatherList);

    console.log('[Seeder] Creating Irrigation History and Schedules...');
    const pastIrrigation1 = await Irrigation.create({
      plotId: plots[0]._id,
      scheduledDate: new Date(now - 4 * 24 * 60 * 60 * 1000),
      startTime: '06:00 AM',
      duration: 2.5,
      waterQuantity: 5600,
      status: 'Completed',
      source: 'AI Recommendation',
      notes: 'Completed morning drip run. Soil responded well.'
    });

    const pastIrrigation2 = await Irrigation.create({
      plotId: plots[1]._id,
      scheduledDate: new Date(now - 2 * 24 * 60 * 60 * 1000),
      startTime: '06:30 AM',
      duration: 3.0,
      waterQuantity: 6800,
      status: 'Completed',
      source: 'AI Recommendation',
      notes: 'Full tillering stage moisture maintenance.'
    });

    const scheduledIrrigation1 = await Irrigation.create({
      plotId: plots[0]._id,
      scheduledDate: new Date(now + 1 * 24 * 60 * 60 * 1000),
      startTime: '06:00 AM',
      duration: 2.5,
      waterQuantity: 5800,
      status: 'Scheduled',
      source: 'AI Recommendation',
      notes: 'Scheduled to replenish root zone moisture.'
    });

    const scheduledIrrigation2 = await Irrigation.create({
      plotId: plots[2]._id,
      scheduledDate: new Date(now + 12 * 60 * 60 * 1000),
      startTime: '05:30 PM',
      duration: 3.2,
      waterQuantity: 6400,
      status: 'Scheduled',
      source: 'Agronomist Advisory',
      notes: 'Urgent schedule due to critical moisture deficit.'
    });

    console.log('[Seeder] Creating AI Irrigation Recommendations...');
    await AIRecommendation.create([
      {
        plotId: plots[0]._id,
        recommendedDate: new Date(now + 1 * 24 * 60 * 60 * 1000),
        recommendedTime: '06:00 AM',
        duration: 2.5,
        waterRequirement: 5800,
        soilMoisture: 27.5,
        rainProbability: 15,
        waterStressProbability: 68,
        yieldLossRisk: 'Moderate',
        urgency: 'High',
        actionTitle: 'Irrigate Tomorrow Morning (06:00 AM)',
        reason: 'Soil moisture is at 27.5%, declining below the optimal threshold for Grand Growth stage. Early morning irrigation avoids peak solar evaporation losses.',
        factors: [
          'Soil moisture deficit of 20.5% vs 48% field capacity',
          'Sugarcane in Grand Growth stage (high vegetative demand, Kc=1.25)',
          'Low rainfall probability (15%) within next 48 hours'
        ],
        status: 'Pending'
      },
      {
        plotId: plots[2]._id,
        recommendedDate: new Date(now + 6 * 60 * 60 * 1000),
        recommendedTime: '05:30 PM',
        duration: 3.2,
        waterRequirement: 6400,
        soilMoisture: 21.8,
        rainProbability: 10,
        waterStressProbability: 88,
        yieldLossRisk: 'High',
        urgency: 'Immediate',
        actionTitle: 'Critical Deficit – Irrigate Today Evening',
        reason: 'Critical water stress detected on Canal Front plot. Permanent wilting threshold approaching.',
        factors: [
          'Soil moisture (21.8%) near permanent wilting point',
          'High ambient temperature (33.5°C) increasing ET0 to 5.4 mm/day',
          'Stalk elongation at risk of stunting without prompt irrigation'
        ],
        status: 'Accepted',
        appliedIrrigationId: scheduledIrrigation2._id
      },
      {
        plotId: plots[3]._id,
        recommendedDate: new Date(now + 3 * 24 * 60 * 60 * 1000),
        recommendedTime: '06:00 AM',
        duration: 0,
        waterRequirement: 0,
        soilMoisture: 49.0,
        rainProbability: 25,
        waterStressProbability: 8,
        yieldLossRisk: 'Very Low',
        urgency: 'Not Required',
        actionTitle: 'Optimal Moisture – No Irrigation Needed',
        reason: 'Current soil moisture level (49%) is optimal for sugarcane Maturation stage. Controlled deficit promotes sucrose accumulation in stalks.',
        factors: [
          'Soil moisture at 49% meets target field capacity',
          'Ripening stage benefits from restricted moisture'
        ],
        status: 'Completed'
      }
    ]);

    console.log('[Seeder] Creating Agronomic Alerts...');
    await Alert.create([
      {
        userId: leadFarmer._id,
        plotId: plots[2]._id,
        type: 'danger',
        title: '🔴 Critical Soil Moisture Alert',
        message: 'Plot A-103 (Canal Front) has dropped to 21.8% moisture. Immediate irrigation advisory generated.',
        severity: 'Critical',
        isRead: false
      },
      {
        userId: leadFarmer._id,
        plotId: plots[0]._id,
        type: 'warning',
        title: '🟡 New AI Recommendation Ready',
        message: 'Advisory for Plot A-101: Recommended irrigation tomorrow at 06:00 AM for 2.5 hours (5,800 L).',
        severity: 'High',
        isRead: false
      },
      {
        userId: null, // broadcast to all
        type: 'info',
        title: '🌧️ Weather Advisory: Light Showers Expected',
        message: 'Regional agro-meteorology forecast indicates light showers in 72 hours across Western Maharashtra.',
        severity: 'Medium',
        isRead: false
      },
      {
        userId: leadFarmer._id,
        plotId: plots[1]._id,
        type: 'success',
        title: '🟢 Irrigation Cycle Completed',
        message: 'Plot A-102 received 6,800 L via scheduled drip irrigation. Telemetry confirms moisture recovery to 52%.',
        severity: 'Low',
        isRead: true
      }
    ]);

    console.log('[Seeder] Creating Initial Sample Chat Messages...');
    await ChatMessage.create([
      {
        userId: leadFarmer._id,
        plotId: plots[0]._id,
        message: 'Should I irrigate today?',
        response: 'Based on telemetry from Plot A-101 (27.5% moisture), irrigation is not urgent today, but is strongly recommended tomorrow at 06:00 AM for 2.5 hours.',
        language: 'en'
      }
    ]);

    console.log('----------------------------------------------------');
    console.log('✅ Cane Advisory Database Seeding Completed Successfully!');
    console.log('----------------------------------------------------');
    console.log('Demo Login Credentials:');
    console.log('Farmer Account:');
    console.log('  Email:    farmer@example.com');
    console.log('  Password: Farmer@123');
    console.log('Admin Account:');
    console.log('  Email:    admin@example.com');
    console.log('  Password: Admin@123');
    console.log('----------------------------------------------------');

    if (isCli) {
      process.exit(0);
    }
  } catch (err) {
    console.error('[Seeder Error]', err);
    if (isCli) process.exit(1);
  }
};

// If executed directly from command line: node seed/seedData.js
if (require.main === module) {
  const connectDB = require('../config/db');
  connectDB().then(() => {
    seedData(true);
  });
}

module.exports = { seedData };
