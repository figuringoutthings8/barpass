#!/usr/bin/env python3
"""Refresh BarPassport's public job feed.

Sources are read-only. ApplyWave provides secondary listings with register evidence;
SmartRecruiters provides official employer ATS listings. No private user data is sent.
"""

from __future__ import annotations

import datetime as dt
import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "src" / "data" / "jobs.json"
USER_AGENT = "BarPassportFeed/1.0 (+personal hospitality job research)"
TARGET_COUNTRIES = {"nz", "au", "ch", "es", "nl", "fi", "no", "se", "ie", "uk", "us", "ae"}
ROLE_RE = re.compile(
    r"bartend|mixolog|bar manager|bar supervisor|head bartender|lead bartender|bar staff|bar tender|bar captain|pub manager|taproom|beverage manager|cocktail|bar attendant|bar assistant",
    re.I,
)
EXCLUDE_RE = re.compile(r"technician|marketing|sales|scholarship|teacher|tutor|cleaner|housekeeper|housekeeping|account|gap year|environmental services|nurse|receptionist", re.I)
INELIGIBLE_PATTERNS = [
    r"must have (?:the )?(?:legal )?right to work",
    r"must hold (?:the )?(?:legal )?right to work",
    r"requires? (?:the )?(?:legal )?right to work",
    r"already have (?:the )?(?:legal )?right to work",
    r"existing work (?:rights|visa)",
    r"citizens?hip or permanent residen(?:t|cy) (?:is )?required",
    r"only (?:australian )?citizens",
    r"full australian (?:or new zealand )?working rights",
]
SPONSOR_PATTERNS = [
    r"visa sponsorship(?: is)? available",
    r"we (?:offer|provide|support) (?:visa )?sponsorship",
    r"sponsorship (?:is )?(?:available|provided|offered)",
    r"work (?:visa|permit) (?:will be )?(?:sponsored|provided|supported)",
    r"relocation sponsorship",
]
RELOCATION_PATTERNS = [
    r"relocation (?:package|assistance|support|allowance|provided)",
    r"paid relocation",
    r"flight (?:reimbursement|provided|covered|allowance)",
    r"flights (?:are )?(?:provided|covered|reimbursed)",
    r"employer[- ]paid (?:relocation|flights|accommodation)",
    r"accommodation (?:is )?provided",
    r"housing (?:is )?provided",
]


def now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def fetch(url: str, attempts: int = 2) -> str:
    if not (url.startswith("https://") or url.startswith("http://")):
        raise ValueError(f"Invalid URL scheme: {url}")
    last_error: Exception | None = None
    for attempt in range(attempts):
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/json"})
        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                return response.read().decode("utf-8", "ignore")
        except urllib.error.HTTPError as exc:
            if exc.code in (404, 410):
                raise exc
            last_error = exc
            time.sleep(1)
        except Exception as exc:  # noqa: BLE001 - feed should report source failures clearly
            last_error = exc
            time.sleep(1)
    raise RuntimeError(f"Could not fetch {url}: {last_error}")


def fetch_json(url: str) -> dict:
    return json.loads(fetch(url))


def clean_text(value: str) -> str:
    if not value:
        return ""
    value = re.sub(r"<br\s*/?>", "\n", value, flags=re.I)
    value = re.sub(r"</(?:p|li|div|h[1-6])>", "\n", value, flags=re.I)
    value = re.sub(r"<li[^>]*>", "• ", value, flags=re.I)
    value = re.sub(r"<[^>]+>", " ", value)
    value = html.unescape(value)
    value = value.replace("\xa0", " ").replace("**", "").replace("__", "")
    value = re.sub(r"[ \t]+", " ", value)
    value = re.sub(r"\n\s*\n+", "\n\n", value)
    return value.strip()


def find_matches(description: str, patterns: list[str]) -> list[str]:
    matches: list[str] = []
    for pattern in patterns:
        for match in re.finditer(pattern, description, flags=re.I):
            start = max(0, match.start() - 110)
            end = min(len(description), match.end() + 160)
            quote = re.sub(r"\s+", " ", description[start:end]).strip()
            if quote not in matches:
                matches.append(quote)
            break
    return matches[:3]


def is_ineligible(description: str) -> bool:
    return any(re.search(pattern, description, flags=re.I) for pattern in INELIGIBLE_PATTERNS)


def is_bartending_title(title: str) -> bool:
    value = title.lower()
    bar_terms = [
        "bartend", "mixolog", "cocktail", "bar manager", "bar supervisor",
        "head bartender", "lead bartender", "bar staff", "bar attendant",
        "bar assistant", "bar captain", "taproom", "beverage manager", "pub manager",
        "barman", "barmaid"
    ]
    if any(term in value for term in bar_terms):
        pass
    elif re.search(r"\bbar\s+(manager|supervisor|attendant|lead|captain|staff|team|server|hand)\b", value):
        pass
    else:
        return False

    if re.search(r"\b(chef|cook|baker|commis|sous|kitchen|housekeep\w*|cleaner|receptionist|nurse|driver|accountant)\b", value) and not ("bartend" in value or "mixolog" in value):
        return False
    return True


def role_category(title: str) -> str:
    value = title.lower()
    if "mixolog" in value or "cocktail" in value:
        return "Cocktail Bartender / Mixologist"
    if "head bartender" in value or "lead bartender" in value or "chief bartender" in value:
        return "Head Bartender"
    if "bar manager" in value or "bar supervisor" in value or "beverage manager" in value or "pub manager" in value:
        return "Bar Manager / Supervisor"
    if "bar staff" in value or "bar attendant" in value or "bar team" in value or "bar assistant" in value:
        return "Bar Staff"
    return "Bartender"


def country_code(value: str) -> str | None:
    value = (value or "").lower()
    aliases = {
        "new zealand": "nz", "nz": "nz", "australia": "au", "au": "au",
        "switzerland": "ch", "ch": "ch", "spain": "es", "es": "es",
        "netherlands": "nl", "nl": "nl", "finland": "fi", "fi": "fi",
        "norway": "no", "no": "no", "sweden": "se", "se": "se",
        "ireland": "ie", "ie": "ie", "united kingdom": "uk", "uk": "uk", "gb": "uk", "great britain": "uk",
        "united states": "us", "us": "us", "usa": "us",
        "united arab emirates": "ae", "uae": "ae", "dubai": "ae", "abu dhabi": "ae", "abudhabi": "ae", "ae": "ae",
    }
    return aliases.get(value)


def score_job(country: str, category: str, sponsorship: str, relocation: str, posted_at: str) -> int:
    score = {"nz": 35, "au": 35, "ch": 32, "ie": 35, "uk": 35, "us": 35, "ae": 35}.get(country, 25)
    score += {"confirmed": 35, "employer-signal": 20, "not-stated": 0, "ineligible": -100}[sponsorship]
    score += 20 if relocation == "confirmed" else 0
    score += {
        "Cocktail Bartender / Mixologist": 15,
        "Head Bartender": 15,
        "Bar Manager / Supervisor": 14,
        "Bartender": 12,
        "Bar Staff": 10,
    }.get(category, 5)
    try:
        posted = dt.datetime.fromisoformat(posted_at.replace("Z", "+00:00"))
        age = max(0, (dt.datetime.now(dt.timezone.utc) - posted).days)
        score += max(0, 10 - age // 4)
    except ValueError:
        pass
    return score


def parse_applywave_page(raw_html: str, country: str, query: str) -> tuple[list[dict], dict]:
    source = html.unescape(raw_html)
    jobs: list[dict] = []
    decoder = json.JSONDecoder()
    for match in re.finditer(r'\{"id":\d+,', source):
        try:
            obj, _ = decoder.raw_decode(source[match.start():])
        except json.JSONDecodeError:
            continue
        if "slug" in obj and "title" in obj and "employer_name" in obj:
            jobs.append(obj)

    evidence: dict = {}
    marker = source.find('"evidence":')
    if marker >= 0:
        try:
            candidate, _ = decoder.raw_decode(source[marker + len('"evidence":'):])
            if isinstance(candidate, dict):
                evidence = candidate
        except json.JSONDecodeError:
            pass
    return jobs, evidence


def transform_applywave(obj: dict, evidence: dict, country: str, query: str, fetched_at: str) -> dict | None:
    title = clean_text(obj.get("title") or "")
    employer_name = clean_text(obj.get("employer_name") or "")
    description = clean_text(obj.get("description") or "")
    if not title or not employer_name or not is_bartending_title(title):
        return None
    if EXCLUDE_RE.search(title) or "private advertiser" in employer_name.lower():
        return None

    company_id = str(obj.get("company_id"))
    company_evidence = evidence.get(company_id, {}).get(country.upper())
    if not company_evidence:
        return None
    detail = company_evidence.get("detail", "")
    if "previously accredited" in detail.lower():
        return None

    evidence_level = "ineligible" if is_ineligible(description) else "employer-signal"
    sponsor_quotes = find_matches(description, SPONSOR_PATTERNS)
    if sponsor_quotes and evidence_level != "ineligible":
        evidence_level = "confirmed"
    relocation_quotes = find_matches(description, RELOCATION_PATTERNS)
    relocation_level = "confirmed" if relocation_quotes else "not-stated"

    parts = [part.strip() for part in employer_name.split("|")]
    workplace = parts[0] if len(parts) > 1 else None
    employer = parts[-1] if len(parts) > 1 else employer_name
    code = country_code(obj.get("country_code") or country) or country
    if code not in TARGET_COUNTRIES:
        return None
    posted_at = obj.get("posted_at") or obj.get("created_at") or fetched_at
    checked_at = obj.get("source_checked_at") or obj.get("fetched_at") or fetched_at
    category = role_category(title)
    apply_url = obj.get("original_apply_url") or obj.get("apply_url") or obj.get("source_url") or ""
    listing_url = obj.get("source_url") or apply_url
    if not (apply_url.startswith("https://") or apply_url.startswith("http://")):
        return None
    salary = None
    if obj.get("salary_min") or obj.get("salary_max"):
        salary = {
            "min": obj.get("salary_min"),
            "max": obj.get("salary_max"),
            "currency": obj.get("salary_currency"),
            "period": obj.get("salary_period"),
        }
    sponsor_details = [{
        "label": company_evidence.get("register", "Public register"),
        "detail": detail,
        "source": obj.get("company", {}).get("slug") and f"https://applywave.app/companies/{obj['company']['slug']}" or None,
    }]
    sponsor_details.extend({"label": "Posting language", "detail": quote, "source": listing_url} for quote in sponsor_quotes)
    relocation_details = [{"label": "Posting language", "detail": quote, "source": listing_url} for quote in relocation_quotes]
    note = (
        "This vacancy explicitly mentions sponsorship. Confirm the visa route and all costs in writing."
        if evidence_level == "confirmed"
        else "Employer-level evidence only. Ask whether this exact role will be sponsored and pass the required job or nomination checks."
    )
    if evidence_level == "ineligible":
        note = "The posting says you must already hold work rights. This is retained as a rejected lead and excluded from match views."

    raw_employment = (obj.get("employment_type") or "not stated").replace("_", " ").strip().lower()
    employment_map = {"full time": "Full-time", "part time": "Part-time", "permanent": "Permanent", "casual": "Casual", "contract": "Contract", "not stated": "Not stated"}
    employment_type = employment_map.get(raw_employment, raw_employment.title())

    return {
        "id": f"aw-{obj.get('id')}",
        "title": title,
        "employer": employer,
        "workplace": workplace,
        "country": code,
        "city": clean_text(obj.get("city") or obj.get("location_raw") or ""),
        "region": clean_text(obj.get("state") or "") or None,
        "roleCategory": category,
        "employmentType": employment_type,
        "description": description[:14000],
        "salary": salary,
        "postedAt": posted_at,
        "lastCheckedAt": checked_at,
        "sponsorship": {"evidence": evidence_level, "details": sponsor_details, "note": note},
        "relocation": {
            "evidence": relocation_level,
            "details": relocation_details,
            "note": "The posting explicitly mentions relocation, accommodation or flights. Confirm exactly what is covered." if relocation_quotes else "Employer-paid relocation is not stated. Ask for a written cost breakdown before accepting.",
        },
        "source": {
            "name": "ApplyWave",
            "listingUrl": listing_url,
            "discoveryUrl": f"https://applywave.app/visa-sponsorship-jobs/{country}?search={urllib.parse.quote(query)}",
            "kind": "register-backed",
        },
        "applyUrl": apply_url,
        "tags": list(dict.fromkeys([detail, "Employer signal" if evidence_level != "confirmed" else "Sponsorship stated", category])),
        "score": score_job(code, category, evidence_level, relocation_level, posted_at),
        "active": True,
        "language": obj.get("language"),
        "experienceLevel": None,
    }


def fetch_applywave(fetched_at: str) -> tuple[list[dict], list[str]]:
    searches = [
        ("ie", "Bartender"), ("ie", "Bar Manager"), ("ie", "Mixologist"),
        ("uk", "Bartender"), ("uk", "Bar Manager"), ("uk", "Mixologist"),
        ("nz", "Bartender"), ("nz", "Bar Manager"), ("nz", "Mixologist"),
        ("au", "Bartender"), ("au", "Bar Manager"), ("au", "Mixologist"),
        ("es", "Bartender"), ("nl", "Bartender"),
        ("fi", "Bartender"), ("no", "Bartender"), ("se", "Bartender"),
    ]
    transformed: list[dict] = []
    warnings: list[str] = []
    for country, query in searches:
        url = f"https://applywave.app/visa-sponsorship-jobs/{country}?search={urllib.parse.quote(query)}"
        try:
            raw = fetch(url)
            jobs, evidence = parse_applywave_page(raw, country, query)
            if not jobs:
                warnings.append(f"ApplyWave returned no parseable jobs for {country}/{query}")
            for job in jobs:
                item = transform_applywave(job, evidence, country, query, fetched_at)
                if item:
                    transformed.append(item)
            print(f"ApplyWave {country}/{query}: {len(jobs)} listings, {len(evidence)} evidence records")
        except urllib.error.HTTPError as exc:
            warnings.append(f"ApplyWave {country}/{query}: HTTP {exc.code}")
            print(f"WARNING: {warnings[-1]}")
        except Exception as exc:  # noqa: BLE001
            warnings.append(f"ApplyWave {country}/{query}: {exc}")
            print(f"WARNING: {warnings[-1]}")
    return transformed, warnings


def extract_smartrecruiters_description(detail: dict) -> tuple[str, str | None, str | None]:
    sections = detail.get("jobAd", {}).get("sections", {})
    descriptions: list[str] = []
    requirements: list[str] = []
    responsibilities: list[str] = []
    for key, value in sections.items():
        if not isinstance(value, dict):
            continue
        text = clean_text(value.get("text", ""))
        if key == "qualifications":
            requirements = text
        elif key in {"jobDescription", "responsibilities"}:
            responsibilities = text
        if text:
            descriptions.append(text)
    return "\n\n".join(descriptions), requirements or None, responsibilities or None


def transform_smartrecruiters(detail: dict, company: str, fetched_at: str) -> dict | None:
    title = clean_text(detail.get("name", ""))
    location = detail.get("location", {})
    code = country_code(location.get("country", ""))
    if code not in TARGET_COUNTRIES or not is_bartending_title(title) or EXCLUDE_RE.search(title):
        return None
    description, requirements, responsibilities = extract_smartrecruiters_description(detail)
    if not description:
        return None
    evidence_level = "ineligible" if is_ineligible(description) else "not-stated"
    sponsor_quotes = find_matches(description, SPONSOR_PATTERNS)
    if sponsor_quotes and evidence_level != "ineligible":
        evidence_level = "confirmed"
    relocation_quotes = find_matches(description, RELOCATION_PATTERNS)
    relocation_level = "confirmed" if relocation_quotes else "not-stated"
    posted_at = detail.get("releasedDate") or fetched_at
    category = role_category(title)
    listing_url = detail.get("postingUrl", "")
    apply_url = detail.get("applyUrl") or listing_url
    if not (apply_url.startswith("https://") or apply_url.startswith("http://")):
        return None
    custom_fields = {item.get("fieldLabel"): item.get("valueLabel") for item in detail.get("customField", [])}
    employment_type = detail.get("typeOfEmployment", {}).get("label") or custom_fields.get("Job Type") or "Not stated"
    employment_type = {"Full-time": "Full-time", "Part-time": "Part-time"}.get(employment_type, employment_type)
    return {
        "id": f"sr-{company.lower()}-{detail.get('id')}",
        "title": title,
        "employer": detail.get("company", {}).get("name") or company,
        "workplace": custom_fields.get("Brands"),
        "country": code,
        "city": location.get("city") or location.get("fullLocation") or "",
        "region": location.get("region"),
        "roleCategory": category,
        "employmentType": employment_type,
        "description": description[:14000],
        "requirements": (requirements or "")[:5000] or None,
        "responsibilities": (responsibilities or "")[:5000] or None,
        "salary": None,
        "postedAt": posted_at,
        "lastCheckedAt": fetched_at,
        "sponsorship": {
            "evidence": evidence_level,
            "details": [{"label": "Official employer ATS", "detail": "The posting does not state visa sponsorship." if evidence_level == "not-stated" else detail, "source": listing_url}] + [{"label": "Posting language", "detail": quote, "source": listing_url} for quote in sponsor_quotes],
            "note": "Discovery role from an official employer feed. Sponsorship is not confirmed and must be requested directly." if evidence_level == "not-stated" else "The posting mentions sponsorship; verify the route and costs in writing.",
        },
        "relocation": {
            "evidence": relocation_level,
            "details": [{"label": "Posting language", "detail": quote, "source": listing_url} for quote in relocation_quotes],
            "note": "Relocation support is stated in the posting. Confirm the exact inclusions." if relocation_quotes else "Relocation and employer-paid expenses are not stated in the posting.",
        },
        "source": {"name": f"{company} official careers", "listingUrl": listing_url, "discoveryUrl": f"https://jobs.smartrecruiters.com/{company}", "kind": "official-ats"},
        "applyUrl": apply_url,
        "tags": ["Official ATS", "Sponsorship not stated" if evidence_level == "not-stated" else "Sponsorship stated", category],
        "score": score_job(code, category, evidence_level, relocation_level, posted_at) - 12,
        "active": bool(detail.get("active", True)),
        "language": detail.get("language", {}).get("label"),
        "experienceLevel": detail.get("experienceLevel", {}).get("label"),
    }


def fetch_smartrecruiters(fetched_at: str) -> tuple[list[dict], list[str]]:
    companies = ["Accor", "Arvida"]
    transformed: list[dict] = []
    warnings: list[str] = []
    for company in companies:
        try:
            first = fetch_json(f"https://api.smartrecruiters.com/v1/companies/{company}/postings?limit=100&offset=0")
            total = int(first.get("totalFound", 0))
            listings = list(first.get("content", []))
            for offset in range(100, min(total, 600), 100):
                listings.extend(fetch_json(f"https://api.smartrecruiters.com/v1/companies/{company}/postings?limit=100&offset={offset}").get("content", []))
            candidates = []
            for posting in listings:
                loc = posting.get("location", {})
                if country_code(loc.get("country", "")) in TARGET_COUNTRIES and is_bartending_title(posting.get("name", "")):
                    candidates.append(posting)
            for posting in candidates[:30]:
                detail = fetch_json(f"https://api.smartrecruiters.com/v1/companies/{company}/postings/{posting['id']}")
                item = transform_smartrecruiters(detail, company, fetched_at)
                if item:
                    transformed.append(item)
            print(f"SmartRecruiters {company}: {len(candidates)} target-market bartending candidates")
        except Exception as exc:  # noqa: BLE001
            warnings.append(f"SmartRecruiters {company}: {exc}")
            print(f"WARNING: {warnings[-1]}")
    return transformed, warnings


def main() -> None:
    fetched_at = now_iso()
    existing_jobs: list[dict] = []
    if OUTPUT.exists():
        try:
            existing_jobs = json.loads(OUTPUT.read_text(encoding="utf-8")).get("jobs", [])
        except (json.JSONDecodeError, OSError):
            existing_jobs = []

    jobs, warnings = fetch_applywave(fetched_at)
    applywave_warnings = [warning for warning in warnings if warning.startswith("ApplyWave")]
    if applywave_warnings and existing_jobs:
        # Keep the last good register-backed snapshot when a source is unavailable.
        jobs.extend(job for job in existing_jobs if job.get("id", "").startswith("aw-") and is_bartending_title(job.get("title", "")))
        warnings.append("Some ApplyWave searches failed; the last good register-backed listings were retained.")

    discovery, discovery_warnings = fetch_smartrecruiters(fetched_at)
    warnings.extend(discovery_warnings)
    if not discovery and existing_jobs:
        discovery = [job for job in existing_jobs if job.get("id", "").startswith("sr-") and is_bartending_title(job.get("title", ""))]
        warnings.append("SmartRecruiters was unavailable; the last good official ATS listings were retained.")
    jobs.extend(discovery)

    curated_path = ROOT / "src" / "data" / "curated_jobs.json"
    if curated_path.exists():
        try:
            curated = json.loads(curated_path.read_text(encoding="utf-8")).get("jobs", [])
            # Filter curated to ensure only bartending roles
            curated_bartend = [j for j in curated if is_bartending_title(j.get("title", ""))]
            jobs.extend(curated_bartend)
            print(f"Curated evidence: {len(curated_bartend)} bartending roles")
        except (json.JSONDecodeError, OSError) as exc:
            warnings.append(f"Curated evidence could not be loaded: {exc}")

    if not jobs:
        raise RuntimeError("No jobs could be refreshed and no previous snapshot was available")

    deduped: dict[str, dict] = {}
    for job in jobs:
        if not is_bartending_title(job.get("title", "")):
            continue
        key = f"{job['source']['listingUrl']}|{job['title'].lower()}"
        if key not in deduped or job["score"] > deduped[key]["score"]:
            deduped[key] = job
    jobs = sorted(deduped.values(), key=lambda job: job["score"], reverse=True)

    payload = {
        "generatedAt": fetched_at,
        "jobs": jobs,
        "sources": [
            {"name": "ApplyWave", "url": "https://applywave.app/visa-sponsorship-jobs", "description": "Secondary job listings with employer register evidence."},
            {"name": "SmartRecruiters", "url": "https://www.smartrecruiters.com/", "description": "Official employer applicant tracking system feeds."},
        ],
        "stats": {
            "total": len(jobs),
            "sponsorSignals": sum(1 for job in jobs if job["sponsorship"]["evidence"] in {"confirmed", "employer-signal"} and job["active"]),
            "confirmedSponsorship": sum(1 for job in jobs if job["sponsorship"]["evidence"] == "confirmed" and job["active"]),
            "confirmedRelocation": sum(1 for job in jobs if job["relocation"]["evidence"] == "confirmed" and job["active"]),
            "discovery": sum(1 for job in jobs if job["sponsorship"]["evidence"] == "not-stated" and job["active"]),
        },
        "warnings": warnings,
    }
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    temp = OUTPUT.with_suffix(".json.tmp")
    temp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temp.replace(OUTPUT)
    print(f"Wrote {len(jobs)} jobs to {OUTPUT}")
    print(json.dumps(payload["stats"], indent=2))


if __name__ == "__main__":
    main()
