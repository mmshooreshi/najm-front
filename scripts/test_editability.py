"""End-to-end verification script for Najm editability, persistence, and codebase wiring."""

import json
import pathlib
import re
import time
import urllib.request

PB_URL = "http://188.212.98.234:8090"
CREDS_FILE = pathlib.Path(
    "/Users/mamthenebo/.gemini/antigravity/brain/a13a6032-3692-448e-84e4-baaeb56bd596/scratch/pb_najm_creds.env"
)
REPO_ROOT = pathlib.Path("/Users/mamthenebo/Me/projects/najm/najm-front")


def req(path: str, method: str = "GET", payload: dict | None = None, token: str | None = None):
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = token
    r = urllib.request.Request(f"{PB_URL}{path}", data=data, headers=headers, method=method)
    with urllib.request.urlopen(r, timeout=15) as resp:
        raw = resp.read().decode("utf-8")
        return resp.status, (json.loads(raw) if raw else None)


def main():
    creds = {}
    for line in CREDS_FILE.read_text().splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            creds[k.strip()] = v.strip()

    _, auth = req(
        "/api/collections/_superusers/auth-with-password",
        "POST",
        {"identity": creds["PB_ADMIN_EMAIL"], "password": creds["PB_ADMIN_PASS"]},
    )
    token = auth["token"]
    print("[PASS] Superuser login on", PB_URL)

    # 1. Static codebase editability coverage
    editable_targets = [
        "pages/index.vue",
        "pages/about/index.vue",
        "pages/catalog.vue",
        "pages/contact.vue",
        "pages/consultation/index.vue",
        "pages/facilities/index.vue",
        "pages/faq.vue",
        "pages/services/[slug].vue",
        "components/Footer2.vue",
        "components/atom/NavLinks.vue",
    ]
    for rel in editable_targets:
        txt = (REPO_ROOT / rel).read_text()
        assert ("useAdminEditable" in txt) or ("v-editable" in txt), f"Missing editability wiring in {rel}"
    print(f"[PASS] Static editability wiring verified across {len(editable_targets)} core pages/components")

    # 2. Verify all required live slugs exist in PocketBase
    _, pages_res = req("/api/collections/pages/records?perPage=200", token=token)
    slugs = {item["slug"] for item in pages_res["items"]}
    required_slugs = {"home", "footer", "menu", "about", "products", "services", "contact", "catalog", "faq", "leads"}
    missing = required_slugs - slugs
    assert not missing, f"Missing slugs in PocketBase: {missing}"
    print(f"[PASS] All {len(required_slugs)} required live slugs present in PocketBase")

    # 3. Trilingual pages round-trip write -> read -> update -> delete
    probe_slug = f"__cli_probe_{int(time.time())}"
    _, created_page = req(
        "/api/collections/pages/records",
        "POST",
        {
            "slug": probe_slug,
            "title": "CLI Probe",
            "uiData": {
                "fa": {"hero": {"title": "تیتر فارسی"}, "seo": {"title": "سئو فارسی"}},
                "en": {"hero": {"title": "EN Title"}},
                "ar": {"hero": {"title": "عنوان عربي"}},
            },
        },
        token=token,
    )
    pid = created_page["id"]
    try:
        req(
            f"/api/collections/pages/records/{pid}",
            "PATCH",
            {"uiData": {"fa": {"hero": {"title": "تیتر ویرایش‌شده"}}}},
            token=token,
        )
        _, read_back = req(f"/api/collections/pages/records/{pid}", token=token)
        assert read_back["uiData"]["fa"]["hero"]["title"] == "تیتر ویرایش‌شده"
        print("[PASS] Pages trilingual create/update/read round-trip")
    finally:
        req(f"/api/collections/pages/records/{pid}", "DELETE", token=token)

    # 4. Blog CRUD round-trip
    _, created_blog = req(
        "/api/collections/blog/records",
        "POST",
        {"slug": f"__blog_{int(time.time())}", "title": "Blog Probe", "excerpt": "ex", "content": "<p>x</p>"},
        token=token,
    )
    bid = created_blog["id"]
    try:
        req(f"/api/collections/blog/records/{bid}", "PATCH", {"title": "Blog Updated"}, token=token)
        _, rb = req(f"/api/collections/blog/records/{bid}", token=token)
        assert rb["title"] == "Blog Updated"
        print("[PASS] Blog create/update/read/delete round-trip")
    finally:
        req(f"/api/collections/blog/records/{bid}", "DELETE", token=token)

    # 5. Products CRUD round-trip
    _, created_prod = req(
        "/api/collections/products/records",
        "POST",
        {"slug": f"__prod_{int(time.time())}", "name": "Prod Probe", "sku": "P-1"},
        token=token,
    )
    prid = created_prod["id"]
    try:
        req(f"/api/collections/products/records/{prid}", "PATCH", {"name": "Prod Updated"}, token=token)
        _, rp = req(f"/api/collections/products/records/{prid}", token=token)
        assert rp["name"] == "Prod Updated"
        print("[PASS] Products create/update/read/delete round-trip")
    finally:
        req(f"/api/collections/products/records/{prid}", "DELETE", token=token)

    # 6. Backups & cron schedule
    _, backups = req("/api/backups", token=token)
    _, settings = req("/api/settings", token=token)
    assert len(backups) >= 1, "No backups found"
    assert settings["backups"]["cron"], "Backup cron not configured"
    print(f"[PASS] Backups ({len(backups)} file(s)) & schedule ({settings['backups']['cron']}) verified")
    print("\nALL EDITABILITY CHECKS PASSED!")


if __name__ == "__main__":
    main()
