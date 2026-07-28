// Padrões de compra da Sena Rentals — ajuste aqui quando os critérios mudarem
module.exports = {
  maxPrice: 10500,
  maxMileage: 90000,
  idealMileage: 80000,
  radiusMiles: 200,
  originZip: "02151", // Revere, MA
  requireCleanTitle: true,
  models: [
    { make: "Jeep", model: "Cherokee" },
    { make: "Jeep", model: "Renegade" },
    { make: "Jeep", model: "Compass" },
    { make: "Hyundai", model: "Elantra" },
    { make: "Nissan", model: "Rogue" },
    { make: "Ford", model: "Fusion" },
    { make: "Ford", model: "Escape" },
    { make: "Kia", model: "K5" },
    { make: "Chevrolet", model: "Equinox" },
    { make: "Chevrolet", model: "Malibu" }
  ]
};
