const { createClient } = require("@supabase/supabase-js");
const filters = require("./filters");

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

function buildLinks() {
  const { maxPrice, maxMileage, radiusMiles, originZip, models } = filters;
  const links = [];

  for (const { make, model } of models) {
    links.push({
      source: "cargurus",
      source_url: `https://www.cargurus.com/Cars/inventorylisting/viewDetailsFilterViewInventoryListing.action?zip=${originZip}&distance=${radiusMiles}&priceMax=${maxPrice}&mileageMax=${maxMileage}&makeName=${encodeURIComponent(make)}&modelName=${encodeURIComponent(model)}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar no CarGurus`,
      make,
      model,
      status: "novo"
    });

    links.push({
      source: "carmax",
      source_url: `https://www.carmax.com/cars/${encodeURIComponent(make.toLowerCase())}/${encodeURIComponent(model.toLowerCase())}?zip=${originZip}&distance=${radiusMiles}&maxPrice=${maxPrice}&maxMileage=${maxMileage}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar no CarMax`,
      make,
      model,
      status: "novo"
    });

    links.push({
      source: "facebook",
      source_url: `https://www.facebook.com/marketplace/category/vehicles?query=${encodeURIComponent(make + " " + model)}&maxPrice=${maxPrice}&maxMileage=${maxMileage}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar no Facebook Marketplace`,
      make,
      model,
      status: "novo"
    });
    links.push({
      source: "hertz",
      source_url: `https://www.hertzcarsales.com/used-inventory/targeted-results.htm?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&zip=${originZip}&radius=${radiusMiles}&maxPrice=${maxPrice}&maxMileage=${maxMileage}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar na Hertz Car Sales`,
      make,
      model,
      status: "novo"
    });

    links.push({
      source: "enterprise",
      source_url: `https://www.enterprisecarsales.com/used-cars/${encodeURIComponent(make.toLowerCase())}/${encodeURIComponent(model.toLowerCase())}?zip=${originZip}&radius=${radiusMiles}&maxPrice=${maxPrice}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar na Enterprise Car Sales`,
      make,
      model,
      status: "novo"
    });

    links.push({
      source: "avis",
      source_url: `https://www.avisdirect.com/en/vehicles?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&zip=${originZip}`,
      is_saved_search: true,
      title: `${make} ${model} — buscar na Avis Car Sales`,
      make,
      model,
      status: "novo"
    });
  }

  return links;
}

exports.handler = async function () {
  const links = buildLinks();

  const { error } = await supabase
    .from("listings")
    .upsert(links, { onConflict: "source_url", ignoreDuplicates: true });

  if (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ synced: links.length })
  };
};
