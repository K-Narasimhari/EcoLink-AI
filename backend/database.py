import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent
DATA_DIR = BACKEND_DIR / "data"
UPLOADS_DIR = BACKEND_DIR / "uploads"
DEFAULT_DB_PATH = DATA_DIR / "ecolink.db"

_db_path_override: Path | None = None


def set_db_path(path: Path | None) -> None:
    """Allow tests to point the database to a temporary file."""
    global _db_path_override
    _db_path_override = path


def get_db_path() -> Path:
    return _db_path_override or DEFAULT_DB_PATH


def get_connection() -> sqlite3.Connection:
    db_path = get_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    with get_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS incidents (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                priority TEXT NOT NULL,
                status TEXT NOT NULL,
                verification_status TEXT NOT NULL,
                location_name TEXT NOT NULL,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                gps_accuracy_meters REAL,
                location_source TEXT NOT NULL DEFAULT 'manual',
                zone_name TEXT,
                reported_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                image_url TEXT,
                after_image_url TEXT,
                reporter_name TEXT NOT NULL,
                reporter_contact TEXT,
                reporting_mode TEXT NOT NULL DEFAULT 'direct',
                ai_analysis_json TEXT,
                verification_evidence_json TEXT,
                cleanup_evidence_json TEXT,
                activity_log_json TEXT NOT NULL,
                is_demo_data INTEGER NOT NULL DEFAULT 0,
                reporter_user_id TEXT
            )
            """
        )
        # Safe non-destructive migration for existing databases
        cols = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(incidents)").fetchall()
        }
        if "reporter_user_id" not in cols:
            conn.execute("ALTER TABLE incidents ADD COLUMN reporter_user_id TEXT")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1,
                must_change_password INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                csrf_token TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                revoked INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS follow_up_requests (
                id TEXT PRIMARY KEY,
                incident_id TEXT NOT NULL,
                resident_user_id TEXT NOT NULL,
                request_type TEXT NOT NULL,
                reason TEXT NOT NULL,
                description TEXT,
                evidence_path TEXT,
                status TEXT NOT NULL DEFAULT 'Pending',
                officer_response TEXT,
                assigned_officer_id TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                resolved_at TEXT,
                FOREIGN KEY(incident_id) REFERENCES incidents(id),
                FOREIGN KEY(resident_user_id) REFERENCES users(id)
            )
            """
        )
        conn.commit()


def _parse_json_field(raw: str | None) -> Any:
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def row_to_incident(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"],
        "category": row["category"],
        "priority": row["priority"],
        "status": row["status"],
        "verificationStatus": row["verification_status"],
        "locationName": row["location_name"],
        "latitude": row["latitude"],
        "longitude": row["longitude"],
        "gpsAccuracyMeters": row["gps_accuracy_meters"],
        "locationSource": row["location_source"],
        "zoneName": row["zone_name"],
        "reportedAt": row["reported_at"],
        "updatedAt": row["updated_at"],
        "imageUrl": row["image_url"],
        "afterImageUrl": row["after_image_url"],
        "reporterName": row["reporter_name"],
        "reporterContact": row["reporter_contact"],
        "reporterUserId": row["reporter_user_id"] if "reporter_user_id" in row.keys() else None,
        "reportingMode": row["reporting_mode"],
        "aiAnalysis": _parse_json_field(row["ai_analysis_json"]),
        "verificationEvidence": _parse_json_field(row["verification_evidence_json"]),
        "cleanupEvidence": _parse_json_field(row["cleanup_evidence_json"]),
        "activityLog": _parse_json_field(row["activity_log_json"]) or [],
        "isDemoData": bool(row["is_demo_data"]),
    }


def list_incidents(
    include_demo: bool = False,
    reporter_user_id: str | None = None,
) -> list[dict[str, Any]]:
    with get_connection() as conn:
        if reporter_user_id:
            if include_demo:
                rows = conn.execute(
                    "SELECT * FROM incidents WHERE reporter_user_id = ? OR is_demo_data = 1 ORDER BY reported_at DESC",
                    (reporter_user_id,),
                ).fetchall()
            else:
                rows = conn.execute(
                    "SELECT * FROM incidents WHERE is_demo_data = 0 AND reporter_user_id = ? ORDER BY reported_at DESC",
                    (reporter_user_id,),
                ).fetchall()
        elif include_demo:
            rows = conn.execute(
                "SELECT * FROM incidents ORDER BY reported_at DESC"
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM incidents WHERE is_demo_data = 0 ORDER BY reported_at DESC"
            ).fetchall()
    return [row_to_incident(r) for r in rows]


def get_incident(incident_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM incidents WHERE id = ?", (incident_id,)
        ).fetchone()
    return row_to_incident(row) if row else None


def find_recent_duplicate(
    title: str,
    latitude: float,
    longitude: float,
    window_seconds: int = 30,
) -> dict[str, Any] | None:
    """Prevent accidental duplicate submissions with identical title and near-identical coordinates."""
    now = datetime.now(timezone.utc)
    with get_connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM incidents
            WHERE is_demo_data = 0 AND LOWER(TRIM(title)) = LOWER(TRIM(?))
            ORDER BY reported_at DESC LIMIT 5
            """,
            (title,),
        ).fetchall()

    for row in rows:
        if (
            abs(row["latitude"] - latitude) < 0.0001
            and abs(row["longitude"] - longitude) < 0.0001
        ):
            try:
                reported = datetime.fromisoformat(row["reported_at"].replace("Z", "+00:00"))
                if reported.tzinfo is None:
                    reported = reported.replace(tzinfo=timezone.utc)
                if (now - reported).total_seconds() <= window_seconds:
                    return row_to_incident(row)
            except ValueError:
                continue
    return None


def _next_incident_id(conn: sqlite3.Connection) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"ECO-{year}-"
    rows = conn.execute(
        "SELECT id FROM incidents WHERE id LIKE ?", (f"{prefix}%",)
    ).fetchall()
    max_num = 0
    for r in rows:
        suffix = r["id"].replace(prefix, "", 1)
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1:03d}"


def create_incident(payload: dict[str, Any]) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    reported_at = payload.get("reportedAt") or now_iso

    with get_connection() as conn:
        incident_id = _next_incident_id(conn)
        initial_log = [
            {
                "id": f"log-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
                "timestamp": now_iso,
                "action": "Incident Reported",
                "actor": payload["reporterName"],
                "role": payload.get("reporterRole") or "Community Reporter",
                "notes": (
                    "Submitted via EcoLink AI-powered reporting workflow."
                    if payload.get("reportingMode") == "ai"
                    else "Submitted via EcoLink direct image upload workflow."
                ),
                "newStatus": "Reported",
            }
        ]

        conn.execute(
            """
            INSERT INTO incidents (
                id, title, description, category, priority, status, verification_status,
                location_name, latitude, longitude, gps_accuracy_meters, location_source,
                zone_name, reported_at, updated_at, image_url, after_image_url,
                reporter_name, reporter_contact, reporting_mode, ai_analysis_json,
                verification_evidence_json, cleanup_evidence_json, activity_log_json, is_demo_data,
                reporter_user_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                incident_id,
                payload["title"],
                payload["description"],
                payload["category"],
                payload["priority"],
                "Reported",
                "Pending Review",
                payload["locationName"],
                payload["latitude"],
                payload["longitude"],
                payload.get("gpsAccuracyMeters"),
                payload.get("locationSource", "manual"),
                payload.get("zoneName"),
                reported_at,
                now_iso,
                payload.get("imageUrl"),
                None,
                payload["reporterName"],
                payload.get("reporterContact"),
                payload.get("reportingMode", "direct"),
                json.dumps(payload["aiAnalysis"]) if payload.get("aiAnalysis") else None,
                None,
                None,
                json.dumps(initial_log),
                0,
                payload.get("reporterUserId"),
            ),
        )
        conn.commit()
    created = get_incident(incident_id)
    assert created is not None
    return created


def update_incident_status(
    incident_id: str,
    new_status: str,
    actor: str,
    role: str,
    notes: str | None = None,
) -> dict[str, Any] | None:
    existing = get_incident(incident_id)
    if not existing:
        return None

    now_iso = datetime.now(timezone.utc).isoformat()
    log_entry = {
        "id": f"log-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "timestamp": now_iso,
        "action": f"Status Changed to {new_status}",
        "actor": actor,
        "role": role,
        "notes": notes or f"Status updated to {new_status}.",
        "previousStatus": existing["status"],
        "newStatus": new_status,
    }
    activity_log = [log_entry, *existing["activityLog"]]

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE incidents
            SET status = ?, updated_at = ?, activity_log_json = ?
            WHERE id = ?
            """,
            (new_status, now_iso, json.dumps(activity_log), incident_id),
        )
        conn.commit()
    return get_incident(incident_id)


def verify_incident(
    incident_id: str,
    evidence: dict[str, Any],
    actor: str,
    role: str,
) -> dict[str, Any] | None:
    existing = get_incident(incident_id)
    if not existing:
        return None

    now_iso = datetime.now(timezone.utc).isoformat()
    full_evidence = {
        **evidence,
        "verifiedBy": actor,
        "verifiedAt": now_iso,
    }
    log_entry = {
        "id": f"log-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "timestamp": now_iso,
        "action": "Incident Formally Verified",
        "actor": actor,
        "role": role,
        "notes": evidence.get("notes") or "Field verification checklist completed and signed off.",
        "previousStatus": existing["status"],
        "newStatus": "Verified",
    }
    activity_log = [log_entry, *existing["activityLog"]]

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE incidents
            SET status = 'Verified',
                verification_status = 'Verified Legitimate',
                verification_evidence_json = ?,
                updated_at = ?,
                activity_log_json = ?
            WHERE id = ?
            """,
            (json.dumps(full_evidence), now_iso, json.dumps(activity_log), incident_id),
        )
        conn.commit()
    return get_incident(incident_id)


def submit_cleanup_evidence(
    incident_id: str,
    evidence: dict[str, Any],
    actor: str,
    role: str,
    resolve: bool = False,
    reviewer_comments: str | None = None,
) -> dict[str, Any] | None:
    existing = get_incident(incident_id)
    if not existing:
        return None

    now_iso = datetime.now(timezone.utc).isoformat()
    merged_evidence = {
        **(existing.get("cleanupEvidence") or {}),
        **evidence,
    }
    after_url = evidence.get("afterPhotoUrl") or existing.get("afterImageUrl")
    new_status = existing["status"]
    activity_log = list(existing["activityLog"])

    evidence_log = {
        "id": f"log-{int(datetime.now(timezone.utc).timestamp() * 1000)}",
        "timestamp": now_iso,
        "action": "Cleanup Evidence Submitted",
        "actor": actor,
        "role": role,
        "notes": f"Remediation details submitted by {evidence.get('contractorOrCrew') or actor}.",
        "previousStatus": existing["status"],
        "newStatus": existing["status"],
    }
    activity_log.insert(0, evidence_log)

    if resolve:
        new_status = "Resolved"
        merged_evidence["verifiedByReviewer"] = True
        merged_evidence["reviewerComments"] = (
            reviewer_comments or "Site restoration verified and resolved."
        )
        merged_evidence["completedAt"] = merged_evidence.get("completedAt") or now_iso
        resolve_log = {
            "id": f"log-{int(datetime.now(timezone.utc).timestamp() * 1000) + 1}",
            "timestamp": now_iso,
            "action": "Cleanup Resolution Verified & Closed",
            "actor": actor,
            "role": role,
            "notes": merged_evidence["reviewerComments"],
            "previousStatus": existing["status"],
            "newStatus": "Resolved",
        }
        activity_log.insert(0, resolve_log)

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE incidents
            SET status = ?,
                after_image_url = ?,
                cleanup_evidence_json = ?,
                updated_at = ?,
                activity_log_json = ?
            WHERE id = ?
            """,
            (
                new_status,
                after_url,
                json.dumps(merged_evidence),
                now_iso,
                json.dumps(activity_log),
                incident_id,
            ),
        )
        conn.commit()
    return get_incident(incident_id)


def row_to_user(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "fullName": row["full_name"],
        "email": row["email"],
        "role": row["role"],
        "isActive": bool(row["is_active"]),
        "mustChangePassword": bool(row["must_change_password"]),
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def create_user(
    full_name: str,
    email: str,
    password_hash: str,
    role: str,
    must_change_password: bool = False,
) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    user_id = f"USR-{uuid.uuid4().hex[:8].upper()}"
    normalized_email = email.strip().lower()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO users (
                id, full_name, email, password_hash, role,
                is_active, must_change_password, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
            """,
            (
                user_id,
                full_name.strip(),
                normalized_email,
                password_hash,
                role,
                1 if must_change_password else 0,
                now_iso,
                now_iso,
            ),
        )
        conn.commit()
    created = get_user_by_id(user_id)
    assert created is not None
    return created


def get_user_by_email(email: str) -> sqlite3.Row | None:
    normalized = email.strip().lower()
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM users WHERE email = ?", (normalized,)
        ).fetchone()


def get_user_by_id(user_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()
    return row_to_user(row) if row else None


def get_user_row_by_id(user_id: str) -> sqlite3.Row | None:
    with get_connection() as conn:
        return conn.execute(
            "SELECT * FROM users WHERE id = ?", (user_id,)
        ).fetchone()


def count_admins() -> int:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'"
        ).fetchone()
    return int(row["cnt"]) if row else 0


def list_users(search: str | None = None) -> list[dict[str, Any]]:
    with get_connection() as conn:
        if search and search.strip():
            pattern = f"%{search.strip().lower()}%"
            rows = conn.execute(
                """
                SELECT * FROM users
                WHERE LOWER(full_name) LIKE ? OR LOWER(email) LIKE ?
                ORDER BY created_at DESC
                """,
                (pattern, pattern),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM users ORDER BY created_at DESC"
            ).fetchall()
    return [row_to_user(r) for r in rows]


def update_user_active_status(user_id: str, is_active: bool) -> dict[str, Any] | None:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            "UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?",
            (1 if is_active else 0, now_iso, user_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            return None
    if not is_active:
        revoke_user_sessions(user_id)
    return get_user_by_id(user_id)


def update_user_password(
    user_id: str,
    password_hash: str,
    must_change_password: bool = False,
) -> dict[str, Any] | None:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        cur = conn.execute(
            """
            UPDATE users
            SET password_hash = ?, must_change_password = ?, updated_at = ?
            WHERE id = ?
            """,
            (password_hash, 1 if must_change_password else 0, now_iso, user_id),
        )
        conn.commit()
        if cur.rowcount == 0:
            return None
    return get_user_by_id(user_id)


def create_session(
    session_id: str,
    user_id: str,
    csrf_token: str,
    expires_at_iso: str,
) -> None:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO sessions (id, user_id, csrf_token, expires_at, revoked, created_at)
            VALUES (?, ?, ?, ?, 0, ?)
            """,
            (session_id, user_id, csrf_token, expires_at_iso, now_iso),
        )
        conn.commit()


def get_session_with_user(session_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT s.id AS session_id, s.csrf_token, s.expires_at, s.revoked,
                   u.id, u.full_name, u.email, u.role, u.is_active,
                   u.must_change_password, u.created_at, u.updated_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.id = ?
            """,
            (session_id,),
        ).fetchone()
    if not row or row["revoked"]:
        return None
    try:
        expires_dt = datetime.fromisoformat(row["expires_at"].replace("Z", "+00:00"))
        if expires_dt.tzinfo is None:
            expires_dt = expires_dt.replace(tzinfo=timezone.utc)
        if expires_dt <= datetime.now(timezone.utc):
            return None
    except ValueError:
        return None

    return {
        "sessionId": row["session_id"],
        "csrfToken": row["csrf_token"],
        "expiresAt": row["expires_at"],
        "user": row_to_user(row),
    }


def revoke_session(session_id: str) -> None:
    with get_connection() as conn:
        conn.execute("UPDATE sessions SET revoked = 1 WHERE id = ?", (session_id,))
        conn.commit()


def revoke_user_sessions(user_id: str) -> None:
    with get_connection() as conn:
        conn.execute("UPDATE sessions SET revoked = 1 WHERE user_id = ?", (user_id,))
        conn.commit()


def _row_to_follow_up(row: sqlite3.Row) -> dict[str, Any]:
    keys = set(row.keys())
    return {
        "id": row["id"],
        "incidentId": row["incident_id"],
        "residentUserId": row["resident_user_id"],
        "requestType": row["request_type"],
        "reason": row["reason"],
        "description": row["description"],
        "evidencePath": row["evidence_path"],
        "status": row["status"],
        "officerResponse": row["officer_response"],
        "assignedOfficerId": row["assigned_officer_id"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "resolvedAt": row["resolved_at"],
        "incidentTitle": row["incident_title"] if "incident_title" in keys else None,
        "incidentLocation": row["incident_location"] if "incident_location" in keys else None,
        "incidentStatus": row["incident_status"] if "incident_status" in keys else None,
        "incidentCategory": row["incident_category"] if "incident_category" in keys else None,
        "incidentPriority": row["incident_priority"] if "incident_priority" in keys else None,
        "residentName": row["resident_name"] if "resident_name" in keys else None,
        "assignedOfficerName": row["assigned_officer_name"] if "assigned_officer_name" in keys else None,
    }


def _next_follow_up_id(conn: sqlite3.Connection) -> str:
    year = datetime.now(timezone.utc).year
    prefix = f"FUP-{year}-"
    rows = conn.execute(
        "SELECT id FROM follow_up_requests WHERE id LIKE ?", (f"{prefix}%",)
    ).fetchall()
    max_num = 0
    for r in rows:
        suffix = r["id"].replace(prefix, "", 1)
        if suffix.isdigit():
            max_num = max(max_num, int(suffix))
    return f"{prefix}{max_num + 1:03d}"


def find_active_follow_up_request(
    incident_id: str,
    request_type: str,
) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT * FROM follow_up_requests
            WHERE incident_id = ?
              AND request_type = ?
              AND status NOT IN ('Resolved', 'Closed')
            ORDER BY created_at DESC LIMIT 1
            """,
            (incident_id, request_type),
        ).fetchone()
    return _row_to_follow_up(row) if row else None


def create_follow_up_request(
    incident_id: str,
    resident_user_id: str,
    request_type: str,
    reason: str,
    description: str | None = None,
    evidence_path: str | None = None,
) -> dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    with get_connection() as conn:
        req_id = _next_follow_up_id(conn)
        conn.execute(
            """
            INSERT INTO follow_up_requests (
                id, incident_id, resident_user_id, request_type, reason,
                description, evidence_path, status, officer_response,
                assigned_officer_id, created_at, updated_at, resolved_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', NULL, NULL, ?, ?, NULL)
            """,
            (
                req_id,
                incident_id,
                resident_user_id,
                request_type,
                reason.strip(),
                description.strip() if description else None,
                evidence_path,
                now_iso,
                now_iso,
            ),
        )
        conn.commit()
    created = get_follow_up_request(req_id)
    assert created is not None
    return created


def get_follow_up_request(request_id: str) -> dict[str, Any] | None:
    with get_connection() as conn:
        row = conn.execute(
            """
            SELECT f.*,
                   i.title AS incident_title,
                   i.location_name AS incident_location,
                   i.status AS incident_status,
                   i.category AS incident_category,
                   i.priority AS incident_priority,
                   ru.full_name AS resident_name,
                   ou.full_name AS assigned_officer_name
            FROM follow_up_requests f
            LEFT JOIN incidents i ON i.id = f.incident_id
            LEFT JOIN users ru ON ru.id = f.resident_user_id
            LEFT JOIN users ou ON ou.id = f.assigned_officer_id
            WHERE f.id = ?
            """,
            (request_id,),
        ).fetchone()
    return _row_to_follow_up(row) if row else None


def list_follow_up_requests(
    resident_user_id: str | None = None,
    status: str | None = None,
    incident_id: str | None = None,
    request_type: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
) -> list[dict[str, Any]]:
    clauses: list[str] = []
    params: list[Any] = []

    if resident_user_id:
        clauses.append("f.resident_user_id = ?")
        params.append(resident_user_id)
    if status and status != "All":
        clauses.append("f.status = ?")
        params.append(status)
    if incident_id and incident_id.strip():
        clauses.append("LOWER(f.incident_id) LIKE ?")
        params.append(f"%{incident_id.strip().lower()}%")
    if request_type and request_type != "All":
        clauses.append("f.request_type = ?")
        params.append(request_type)
    if date_from:
        clauses.append("substr(f.created_at, 1, 10) >= ?")
        params.append(date_from)
    if date_to:
        clauses.append("substr(f.created_at, 1, 10) <= ?")
        params.append(date_to)

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    query = f"""
        SELECT f.*,
               i.title AS incident_title,
               i.location_name AS incident_location,
               i.status AS incident_status,
               i.category AS incident_category,
               i.priority AS incident_priority,
               ru.full_name AS resident_name,
               ou.full_name AS assigned_officer_name
        FROM follow_up_requests f
        LEFT JOIN incidents i ON i.id = f.incident_id
        LEFT JOIN users ru ON ru.id = f.resident_user_id
        LEFT JOIN users ou ON ou.id = f.assigned_officer_id
        {where_sql}
        ORDER BY f.created_at DESC
    """
    with get_connection() as conn:
        rows = conn.execute(query, tuple(params)).fetchall()
    return [_row_to_follow_up(r) for r in rows]


def update_follow_up_request(
    request_id: str,
    status: str,
    officer_response: str | None,
    officer_user_id: str,
) -> dict[str, Any] | None:
    existing = get_follow_up_request(request_id)
    if not existing:
        return None

    now_iso = datetime.now(timezone.utc).isoformat()
    resolved_at = (
        existing["resolvedAt"] or now_iso
        if status in {"Resolved", "Closed"}
        else None
    )
    response_text = (
        officer_response.strip()
        if officer_response is not None and officer_response.strip()
        else existing["officerResponse"]
    )

    with get_connection() as conn:
        conn.execute(
            """
            UPDATE follow_up_requests
            SET status = ?,
                officer_response = ?,
                assigned_officer_id = ?,
                updated_at = ?,
                resolved_at = ?
            WHERE id = ?
            """,
            (
                status,
                response_text,
                officer_user_id,
                now_iso,
                resolved_at,
                request_id,
            ),
        )
        conn.commit()
    return get_follow_up_request(request_id)
