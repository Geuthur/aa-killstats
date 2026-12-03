"""Tests that all permission strings used in the code match General.Meta.permissions."""

# Standard Library
import re
from pathlib import Path

# Django
from django.test import TestCase

# AA Killstats
from killstats import __app_name__
from killstats.models.general import General

PACKAGE_DIR = Path(__file__).resolve().parent.parent
PY_CALL_PATTERN = re.compile(
    r"""(?:permission_required|has_perm)\(\s*(\[[^\]]*\]|["'][\w.]+["'])"""
)
PY_PERM_PATTERN = re.compile(r"""["'](\w+)\.(\w+)["']""")
TEMPLATE_PATTERN = re.compile(r"""perms\.(\w+)\.(\w+)""")


def _used_permissions():
    """Return (file, app_label, codename) for every permission string in the code."""
    found = []
    for path in PACKAGE_DIR.rglob("*"):
        if "tests" in path.parts or "migrations" in path.parts:
            continue
        if path.suffix == ".py":
            text = path.read_text(encoding="utf-8")
            matches = [
                perm
                for argument in PY_CALL_PATTERN.findall(text)
                for perm in PY_PERM_PATTERN.findall(argument)
            ]
        elif path.suffix == ".html":
            matches = TEMPLATE_PATTERN.findall(path.read_text(encoding="utf-8"))
        else:
            continue
        for label, codename in matches:
            found.append((path.name, label, codename))
    return found


class TestPermissionStrings(TestCase):
    """Permission strings in views, managers and templates must match General."""

    def test_permissions_are_defined(self):
        codenames = {codename for codename, _ in General._meta.permissions}
        self.assertEqual(codenames, {"basic_access", "admin_access"})

    def test_used_permissions_match_general(self):
        codenames = {codename for codename, _ in General._meta.permissions}
        used = _used_permissions()
        self.assertTrue(used)
        self.assertIn(("administration.html", __app_name__, "admin_access"), used)
        for filename, label, codename in used:
            with self.subTest(file=filename, permission=f"{label}.{codename}"):
                self.assertEqual(label, __app_name__)
                self.assertIn(codename, codenames)
