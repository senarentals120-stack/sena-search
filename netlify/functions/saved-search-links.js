const filters = require("./filters");

function buildLinks() {
  const { maxPrice, maxMileage, radiusMiles, originZip, models } = filters;
  const links = [];

  for (const { make, model } of models) {
    // CarGurus
    links.push({
      source: "cargurus",
      make,
      model,
      url: `https://www.cargurus.com/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action?sourceContext=carGurusHomePageModel&zip=${originZip}&distance=${radiusMiles}&priceMax=${maxPrice}&mileageMax=${maxMileage}&makeName=${encodeURIComponent(make)}&modelName=${encodeURIComponent(model)}`
    });

    // CarMax
    links.push({
      source: "carmax",
      make,
      model,
      url: `https://www.carmax.com/cars/${encodeURIComponent(make.toLowerCase())}/${encodeURIComponent(model.toLowerCase())}?zip=${originZip}&distance=${radiusMiles}&maxPrice=${maxPrice}&maxMileage=${maxMileage}`
    });

    // Facebook Marketplace
    links.push({
      source: "facebook",
      make,
      model,
      url: `https://www.facebook.com/marketplace/category/vehicles?query=${encodeURIComponent(make + " " + model)}&maxPrice=${maxPrice}&maxMileage=${maxMileage}`
    });
  }

  return links;
}

exports.handler = async function () {
  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ links: buildLinks() })
  };
};
