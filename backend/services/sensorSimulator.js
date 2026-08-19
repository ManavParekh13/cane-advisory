const Sensor = require('../models/Sensor');
const Plot = require('../models/Plot');

let simulationInterval = null;

const simulateNewReadings = async () => {
  try {
    const plots = await Plot.find({});
    if (!plots || plots.length === 0) return;

    const sensorTypes = [
      { name: 'Soil Moisture', unit: '%', min: 18, max: 62 },
      { name: 'Temperature', unit: '°C', min: 24, max: 37 },
      { name: 'Humidity', unit: '%', min: 45, max: 88 },
      { name: 'Soil Temperature', unit: '°C', min: 20, max: 31 }
    ];

    for (const plot of plots) {
      // Find latest soil moisture to create realistic continuous drift
      const latestMoisture = await Sensor.findOne({
        plotId: plot._id,
        sensorType: 'Soil Moisture'
      }).sort({ timestamp: -1 });

      let baseMoisture = latestMoisture ? latestMoisture.value : 34;
      
      // Moisture naturally drops slightly over time (0.5% - 2%) unless recently irrigated
      let moistureDelta = (Math.random() * 2 - 1.2); 
      let newMoisture = Math.min(65, Math.max(16, Number((baseMoisture + moistureDelta).toFixed(1))));

      // Create new sensor entries
      for (const st of sensorTypes) {
        let val;
        if (st.name === 'Soil Moisture') {
          val = newMoisture;
        } else if (st.name === 'Temperature') {
          val = Number((28 + Math.random() * 8).toFixed(1));
        } else if (st.name === 'Humidity') {
          val = Number((55 + Math.random() * 25).toFixed(1));
        } else {
          val = Number((23 + Math.random() * 5).toFixed(1));
        }

        await Sensor.create({
          plotId: plot._id,
          sensorType: st.name,
          value: val,
          unit: st.unit,
          timestamp: new Date(),
          batteryLevel: Math.max(75, Math.round(98 - Math.random() * 10)),
          status: 'Active'
        });
      }

      // Update plot status based on new moisture
      let updatedStatus = 'Healthy';
      if (newMoisture < 25) {
        updatedStatus = 'Water Stress';
      } else if (newMoisture < 35) {
        updatedStatus = 'Irrigation Required';
      } else if (newMoisture > 48) {
        updatedStatus = 'Healthy';
      }

      await Plot.findByIdAndUpdate(plot._id, { status: updatedStatus });
    }
    console.log(`[IoT Simulator] Generated fresh sensor telemetry for ${plots.length} plots`);
  } catch (err) {
    console.error('[IoT Simulator Error]', err.message);
  }
};

const startSensorSimulator = (intervalMs = 60000) => {
  if (simulationInterval) clearInterval(simulationInterval);
  // Run once shortly after start
  setTimeout(simulateNewReadings, 5000);
  simulationInterval = setInterval(simulateNewReadings, intervalMs);
  console.log(`[IoT Simulator] Active: Generating telemetry pulses every ${intervalMs / 1000}s`);
};

const stopSensorSimulator = () => {
  if (simulationInterval) {
    clearInterval(simulationInterval);
    simulationInterval = null;
  }
};

module.exports = {
  simulateNewReadings,
  startSensorSimulator,
  stopSensorSimulator
};
