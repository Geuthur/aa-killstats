"""
Constants
"""

# AA Killstats
from killstats import __title__

REQUESTS_TIMEOUT = (5, 30)
# Pause in seconds when zKB blocks us without a usable Retry-After header
RETRY_DELAY = 3600
# zKB keeps sequence files for at least 24 hours, start over before they expire
NEXT_SEQUENCE_LIFETIME = 3600 * 12

LAST_REQUEST_KEY = f"{__title__.upper()}_LAST_REQUEST"
RETRY_AFTER_KEY = f"{__title__.upper()}_RETRY_AFTER"
NEXT_SEQUENCE_KEY = f"{__title__.upper()}_NEXT_SEQUENCE"
