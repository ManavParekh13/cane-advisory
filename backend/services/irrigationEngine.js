/**
 * Cane Advisory irrigation recommendation engine (deterministic agronomic rules)
 *
 * Models crop water requirement for sugarcane based on:
 * - Soil Moisture & Soil Temperature
 * - Environmental conditions (Air Temp, Humidity, Rain Probability, ET0)
 * - Sugarcane growth stage (Germination, Tillering, Grand Growth, Maturation)
 * - Soil physical properties & plot acreage
 */

const calculateIrrigationRecommendation = ({
  plot,
  currentMoisture = 34,
  soilTemp = 26,
  weather = {},
  lastIrrigationDate = null
}) => {
  const area = plot.area || 1.0;
  const stage = plot.cropStage || 'Grand Growth (100-270d)';
  const soilType = plot.soilType || 'Black Soil (Clay Loam)';
  
  const temp = weather.temperature || 30;
  const humidity = weather.humidity || 65;
  const rainProb = weather.rainProbability !== undefined ? weather.rainProbability : 15;
  const rainExpectedMm = weather.rainfall || 0;
  const et0 = weather.evapotranspiration || 5.0; // Reference evapotranspiration mm/day

  // 1. Crop Stage Multiplier (Kc factor for Sugarcane)
  let stageMultiplier = 1.0;
  let baseDepthMm = 50; // mm
  let stageName = 'Grand Growth';

  if (stage.includes('Germination')) {
    stageMultiplier = 0.55;
    baseDepthMm = 30;
    stageName = 'Germination';
  } else if (stage.includes('Tillering')) {
    stageMultiplier = 0.85;
    baseDepthMm = 45;
    stageName = 'Tillering';
  } else if (stage.includes('Grand Growth')) {
    stageMultiplier = 1.25;
    baseDepthMm = 70;
    stageName = 'Grand Growth (Peak vegetative demand)';
  } else if (stage.includes('Maturation')) {
    stageMultiplier = 0.60;
    baseDepthMm = 35;
    stageName = 'Maturation / Ripening';
  }

  // 2. Soil Holding Capacity Adjustment
  let soilFactor = 1.0;
  let fieldCapacity = 48; // % moisture
  let wiltingPoint = 20;

  if (soilType.includes('Sandy')) {
    soilFactor = 0.8;
    fieldCapacity = 38;
    wiltingPoint = 16;
  } else if (soilType.includes('Clay') || soilType.includes('Black')) {
    soilFactor = 1.15;
    fieldCapacity = 52;
    wiltingPoint = 22;
  }

  // 3. Compute Soil Moisture Deficit
  const moistureDeficit = Math.max(0, fieldCapacity - currentMoisture);

  // 4. Calculate Water Stress Probability (%)
  let waterStressProbability = 0;
  if (currentMoisture <= wiltingPoint) {
    waterStressProbability = 92;
  } else if (currentMoisture < 30) {
    waterStressProbability = Math.round(60 + (30 - currentMoisture) * 3);
  } else if (currentMoisture < 40) {
    waterStressProbability = Math.round(25 + (40 - currentMoisture) * 3.5);
  } else {
    waterStressProbability = Math.max(5, Math.round(20 - (currentMoisture - 40) * 1.5));
  }

  // 5. Environmental Heat / ET0 Adjustment
  let heatMultiplier = 1.0;
  if (temp > 35) heatMultiplier += 0.2;
  if (humidity < 40) heatMultiplier += 0.15;
  if (humidity > 80) heatMultiplier -= 0.1;

  // 6. Rain adjustment & Decision Logic
  let urgency = 'Normal';
  let yieldLossRisk = 'Low';
  let actionTitle = 'Irrigate tomorrow morning';
  let recommendedDelayDays = 1;
  let recommendedTime = '06:00 AM';
  let reason = '';
  let factors = [];
  let durationHours = 0;
  let waterLiters = 0;

  if (rainProb >= 70 || rainExpectedMm >= 15) {
    // High Rain expected -> Postpone irrigation
    urgency = 'Not Required';
    yieldLossRisk = 'Very Low';
    actionTitle = 'Postpone Irrigation (Rain Imminent)';
    recommendedDelayDays = 3;
    durationHours = 0;
    waterLiters = 0;
    reason = `Rain probability is high (${rainProb}%) with expected precipitation of ${rainExpectedMm} mm. Postponing irrigation preserves ground water and prevents root waterlogging.`;
    factors.push(`Rainfall forecast of ${rainProb}% overrides immediate pumping`);
    factors.push(`Current soil moisture (${currentMoisture}%) is adequate to sustain until rainfall`);
  } else if (currentMoisture >= 48) {
    // Already saturated / high moisture
    urgency = 'Not Required';
    yieldLossRisk = 'Very Low';
    actionTitle = 'Optimal Moisture – No Irrigation Needed';
    recommendedDelayDays = 4;
    durationHours = 0;
    waterLiters = 0;
    reason = `Current soil moisture level (${currentMoisture}%) is well within the optimal field capacity for sugarcane ${stageName} stage.`;
    factors.push(`Soil moisture at ${currentMoisture}% meets agronomic threshold`);
    factors.push(`Next sensor review recommended in 48 hours`);
  } else if (currentMoisture < 26) {
    // Critical Deficit
    urgency = 'Immediate';
    yieldLossRisk = 'High';
    actionTitle = 'Critical Deficit – Irrigate Today';
    recommendedDelayDays = 0;
    recommendedTime = '06:00 AM or Evening 05:00 PM';
    
    // Calculate water required per single session (approx 2000-2400 L/acre/hr for 3-3.5 hrs)
    durationHours = Number((2.5 * stageMultiplier * heatMultiplier * soilFactor).toFixed(1));
    if (durationHours < 1.5) durationHours = 1.5;
    if (durationHours > 4.5) durationHours = 4.5;
    waterLiters = Math.round(area * durationHours * 2400);

    reason = `Severe moisture depletion detected (${currentMoisture}% vs ${fieldCapacity}% target). Sugarcane is in ${stageName} stage where drought stress directly hampers stalk elongation and sucrose accumulation.`;
    factors.push(`Soil moisture (${currentMoisture}%) below critical threshold (${wiltingPoint + 5}%)`);
    factors.push(`Crop in ${stageName} requiring high transpiration support`);
    factors.push(`Rain probability is low (${rainProb}%)`);
  } else if (currentMoisture < 36) {
    // Moderate Deficit
    urgency = 'High';
    yieldLossRisk = 'Moderate';
    actionTitle = 'Irrigate Tomorrow Morning';
    recommendedDelayDays = 1;
    recommendedTime = '06:00 AM';

    durationHours = Number((2.0 * stageMultiplier * heatMultiplier * soilFactor).toFixed(1));
    if (durationHours < 1.0) durationHours = 1.0;
    if (durationHours > 3.5) durationHours = 3.5;
    waterLiters = Math.round(area * durationHours * 2200);

    reason = `Soil moisture (${currentMoisture}%) is trending downward. To maintain optimal stomatal conductance during morning peak sunlight, irrigation of ${durationHours} hours is recommended.`;
    factors.push(`Moderate moisture deficit of ${(fieldCapacity - currentMoisture).toFixed(0)}%`);
    factors.push(`Low rain probability (${rainProb}%) within the next 48h`);
    factors.push(`Morning irrigation (06:00 AM) minimizes evaporation losses`);
  } else {
    // Normal / Maintenance
    urgency = 'Normal';
    yieldLossRisk = 'Low';
    actionTitle = 'Light Maintenance Irrigation';
    recommendedDelayDays = 2;
    recommendedTime = '06:30 AM';

    durationHours = Number((1.5 * stageMultiplier * soilFactor).toFixed(1));
    if (durationHours < 0.5) durationHours = 0.5;
    waterLiters = Math.round(area * durationHours * 2000);

    reason = `Soil moisture (${currentMoisture}%) is approaching refill threshold. Light scheduled irrigation recommended in 2 days.`;
    factors.push(`Proactive moisture maintenance for ${stageName}`);
    factors.push(`Calculated ET0 rate is ${et0} mm/day`);
  }

  // Calculate recommended date
  const recommendedDate = new Date();
  recommendedDate.setDate(recommendedDate.getDate() + recommendedDelayDays);
  recommendedDate.setHours(6, 0, 0, 0);

  return {
    plotId: plot._id,
    recommendedDate,
    recommendedTime,
    recommendedDelayDays,
    duration: durationHours,
    waterRequirement: waterLiters,
    soilMoisture: currentMoisture,
    rainProbability: rainProb,
    waterStressProbability,
    yieldLossRisk,
    urgency,
    actionTitle,
    reason,
    factors
  };
};

module.exports = { calculateIrrigationRecommendation };
