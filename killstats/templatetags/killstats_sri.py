"""SRI template tag for static bundles under Alliance Auth 5 and 6.

Alliance Auth 5 ships django-sri 0.8 with ``{% sri_static %}``, Alliance Auth 6
ships django-sri 1.0 with ``{% sri_attrs %}`` only. ``{% sri_static %}`` from this
library works with both. Once Alliance Auth 5 is no longer supported, the bundle
templates can use ``{% sri_attrs %}`` from django-sri directly.
"""

# Third Party
from sri.templatetags import sri as django_sri

# Django
from django import template
from django.templatetags.static import static
from django.utils.html import format_html
from django.utils.safestring import mark_safe

register = template.Library()


@register.simple_tag
def sri_static(path: str) -> str:
    """Render a script or stylesheet tag with SRI attributes for a static file."""
    if hasattr(django_sri, "sri_static"):  # pragma: no cover - django-sri < 1.0
        return django_sri.sri_static(path)
    attrs = mark_safe(django_sri.sri_attrs(path))
    if path.endswith(".css"):
        return format_html('<link rel="stylesheet" href="{}"{}>', static(path), attrs)
    return format_html('<script src="{}"{}></script>', static(path), attrs)
