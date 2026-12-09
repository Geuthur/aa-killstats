# Django
from django.db import migrations, models


class Migration(migrations.Migration):
    """Extend the corporation and alliance indexes with character_id.

    The new indexes are created before the old ones are removed, because on
    MySQL the alliance index backs the foreign key constraint since 0005.
    """

    dependencies = [
        ("killstats", "0005_drop_redundant_attacker_indexes"),
    ]

    operations = [
        migrations.AddIndex(
            model_name="attacker",
            index=models.Index(
                fields=["corporation_id", "killmail_id", "character_id"],
                name="attacker_corp_km_char_idx",
            ),
        ),
        migrations.AddIndex(
            model_name="attacker",
            index=models.Index(
                fields=["alliance_id", "killmail_id", "character_id"],
                name="attacker_ally_km_char_idx",
            ),
        ),
        migrations.RemoveIndex(
            model_name="attacker",
            name="attacker_corp_km_idx",
        ),
        migrations.RemoveIndex(
            model_name="attacker",
            name="attacker_ally_km_idx",
        ),
    ]
