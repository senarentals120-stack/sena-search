-- Sena Search — schema inicial
create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  source text not null,                    -- 'craigslist' | 'cargurus' | 'carmax' | 'facebook' | 'hertz' | 'enterprise' | 'avis'
  source_url text not null unique,
  is_saved_search boolean default false,    -- true para cargurus/carmax/facebook (link de busca, nao dado direto)
  title text not null,
  make text,
  model text,
  year int,
  price numeric,
  mileage int,
  owners int,                               -- numero de donos, quando disponivel
  location_text text,
  distance_miles numeric,
  clean_title boolean,
  image_url text,
  status text default 'novo',               -- 'novo' | 'interessante' | 'descartado'
  first_seen_at timestamptz default now(),
  last_seen_at timestamptz default now()
);

create index if not exists idx_listings_status on listings(status);
create index if not exists idx_listings_price on listings(price);
create index if not exists idx_listings_source on listings(source);

alter table listings enable row level security;

create policy "allow all for anon" on listings
  for all using (true) with check (true);
