const fetch = require("node-fetch");
const cheerio = require("cheerio");
const { createClient } = require("@supabase/supabase-js");
const filters = require("./filters");

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function scrapeHertz(make, model) {
  const url = `https://www.hertzcarsales.com/inventory?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&maxPrice=${filters.maxPrice}&maxMileage=${filters.maxMileage}&zip=${filters.originZip}&radius=${filters.radiusMiles}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  const $ = cheerio.load(html);
  const results = [];

  $("[data-testid='vehicle-card'], .vehicle-card, .inventory-listing").each((_, el) => {
    const title = $(el).find(".vehicle-title, h2, h3").first().text().trim();
    const priceText = $(el).find(".price, .vehicle-price").first().text().replace(/[^0-9]/g, "");
    const link = $(el).find("a").first().attr("href");
    if (!title || !link) return;

    results.push({
      source: "hertz",
      source_url: link.startsWith("http") ? link : `https://www.hertzcarsales.com${link}`,
      is_saved_search: false,
      title,
      make,
      model,
      price: priceText ? parseInt(priceText, 10) : null,
      status: "novo"
    });
  });

  return results;
}

async function scrapeEnterprise(make, model) {
  const url = `https://www.enterprisecarsales.com/used-cars/${encodeURIComponent(make.toLowerCase())}/${encodeURIComponent(model.toLowerCase())}?zip=${filters.originZip}&radius=${filters.radiusMiles}&maxPrice=${filters.maxPrice}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  const $ = cheerio.load(html);
  const results = [];

  $(".vehicle-card, [data-qa='vehicle-card'], .listing-card").each((_, el) => {
    const title = $(el).find(".vehicle-title, h2, h3").first().text().trim();
    const priceText = $(el).find(".price").first().text().replace(/[^0-9]/g, "");
    const link = $(el).find("a").first().attr("href");
    if (!title || !link) return;

    results.push({
      source: "enterprise",
      source_url: link.startsWith("http") ? link : `https://www.enterprisecarsales.com${link}`,
      is_saved_search: false,
      title,
      make,
      model,
      price: priceText ? parseInt(priceText, 10) : null,
      status: "novo"
    });
  });

  return results;
}

async function scrapeAvis(make, model) {
  const url = `https://www.avisdirect.com/en/vehicles?make=${encodeURIComponent(make)}&model=${encodeURIComponent(model)}&zip=${filters.originZip}`;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  const $ = cheerio.load(html);
  const results = [];

  $(".vehicle-card, .car-card").each((_, el) => {
    const title = $(el).find(".vehicle-title, h2, h3").first().text().trim();
    const priceText = $(el).find(".price").first().text().replace(/[^0-9]/g, "");
    const link = $(el).find("a").first().attr("href");
    if (!title || !link) return;

    results.push({
      source: "avis",
      source_url: link.startsWith("http") ? link : `https://www.avisdirect.com${link}`,
      is_saved_search: false,
      title,
      make,
      model,
      price: priceText ? parseInt(priceText, 10) : null,
      status: "novo"
    });
  });

  return results;
}

exports.handler = async function () {
  const allResults = [];
  const errors = [];

  for (const { make, model } of filters.models) {
    for (const scraper of [scrapeHertz, scrapeEnterprise, scrapeAvis]) {
      try {
        const found = await scraper(make, model);
        allResults.push(...found);
      } catch (err) {
        errors.push(`${scraper.name} ${make} ${model}: ${err.message}`);
      }
    }
  }

  const priceFiltered = allResults.filter(r => !r.price || r.price <= filters.maxPrice);
  const seen = new Set();
  const filtered = priceFiltered.filter(r => {
    if (seen.has(r.source_url)) return false;
    seen.add(r.source_url);
    return true;
  });

  if (filtered.length > 0) {
    const { error } = await supabase
      .from("listings")
      .upsert(filtered, { onConflict: "source_url", ignoreDuplicates: false });

    if (error) {
      return { statusCode: 500, body: JSON.stringify({ error: error.message, errors }) };
    }
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ found: filtered.length, errors })
  };
};
