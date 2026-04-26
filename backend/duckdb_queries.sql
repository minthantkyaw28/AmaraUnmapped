-- Pandora Unmapped — canonical DuckDB aggregation queries
-- These are the reference SQL forms; main.py parameterises them at runtime.

-- flows: filtered by context + date range
SELECT origin_unit, dest_country, year, month, isco_major, volume, velocity, context_id
FROM read_parquet('data/processed/flows.parquet')
WHERE context_id = 'ukraine-europe'
  AND (year > 2022 OR (year = 2022 AND month >= 1))
  AND (year < 2024 OR (year = 2024 AND month <= 12));

-- events: filtered by context + date range
SELECT date, latitude, longitude, severity, type, country, context_id
FROM read_parquet('data/processed/events.parquet')
WHERE context_id = 'ukraine-europe'
  AND date >= '2022-01-01'
  AND date <= '2024-12-31';

-- instability: tower segments for a country at a point in time
SELECT segment, value
FROM read_parquet('data/processed/instability.parquet')
WHERE context_id = 'ukraine-europe'
  AND country = 'POL'
  AND year = 2023 AND month = 6
ORDER BY segment;

-- signals: 3 econometric sparklines for a host country
-- Sparkline 1: sector wage growth pre/post shock
SELECT country, sector, year, month, wage_index
FROM read_parquet('data/processed/wages.parquet')
WHERE country = 'POL'
ORDER BY year, month;

-- Sparkline 2: returns-to-education collapse
SELECT country, education_level, premium, cohort_displaced_bool
FROM read_parquet('data/processed/returns_to_education.parquet')
WHERE context_id = 'ukraine-europe';

-- Sparkline 3: informal employment share (from instability segment)
SELECT year, month, value AS informal_share
FROM read_parquet('data/processed/instability.parquet')
WHERE country = 'POL'
  AND context_id = 'ukraine-europe'
  AND segment = 'informal_economy_expansion'
ORDER BY year, month;

-- dual_displacement: top-10 corridors with composite score
SELECT origin_unit, dest_country, sector, isco_major,
       volume, base_automation_score, lmic_adjusted_score,
       first_displacement_score, second_displacement_score,
       composite_score, rank
FROM read_parquet('data/processed/dual_displacement.parquet')
WHERE context_id = 'ukraine-europe'
ORDER BY composite_score DESC
LIMIT 10;
