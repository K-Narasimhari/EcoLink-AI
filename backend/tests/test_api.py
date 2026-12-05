import asyncio
import io
from pathlib import Path

import httpx
import pytest
from PIL import Image

from backend import auth, database, main


@pytest.fixture()
def api_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_ecolink.db"
    uploads_dir = tmp_path / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    database.set_db_path(db_file)
    monkeypatch.setattr(database, "UPLOADS_DIR", uploads_dir)
    database.init_db()
    yield
    database.set_db_path(None)


def _run(coro):
    return asyncio.run(coro)


def _client() -> httpx.AsyncClient:
    return httpx.AsyncClient(
        transport=httpx.ASGITransport(app=main.app),
        base_url="http://testserver",
    )


def _make_png_bytes() -> bytes:
    img = Image.new("RGB", (64, 64), color=(34, 139, 34))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


async def _login_headers(client: httpx.AsyncClient, email: str, password: str) -> dict[str, str]:
    res = await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert res.status_code == 200
    csrf = res.json()["csrfToken"]
    return {"X-CSRF-Token": csrf}


def _seed_admin(email: str = "admin@ecolink.local", password: str = "AdminPass123") -> dict:
    return database.create_user(
        full_name="System Admin",
        email=email,
        password_hash=auth.hash_password(password),
        role="admin",
        must_change_password=False,
    )


def test_health_endpoint(api_env):
    async def _test():
        async with _client() as client:
            res = await client.get("/health")
            assert res.status_code == 200
            data = res.json()
            assert data["status"] == "healthy"
            assert data["ai_provider"] == "gemini"
            assert data["database"] == "sqlite"

    _run(_test())


def test_unauthenticated_access_rejected(api_env):
    async def _test():
        async with _client() as client:
            assert (await client.get("/api/v1/auth/me")).status_code == 401
            assert (await client.get("/api/v1/incidents")).status_code == 401
            assert (await client.get("/api/v1/admin/users")).status_code == 401
            assert (
                await client.post(
                    "/api/v1/incidents",
                    json={
                        "title": "Test incident",
                        "description": "Test description length",
                        "category": "Plastic",
                        "priority": "Low",
                        "locationName": "Test Street",
                        "latitude": 12.97,
                        "longitude": 77.59,
                    },
                )
            ).status_code == 401

    _run(_test())


def test_resident_registration_login_and_password_hashing(api_env):
    async def _test():
        async with _client() as client:
            # Invalid email & weak password
            bad_email = await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident One",
                    "email": "not-an-email",
                    "password": "Password1",
                },
            )
            assert bad_email.status_code == 400

            weak_pw = await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident One",
                    "email": "res1@ecolink.local",
                    "password": "weak",
                },
            )
            assert weak_pw.status_code == 400 or weak_pw.status_code == 422

            # Valid registration (even if client tries to sneak a role, it is ignored)
            ok = await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident One",
                    "email": "res1@ecolink.local",
                    "password": "Password1",
                    "role": "admin",
                },
            )
            assert ok.status_code == 201
            assert ok.json()["user"]["role"] == "resident"

            # Verify password is stored hashed, not plaintext
            row = database.get_user_by_email("res1@ecolink.local")
            assert row is not None
            assert row["password_hash"] != "Password1"
            assert row["password_hash"].startswith("scrypt$")
            assert auth.verify_password("Password1", row["password_hash"])

            # Duplicate email rejected
            dup = await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident One Dup",
                    "email": "res1@ecolink.local",
                    "password": "Password1",
                },
            )
            assert dup.status_code == 409

            # Wrong password rejected
            bad_login = await client.post(
                "/api/v1/auth/login",
                json={"email": "res1@ecolink.local", "password": "WrongPassword1"},
            )
            assert bad_login.status_code == 401

            # Successful login + /me + logout invalidation
            headers = await _login_headers(client, "res1@ecolink.local", "Password1")
            me = await client.get("/api/v1/auth/me")
            assert me.status_code == 200
            assert me.json()["user"]["role"] == "resident"

            # Resident cannot access admin endpoints
            assert (await client.get("/api/v1/admin/users")).status_code == 403
            assert (
                await client.post(
                    "/api/v1/admin/users",
                    headers=headers,
                    json={
                        "fullName": "Fake Officer",
                        "email": "fakeoff@ecolink.local",
                        "temporaryPassword": "OfficerPass1",
                    },
                )
            ).status_code == 403

            # Logout invalidates session
            logout_res = await client.post("/api/v1/auth/logout", headers=headers)
            assert logout_res.status_code == 200
            assert (await client.get("/api/v1/auth/me")).status_code == 401

    _run(_test())


def test_admin_officer_creation_deactivation_and_rbac(api_env):
    _seed_admin()

    async def _test():
        async with _client() as client:
            admin_headers = await _login_headers(client, "admin@ecolink.local", "AdminPass123")

            # Admin creates Municipal Officer
            create_off = await client.post(
                "/api/v1/admin/users",
                headers=admin_headers,
                json={
                    "fullName": "Officer Marcus",
                    "email": "officer@ecolink.local",
                    "temporaryPassword": "OfficerPass1",
                },
            )
            assert create_off.status_code == 201
            officer = create_off.json()["user"]
            assert officer["role"] == "officer"
            assert officer["mustChangePassword"] is True
            assert "password_hash" not in officer

            # Admin lists users
            users_res = await client.get("/api/v1/admin/users", headers=admin_headers)
            assert users_res.status_code == 200
            assert users_res.json()["count"] == 2

            # Logout admin, login as Officer
            await client.post("/api/v1/auth/logout", headers=admin_headers)
            off_headers = await _login_headers(client, "officer@ecolink.local", "OfficerPass1")

            # Officer CANNOT create another officer or access admin endpoints
            assert (
                await client.post(
                    "/api/v1/admin/users",
                    headers=off_headers,
                    json={
                        "fullName": "Officer Two",
                        "email": "officer2@ecolink.local",
                        "temporaryPassword": "OfficerPass2",
                    },
                )
            ).status_code == 403

            # Admin deactivates officer -> officer login and session rejected
            await client.post("/api/v1/auth/logout", headers=off_headers)
            admin_headers = await _login_headers(client, "admin@ecolink.local", "AdminPass123")
            deact = await client.patch(
                f"/api/v1/admin/users/{officer['id']}/status",
                headers=admin_headers,
                json={"isActive": False},
            )
            assert deact.status_code == 200
            assert deact.json()["user"]["isActive"] is False

            await client.post("/api/v1/auth/logout", headers=admin_headers)
            blocked_login = await client.post(
                "/api/v1/auth/login",
                json={"email": "officer@ecolink.local", "password": "OfficerPass1"},
            )
            assert blocked_login.status_code == 403

    _run(_test())


def test_upload_gemini_and_incident_ownership_rbac(
    api_env, monkeypatch: pytest.MonkeyPatch
):
    _seed_admin()

    async def fake_analyze(contents: bytes, mime_type: str):
        return main.WasteAnalysisResult(
            category="plastic",
            item="plastic bottles and packaging",
            accumulation_type="accumulated_waste",
            environmental_concerns="Risk of stormwater drain blockage.",
            is_recyclable=True,
            is_compostable=False,
            requires_special_disposal=False,
            suggested_disposal_method="Collect and route to municipal plastics recycling.",
            confidence=0.88,
            uncertainty_note=None,
            disclaimer="AI observation only — requires human/municipal verification.",
        )

    monkeypatch.setattr(main, "analyze_with_gemini", fake_analyze)

    async def _test():
        async with _client() as client:
            # Admin creates Officer
            admin_headers = await _login_headers(client, "admin@ecolink.local", "AdminPass123")
            await client.post(
                "/api/v1/admin/users",
                headers=admin_headers,
                json={
                    "fullName": "Officer One",
                    "email": "officer1@ecolink.local",
                    "temporaryPassword": "OfficerPass1",
                },
            )
            await client.post("/api/v1/auth/logout", headers=admin_headers)

            # Register two residents
            await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident A",
                    "email": "resa@ecolink.local",
                    "password": "Password1",
                },
            )
            await client.post(
                "/api/v1/auth/register",
                json={
                    "fullName": "Resident B",
                    "email": "resb@ecolink.local",
                    "password": "Password1",
                },
            )

            # Resident A uploads image, runs Gemini, and submits 2 nearby reports
            res_a_headers = await _login_headers(client, "resa@ecolink.local", "Password1")
            png_bytes = _make_png_bytes()
            up_res = await client.post(
                "/api/v1/uploads",
                headers=res_a_headers,
                files={"file": ("waste.png", png_bytes, "image/png")},
            )
            assert up_res.status_code == 200
            img_url = up_res.json()["url"]

            ai_res = await client.post(
                "/api/v1/analyze-waste",
                headers=res_a_headers,
                files={"file": ("waste.png", png_bytes, "image/png")},
            )
            assert ai_res.status_code == 200
            assert ai_res.json()["category"] == "plastic"

            payload_1 = {
                "title": "Plastic bottles near canal gate",
                "description": "Accumulated plastic bottles and wrappers near drainage culvert.",
                "category": "Plastic",
                "priority": "High",
                "locationName": "Canal Gate North",
                "latitude": 12.9716,
                "longitude": 77.5946,
                "gpsAccuracyMeters": 14.5,
                "locationSource": "gps",
                "imageUrl": img_url,
                "reportingMode": "ai",
            }
            r1 = await client.post("/api/v1/incidents", headers=res_a_headers, json=payload_1)
            assert r1.status_code == 201
            inc1 = r1.json()["incident"]
            assert inc1["reporterName"] == "Resident A"

            # Resident A cannot verify or change status
            assert (
                await client.patch(
                    f"/api/v1/incidents/{inc1['id']}/status",
                    headers=res_a_headers,
                    json={"status": "Verified"},
                )
            ).status_code == 403

            # Resident B cannot view Resident A's incident
            await client.post("/api/v1/auth/logout", headers=res_a_headers)
            res_b_headers = await _login_headers(client, "resb@ecolink.local", "Password1")
            assert (await client.get(f"/api/v1/incidents/{inc1['id']}")).status_code == 403
            assert (await client.get("/api/v1/incidents")).json()["count"] == 0

            # Officer can view, verify, update status, and resolve
            await client.post("/api/v1/auth/logout", headers=res_b_headers)
            off_headers = await _login_headers(client, "officer1@ecolink.local", "OfficerPass1")
            assert (await client.get("/api/v1/incidents")).json()["count"] == 1

            verify_res = await client.post(
                f"/api/v1/incidents/{inc1['id']}/verify",
                headers=off_headers,
                json={
                    "checklist": {
                        "photoReviewed": True,
                        "locationConfirmed": True,
                        "wasteCategoryConfirmed": True,
                        "safetyHazardsAssessed": True,
                        "disposalFacilityDesignated": True,
                    },
                    "notes": "Verified on site.",
                },
            )
            assert verify_res.status_code == 200
            assert verify_res.json()["incident"]["status"] == "Verified"

            resolve_res = await client.post(
                f"/api/v1/incidents/{inc1['id']}/cleanup-evidence",
                headers=off_headers,
                json={
                    "afterPhotoUrl": img_url,
                    "contractorOrCrew": "Clean Crew #1",
                    "disposalMethod": "Municipal Recycling",
                    "resolve": True,
                    "reviewerComments": "Cleared.",
                },
            )
            assert resolve_res.status_code == 200
            assert resolve_res.json()["incident"]["status"] == "Resolved"

    _run(_test())


def test_resident_follow_up_delay_and_incomplete_cleanup_workflow(api_env):
    _seed_admin()

    async def _test():
        async with _client() as client:
            # Admin creates Officer
            admin_headers = await _login_headers(client, "admin@ecolink.local", "AdminPass123")
            await client.post(
                "/api/v1/admin/users",
                headers=admin_headers,
                json={
                    "fullName": "Officer Jane",
                    "email": "jane@ecolink.local",
                    "temporaryPassword": "OfficerPass1",
                },
            )
            await client.post("/api/v1/auth/logout", headers=admin_headers)

            # Register two residents
            await client.post(
                "/api/v1/auth/register",
                json={"fullName": "Res One", "email": "r1@ecolink.local", "password": "Password1"},
            )
            await client.post(
                "/api/v1/auth/register",
                json={"fullName": "Res Two", "email": "r2@ecolink.local", "password": "Password1"},
            )

            # Resident 1 creates incident
            r1_headers = await _login_headers(client, "r1@ecolink.local", "Password1")
            png_bytes = _make_png_bytes()
            up_res = await client.post(
                "/api/v1/uploads",
                headers=r1_headers,
                files={"file": ("waste.png", png_bytes, "image/png")},
            )
            img_url = up_res.json()["url"]

            inc_res = await client.post(
                "/api/v1/incidents",
                headers=r1_headers,
                json={
                    "title": "Dumped bags near park bench",
                    "description": "Multiple waste bags left uncollected for days.",
                    "category": "Mixed Waste",
                    "priority": "High",
                    "locationName": "Park North Entrance",
                    "latitude": 12.9716,
                    "longitude": 77.5946,
                    "locationSource": "gps",
                    "imageUrl": img_url,
                    "reportingMode": "direct",
                },
            )
            assert inc_res.status_code == 201
            inc = inc_res.json()["incident"]

            # Cannot flag incomplete_cleanup before incident is Resolved
            bad_inc_flag = await client.post(
                "/api/v1/follow-ups",
                headers=r1_headers,
                json={
                    "incidentId": inc["id"],
                    "requestType": "incomplete_cleanup",
                    "reason": "Waste is still present",
                },
            )
            assert bad_inc_flag.status_code == 400

            # Resident 1 submits delay_escalation
            delay_res = await client.post(
                "/api/v1/follow-ups",
                headers=r1_headers,
                json={
                    "incidentId": inc["id"],
                    "requestType": "delay_escalation",
                    "reason": "Cleanup has not started",
                    "description": "Reported 4 days ago with no crew visit.",
                },
            )
            assert delay_res.status_code == 201
            delay_req = delay_res.json()["followUp"]
            assert delay_req["status"] == "Pending"

            # Original incident status must NOT change automatically
            assert (await client.get(f"/api/v1/incidents/{inc['id']}")).json()["incident"]["status"] == "Reported"

            # Duplicate active delay request rejected
            dup_delay = await client.post(
                "/api/v1/follow-ups",
                headers=r1_headers,
                json={
                    "incidentId": inc["id"],
                    "requestType": "delay_escalation",
                    "reason": "No update received",
                },
            )
            assert dup_delay.status_code == 409

            # Resident 2 cannot submit follow-up on Resident 1's incident or view it
            await client.post("/api/v1/auth/logout", headers=r1_headers)
            r2_headers = await _login_headers(client, "r2@ecolink.local", "Password1")
            assert (
                await client.post(
                    "/api/v1/follow-ups",
                    headers=r2_headers,
                    json={
                        "incidentId": inc["id"],
                        "requestType": "delay_escalation",
                        "reason": "Cleanup has not started",
                    },
                )
            ).status_code == 403
            assert (await client.get("/api/v1/follow-ups")).json()["count"] == 0

            # Officer updates and resolves the delay request, and resolves the incident
            await client.post("/api/v1/auth/logout", headers=r2_headers)
            off_headers = await _login_headers(client, "jane@ecolink.local", "OfficerPass1")
            assert (await client.get("/api/v1/follow-ups")).json()["count"] == 1

            upd_fup = await client.patch(
                f"/api/v1/follow-ups/{delay_req['id']}",
                headers=off_headers,
                json={
                    "status": "Resolved",
                    "officerResponse": "Crew dispatched and site cleared.",
                },
            )
            assert upd_fup.status_code == 200
            assert upd_fup.json()["followUp"]["status"] == "Resolved"
            assert upd_fup.json()["followUp"]["resolvedAt"] is not None

            await client.post(
                f"/api/v1/incidents/{inc['id']}/cleanup-evidence",
                headers=off_headers,
                json={
                    "afterPhotoUrl": img_url,
                    "contractorOrCrew": "Crew #2",
                    "disposalMethod": "Municipal Landfill",
                    "resolve": True,
                    "reviewerComments": "Site cleared.",
                },
            )

            # Resident 1 can now flag incomplete_cleanup on Resolved incident
            await client.post("/api/v1/auth/logout", headers=off_headers)
            r1_headers = await _login_headers(client, "r1@ecolink.local", "Password1")
            inc_flag = await client.post(
                "/api/v1/follow-ups",
                headers=r1_headers,
                json={
                    "incidentId": inc["id"],
                    "requestType": "incomplete_cleanup",
                    "reason": "Waste is still present",
                    "description": "Corner bags were left behind.",
                    "evidencePath": img_url,
                },
            )
            assert inc_flag.status_code == 201
            assert inc_flag.json()["followUp"]["evidencePath"] == img_url

            # Original incident status and cleanup evidence remain intact
            final_inc = (await client.get(f"/api/v1/incidents/{inc['id']}")).json()["incident"]
            assert final_inc["status"] == "Resolved"
            assert final_inc["cleanupEvidence"]["reviewerComments"] == "Site cleared."

            # Admin can monitor all follow-up requests
            await client.post("/api/v1/auth/logout", headers=r1_headers)
            admin_headers = await _login_headers(client, "admin@ecolink.local", "AdminPass123")
            admin_fups = (await client.get("/api/v1/follow-ups", headers=admin_headers)).json()
            assert admin_fups["count"] == 2
            assert admin_fups["summary"]["pending"] == 1
            assert admin_fups["summary"]["resolved"] == 1

    _run(_test())
