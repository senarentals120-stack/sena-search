const fetch = require("node-fetch");
const cheerio = require("cheerio");
const { createClient } = require("@supabase/supabase-js");
const filters = require("./filters");

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

async function scrapeModel(make, model) {
  const query = encodeURIComponent(`${make} ${model}`);
  const url = `https://boston.craigslist.org/search/cta?query=${query}&max_price=${filters.maxPrice}&max_auto_miles=${filters.maxMileage}&postal=${filters.originZip}&search_distance=${filters.radiusMiles}`;

  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
  const html = await res.text();
  const $ = cheerio.load(html);

  const results = [];
  $("li.cl-static-search-result").each((_, el) => {
    const title = $(el).find(".title").text().trim();
    const priceText = $(el).find(".price").text().replace(/[^0-9]/g, "");
    const link = $(el).find("a").attr("href");
    if (!title || !link) return;

    const price = priceText ? parseInt(priceText, 10) : null;
    const yearMatch = title.match(/\b(19[9]\d|20[0-2]\d)\b/);
    const year = yearMatch ? parseInt(yearMatch[1], 10) : null;

    // Ignora anúncios sem ano no título (provável peça/acessório, não carro)
    if (!year) return;
    // Ignora preços absurdamente baixos (provável valor de prestação, não do carro)
    if (price !== null && price < 2000) return;

    results.push({
      source: "craigslist",
      source_url: link,
      is_saved_search: false,
      title,
      make,
      model,
      year,
      price,
      status: "novo"
    });
  });

  return results;
}

exports.handler = async function () {
  const allResults = [];

  for (const { make, model } of filters.models) {
    try {
      const found = await scrapeModel(make, model);
      allResults.push(...found);
    } catch (err) {
      console.error(`Erro ao buscar ${make} ${model}:`, err.message);
    }
  }

  // Filtra pelo teto de preço (garantia extra além do filtro na URL)
  const priceFiltered = allResults.filter(r => !r.price || r.price <= filters.maxPrice);

  // Remove duplicatas (mesmo anúncio pode aparecer em buscas de modelos diferentes)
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
      return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
    }
  }

  return {
    statusCode: 200,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ found: filtered.length })
  };
};
