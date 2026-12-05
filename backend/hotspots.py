import math
from collections import Counter
from datetime import datetime, timezone
from typing import Any

PRIORITY_WEIGHT = {
    "Critical": 4,
    "High": 3,
    "Medium": 2,
    "Low": 1,
}


def haversine_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate great-circle distance between two WGS84 coordinates in metres."""
    r = 6371000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(d_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return r * c


def _parse_dt(iso_str: str | None) -> datetime | None:
    if not iso_str:
        return None
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except ValueError:
        return None


def compute_hotspots(
    incidents: list[dict[str, Any]],
    radius_meters: float = 250.0,
    min_reports: int = 2,
) -> list[dict[str, Any]]:
    """
    Group nearby real incidents into potential waste hotspots using connected-component
    spatial clustering within `radius_meters`. Never fabricates hotspots from a single report.
    """
    if len(incidents) < min_reports:
        return []

    n = len(incidents)
    visited = [False] * n
    clusters: list[list[dict[str, Any]]] = []

    for i in range(n):
        if visited[i]:
            continue
        queue = [i]
        visited[i] = True
        component: list[dict[str, Any]] = []

        while queue:
            idx = queue.pop(0)
            curr = incidents[idx]
            component.append(curr)
            for j in range(n):
                if visited[j]:
                    continue
                other = incidents[j]
                dist = haversine_meters(
                    curr["latitude"],
                    curr["longitude"],
                    other["latitude"],
                    other["longitude"],
                )
                if dist <= radius_meters:
                    visited[j] = True
                    queue.append(j)

        if len(component) >= min_reports:
            clusters.append(component)

    now = datetime.now(timezone.utc)
    hotspots: list[dict[str, Any]] = []

    for idx, cluster in enumerate(clusters, start=1):
        center_lat = sum(item["latitude"] for item in cluster) / len(cluster)
        center_lng = sum(item["longitude"] for item in cluster) / len(cluster)

        unresolved = [item for item in cluster if item["status"] != "Resolved"]
        resolved_count = len(cluster) - len(unresolved)

        dates = [d for d in (_parse_dt(item.get("reportedAt")) for item in cluster) if d is not None]
        most_recent = max(dates) if dates else now
        oldest = min(dates) if dates else now
        span_days = max(0, (most_recent - oldest).days)
        oldest_unresolved_age_days = max(
            [
                max(0, (now - d).days)
                for item in unresolved
                if (d := _parse_dt(item.get("reportedAt"))) is not None
            ],
            default=0,
        )

        max_incident_weight = max(PRIORITY_WEIGHT.get(item["priority"], 1) for item in cluster)

        # Priority level combines unresolved count, incident severity, and age
        score = len(unresolved) * 2 + max_incident_weight + (2 if oldest_unresolved_age_days >= 7 else 0)
        if len(unresolved) == 0:
            priority_level = "Low"
        elif score >= 10 or (max_incident_weight == 4 and len(unresolved) >= 2):
            priority_level = "Critical"
        elif score >= 7 or len(unresolved) >= 3:
            priority_level = "High"
        elif score >= 4:
            priority_level = "Medium"
        else:
            priority_level = "Low"

        category_counts = dict(Counter(item["category"] for item in cluster))
        location_names = [item["locationName"] for item in cluster if item.get("locationName")]
        primary_location = Counter(location_names).most_common(1)[0][0] if location_names else "Clustered Sector"

        hotspots.append(
            {
                "id": f"HOTSPOT-{idx:03d}",
                "label": primary_location,
                "centerLatitude": round(center_lat, 6),
                "centerLongitude": round(center_lng, 6),
                "radiusMeters": radius_meters,
                "totalReports": len(cluster),
                "unresolvedReports": len(unresolved),
                "resolvedReports": resolved_count,
                "mostRecentReportAt": most_recent.isoformat(),
                "oldestReportAt": oldest.isoformat(),
                "recurrenceSpanDays": span_days,
                "isRecurring": len(cluster) >= 3 or span_days >= 1,
                "oldestUnresolvedAgeDays": oldest_unresolved_age_days,
                "priorityLevel": priority_level,
                "categories": category_counts,
                "incidentIds": [item["id"] for item in cluster],
            }
        )

    hotspots.sort(
        key=lambda h: (
            PRIORITY_WEIGHT.get(h["priorityLevel"], 0),
            h["unresolvedReports"],
            h["totalReports"],
        ),
        reverse=True,
    )
    return hotspots


def compute_analytics(
    incidents: list[dict[str, Any]],
    hotspots: list[dict[str, Any]],
) -> dict[str, Any]:
    total = len(incidents)
    status_counts = {
        "Reported": 0,
        "Under Verification": 0,
        "Verified": 0,
        "Cleanup In Progress": 0,
        "Resolved": 0,
    }
    category_counts: dict[str, int] = {}
    area_map: dict[str, dict[str, Any]] = {}
    monthly_map: dict[str, dict[str, int]] = {}
    cleanup_durations_hours: list[float] = []

    for inc in incidents:
        st = inc.get("status", "Reported")
        status_counts[st] = status_counts.get(st, 0) + 1

        cat = inc.get("category", "Other")
        category_counts[cat] = category_counts.get(cat, 0) + 1

        area = inc.get("zoneName") or inc.get("locationName") or "Unspecified Area"
        if area not in area_map:
            area_map[area] = {"area": area, "total": 0, "open": 0, "resolved": 0}
        area_map[area]["total"] += 1
        if st == "Resolved":
            area_map[area]["resolved"] += 1
        else:
            area_map[area]["open"] += 1

        reported_dt = _parse_dt(inc.get("reportedAt"))
        if reported_dt:
            month_key = reported_dt.strftime("%Y-%m")
            if month_key not in monthly_map:
                monthly_map[month_key] = {"reports": 0, "resolved": 0}
            monthly_map[month_key]["reports"] += 1
            if st == "Resolved":
                monthly_map[month_key]["resolved"] += 1

        if st == "Resolved":
            completed_iso = (inc.get("cleanupEvidence") or {}).get("completedAt") or inc.get("updatedAt")
            completed_dt = _parse_dt(completed_iso)
            if reported_dt and completed_dt and completed_dt >= reported_dt:
                hours = (completed_dt - reported_dt).total_seconds() / 3600.0
                cleanup_durations_hours.append(round(hours, 2))

    open_incidents = total - status_counts["Resolved"]
    avg_cleanup_hours = (
        round(sum(cleanup_durations_hours) / len(cleanup_durations_hours), 1)
        if cleanup_durations_hours
        else None
    )

    monthly_trends = [
        {
            "month": month_key,
            "reports": counts["reports"],
            "resolved": counts["resolved"],
        }
        for month_key, counts in sorted(monthly_map.items())
    ]

    area_distribution = sorted(
        area_map.values(), key=lambda x: (x["open"], x["total"]), reverse=True
    )

    return {
        "totalReports": total,
        "openIncidents": open_incidents,
        "verifiedIncidents": status_counts["Verified"],
        "cleanupInProgress": status_counts["Cleanup In Progress"],
        "resolvedIncidents": status_counts["Resolved"],
        "potentialHotspots": len(hotspots),
        "avgCleanupHours": avg_cleanup_hours,
        "resolvedWithTimestamps": len(cleanup_durations_hours),
        "completionRatePercent": round((status_counts["Resolved"] / total) * 100) if total > 0 else 0,
        "statusDistribution": [
            {"name": k, "count": v} for k, v in status_counts.items()
        ],
        "categoryDistribution": [
            {"name": k, "count": v} for k, v in category_counts.items()
        ],
        "areaDistribution": area_distribution,
        "monthlyTrends": monthly_trends,
    }
