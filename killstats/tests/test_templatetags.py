"""Bundle templates render with django-sri 0.8 (Alliance Auth 5) and 1.0 (Alliance Auth 6)."""

# Standard Library
from unittest.mock import patch

# Django
from django.template.loader import render_to_string
from django.templatetags.static import static
from django.test import TestCase, override_settings


# Tests run with DEBUG=True, which turns SRI off by default.
# django-sri 0.8 reads USE_SRI once at import, django-sri 1.0 on every call.
# The manifest storage of testauth needs collectstatic, so the plain storage is used.
@override_settings(
    USE_SRI=True,
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {
            "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"
        },
    },
)
@patch("sri.templatetags.sri.USE_SRI", True, create=True)
class TestBundleTemplates(TestCase):
    def test_should_render_killboard_js_bundle(self):
        html = render_to_string(
            "killstats/bundles/killboard-js.html",
            {"entity_pk": 1, "entity_type": "corporation"},
        )
        self.assertIn(f'src="{static("killstats/js/common-scripts.js")}"', html)
        self.assertIn(f'src="{static("killstats/js/killstats.js")}"', html)
        self.assertEqual(html.count('integrity="sha'), 2)
        self.assertEqual(html.count('crossorigin="anonymous"'), 2)

    def test_should_render_css_bundle(self):
        html = render_to_string("killstats/bundles/killstats-css.html")
        self.assertIn(f'href="{static("killstats/css/killstats.css")}"', html)
        self.assertEqual(html.count('integrity="sha'), 1)
        self.assertEqual(html.count('crossorigin="anonymous"'), 1)
