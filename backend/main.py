"""
Amara Unmapped — FastAPI backend
Single-file. DuckDB queries parquet directly — no DB server required.
Run: uvicorn main:app --reload  (from backend/ directory)
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import duckdb
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------
ROOT       = Path(__file__).parent.parent
CONTEXTS   = ROOT / "contexts"
PROCESSED  = ROOT / "data" / "processed"
SOURCES_MD = ROOT / "data" / "raw" / "_SOURCES.md"

FLOWS_PQ      = str(PROCESSED / "flows.parquet")
EVENTS_PQ     = str(PROCESSED / "events.parquet")
WAGES_PQ      = str(PROCESSED / "wages.parquet")
INSTABILITY_PQ = str(PROCESSED / "instability.parquet")
RTE_PQ        = str(PROCESSED / "returns_to_education.parquet")
DD_PQ         = str(PROCESSED / "dual_displacement.parquet")

# ---------------------------------------------------------------------------
# App + CORS
# ---------------------------------------------------------------------------
app = FastAPI(title="Amara Unmapped API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# DuckDB connection (shared, read-only)
# ---------------------------------------------------------------------------
_con: duckdb.DuckDBPyConnection | None = None

def db() -> duckdb.DuckDBPyConnection:
    global _con
    if _con is None:
        _con = duckdb.connect(database=":memory:", read_only=False)
    return _con

def rows(sql: str, params: list[Any] | None = None) -> list[dict]:
    con = db()
    rel = con.execute(sql, params or [])
    cols = [d[0] for d in rel.description]
    return [dict(zip(cols, row)) for row in rel.fetchall()]

# ---------------------------------------------------------------------------
# Pydantic response models
# ---------------------------------------------------------------------------

class FlowRecord(BaseModel):
    origin_unit: str
    dest_country: str
    year: int
    month: int
    isco_major: int
    volume: int
    velocity: int
    context_id: str

class EventRecord(BaseModel):
    date: str
    latitude: float
    longitude: float
    severity: int
    type: str
    country: str
    context_id: str

class InstabilitySegment(BaseModel):
    country: str
    year: int
    month: int
    segment: str
    value: float
    context_id: str

class WagePoint(BaseModel):
    country: str
    sector: str
    year: int
    month: int
    wage_index: float

class RtePoint(BaseModel):
    country: str
    education_level: str
    premium: float
    cohort_displaced_bool: bool
    context_id: str

class InformalPoint(BaseModel):
    year: int
    month: int
    informal_share: float

class Signals(BaseModel):
    wage_growth: list[WagePoint]
    returns_to_education: list[RtePoint]
    informal_employment: list[InformalPoint]

class DualDisplacementCorridor(BaseModel):
    origin_unit: str
    dest_country: str
    sector: str
    isco_major: int
    volume: int
    base_automation_score: float
    lmic_adjusted_score: float
    first_displacement_score: float
    second_displacement_score: float
    composite_score: float
    rank: int
    context_id: str

class SourceRecord(BaseModel):
    name: str
    url: str
    access_date: str
    citation: str
    license: str

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _load_context(context_id: str) -> dict:
    path = CONTEXTS / f"{context_id}.json"
    if not path.exists():
        raise HTTPException(404, f"Context not found: {context_id}")
    return json.loads(path.read_text())

def _date_bounds(from_date: str | None, to_date: str | None) -> tuple[str, str]:
    return from_date or "2018-01-01", to_date or "2026-12-31"

def _parse_year_month(date_str: str) -> tuple[int, int]:
    parts = date_str.split("-")
    return int(parts[0]), int(parts[1])

# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/context/{context_id}")
def get_context(context_id: str) -> dict:
    """Return the full context JSON for a given context_id."""
    return _load_context(context_id)


@app.get("/flows", response_model=list[FlowRecord])
def get_flows(
    context_id: str = Query(...),
    from_date: str | None = Query(None),
    to_date:   str | None = Query(None),
) -> list[FlowRecord]:
    """Refugee flow arcs filtered by context and date range."""
    _load_context(context_id)  # validate context exists
    fd, td = _date_bounds(from_date, to_date)
    fy, fm = _parse_year_month(fd)
    ty, tm = _parse_year_month(td)

    sql = f"""
        SELECT origin_unit, dest_country, year, month, isco_major, volume, velocity, context_id
        FROM read_parquet('{FLOWS_PQ}')
        WHERE context_id = ?
          AND (year * 100 + month) >= ?
          AND (year * 100 + month) <= ?
        ORDER BY year, month, origin_unit, dest_country, isco_major
    """
    data = rows(sql, [context_id, fy * 100 + fm, ty * 100 + tm])
    return [FlowRecord(**r) for r in data]


@app.get("/events", response_model=list[EventRecord])
def get_events(
    context_id: str = Query(...),
    from_date: str | None = Query(None),
    to_date:   str | None = Query(None),
) -> list[EventRecord]:
    """ACLED conflict events filtered by context and date range."""
    _load_context(context_id)
    fd, td = _date_bounds(from_date, to_date)

    sql = f"""
        SELECT
            CAST(date AS VARCHAR)      AS date,
            CAST(latitude  AS DOUBLE)  AS latitude,
            CAST(longitude AS DOUBLE)  AS longitude,
            CAST(severity AS INTEGER)  AS severity,
            type,
            country,
            context_id
        FROM read_parquet('{EVENTS_PQ}')
        WHERE context_id = ?
          AND date >= ? AND date <= ?
        ORDER BY date
    """
    data = rows(sql, [context_id, fd, td])
    return [EventRecord(**r) for r in data]


@app.get("/instability", response_model=list[InstabilitySegment])
def get_instability(
    context_id:   str = Query(...),
    country_iso3: str | None = Query(None),
    date:         str | None = Query(None),
) -> list[InstabilitySegment]:
    """Instability tower segments for a country, optionally at a specific date."""
    _load_context(context_id)
    where_country = "AND country = ?" if country_iso3 else ""
    params: list[Any] = [context_id]

    if country_iso3:
        params.append(country_iso3)

    if date:
        y, m = _parse_year_month(date)
        params += [y, m]
        where_date = "AND year = ? AND month = ?"
    else:
        where_date = ""

    sql = f"""
        SELECT country, year, month, segment, value, context_id
        FROM read_parquet('{INSTABILITY_PQ}')
        WHERE context_id = ?
          {where_country}
          {where_date}
        ORDER BY country, year, month, segment
    """
    data = rows(sql, params)
    return [InstabilitySegment(**r) for r in data]


@app.get("/signals", response_model=Signals)
def get_signals(
    context_id:   str = Query(...),
    country_iso3: str = Query(...),
) -> Signals:
    """Three econometric sparklines for a host country."""
    _load_context(context_id)

    # Sparkline 1 — sector wage growth
    wage_sql = f"""
        SELECT country, sector, year, CAST(month AS INTEGER) AS month,
               CAST(wage_index AS DOUBLE) AS wage_index
        FROM read_parquet('{WAGES_PQ}')
        WHERE country = ?
        ORDER BY year, month
    """
    wage_data = rows(wage_sql, [country_iso3])

    # Sparkline 2 — returns-to-education collapse
    rte_sql = f"""
        SELECT country, education_level,
               CAST(premium AS DOUBLE) AS premium,
               CAST(cohort_displaced_bool AS BOOLEAN) AS cohort_displaced_bool,
               context_id
        FROM read_parquet('{RTE_PQ}')
        WHERE context_id = ?
          AND (country = ? OR country = (
              SELECT origin->>'country_iso3'
              FROM (SELECT json(content) AS origin
                    FROM (SELECT * FROM read_text('{CONTEXTS}/{context_id}.json')))
          ))
        ORDER BY country, education_level
    """
    # Simpler approach — just filter by context and include displaced=true rows
    rte_sql2 = f"""
        SELECT country, education_level,
               CAST(premium AS DOUBLE) AS premium,
               CAST(cohort_displaced_bool AS BOOLEAN) AS cohort_displaced_bool,
               context_id
        FROM read_parquet('{RTE_PQ}')
        WHERE context_id = ?
        ORDER BY country, education_level
    """
    rte_data = rows(rte_sql2, [context_id])

    # Sparkline 3 — informal employment share over time
    inf_sql = f"""
        SELECT year, month, value AS informal_share
        FROM read_parquet('{INSTABILITY_PQ}')
        WHERE context_id = ?
          AND country = ?
          AND segment = 'informal_economy_expansion'
        ORDER BY year, month
    """
    inf_data = rows(inf_sql, [context_id, country_iso3])

    return Signals(
        wage_growth=[WagePoint(**r) for r in wage_data],
        returns_to_education=[RtePoint(**r) for r in rte_data],
        informal_employment=[InformalPoint(**r) for r in inf_data],
    )


@app.get("/dual_displacement", response_model=list[DualDisplacementCorridor])
def get_dual_displacement(
    context_id: str = Query(...),
    limit: int = Query(10, ge=1, le=50),
) -> list[DualDisplacementCorridor]:
    """Top dual-displacement corridors ranked by composite score."""
    _load_context(context_id)

    sql = f"""
        SELECT origin_unit, dest_country, sector,
               CAST(isco_major AS INTEGER) AS isco_major,
               CAST(volume AS INTEGER) AS volume,
               CAST(base_automation_score AS DOUBLE) AS base_automation_score,
               CAST(lmic_adjusted_score AS DOUBLE) AS lmic_adjusted_score,
               CAST(first_displacement_score AS DOUBLE) AS first_displacement_score,
               CAST(second_displacement_score AS DOUBLE) AS second_displacement_score,
               CAST(composite_score AS DOUBLE) AS composite_score,
               CAST(rank AS INTEGER) AS rank,
               context_id
        FROM read_parquet('{DD_PQ}')
        WHERE context_id = ?
        ORDER BY composite_score DESC
        LIMIT ?
    """
    data = rows(sql, [context_id, limit])
    return [DualDisplacementCorridor(**r) for r in data]


@app.get("/sources", response_model=list[SourceRecord])
def get_sources() -> list[SourceRecord]:
    """Full data provenance table from _SOURCES.md."""
    if not SOURCES_MD.exists():
        return []

    sources: list[SourceRecord] = []
    for line in SOURCES_MD.read_text().splitlines():
        if not line.startswith("|") or line.startswith("| Name") or line.startswith("|---"):
            continue
        parts = [p.strip() for p in line.strip("|").split("|")]
        if len(parts) >= 5:
            sources.append(SourceRecord(
                name=parts[0],
                url=parts[1],
                access_date=parts[2],
                citation=parts[3],
                license=parts[4] if len(parts) > 4 else "",
            ))
    return sources


@app.get("/health")
def health() -> dict:
    """Health check — confirms parquet files are readable."""
    checks = {}
    for name, path in [
        ("flows", FLOWS_PQ), ("events", EVENTS_PQ), ("instability", INSTABILITY_PQ),
        ("dual_displacement", DD_PQ),
    ]:
        try:
            n = db().execute(f"SELECT COUNT(*) FROM read_parquet('{path}')").fetchone()[0]
            checks[name] = n
        except Exception as e:
            checks[name] = f"ERROR: {e}"
    return {"status": "ok", "row_counts": checks}
