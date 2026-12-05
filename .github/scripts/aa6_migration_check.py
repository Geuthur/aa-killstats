"""
Seed and verify Killstats data across the Alliance Auth 5 -> 6 database upgrade.

Usage (from the repository root, DJANGO_SETTINGS_MODULE must be set):
    python .github/scripts/aa6_migration_check.py seed <snapshot.json>
    python .github/scripts/aa6_migration_check.py verify <snapshot.json>

``seed`` runs under Alliance Auth 5 after ``migrate``: it creates test data and
writes a snapshot of it. ``verify`` runs under Alliance Auth 6 after ``migrate``
and compares the data in the database against that snapshot. Records are keyed
by EVE IDs, not by database IDs, because Alliance Auth 6 switches the primary
keys of EveCharacter, EveCorporationInfo and EveAllianceInfo to the EVE IDs.
"""

# Standard Library
import json
import os
import sys
from datetime import datetime, timezone

# The repository root holds the testauth settings package
sys.path.insert(0, os.getcwd())

# Django
import django  # noqa: E402

django.setup()

# AA Killstats
from killstats.models import (  # noqa: E402
    AlliancesAudit,
    Attacker,
    CorporationsAudit,
    EveEntity,
    Killmail,
)

CHARACTERS = [
    # (character_id, character_name, corporation_id, alliance_id)
    (90000001, "Migration Pilot One", 98000001, 99000001),
    (90000002, "Migration Pilot Two", 98000002, None),
]
CORPORATIONS = [
    # (corporation_id, corporation_name)
    (98000001, "Migration Corp One"),
    (98000002, "Migration Corp Two"),
]
ALLIANCES = [
    # (alliance_id, alliance_name)
    (99000001, "Migration Alliance One"),
]
SHIP_ID = 587


def snapshot() -> dict:
    """Return the app data in the database, keyed by EVE IDs."""
    corporations = [
        {
            "corporation_id": audit.corporation.corporation_id,
            "corporation_name": audit.corporation.corporation_name,
            "owner_character_id": audit.owner.character_id,
            "owner_character_name": audit.owner.character_name,
            "last_missing_check": audit.last_missing_check,
        }
        for audit in CorporationsAudit.objects.select_related(
            "corporation", "owner"
        ).order_by("corporation__corporation_id")
    ]
    alliances = [
        {
            "alliance_id": audit.alliance.alliance_id,
            "alliance_name": audit.alliance.alliance_name,
            "owner_character_id": audit.owner.character_id,
            "owner_character_name": audit.owner.character_name,
            "last_missing_check": audit.last_missing_check,
        }
        for audit in AlliancesAudit.objects.select_related(
            "alliance", "owner"
        ).order_by("alliance__alliance_id")
    ]
    entities = [
        {
            "id": entity.id,
            "category": entity.category,
            "name": entity.name,
            "corporation_id": entity.corporation_id,
            "alliance_id": entity.alliance_id,
        }
        for entity in EveEntity.objects.order_by("id")
    ]
    killmails = [
        {
            "killmail_id": killmail.killmail_id,
            "killmail_date": killmail.killmail_date,
            "hash": killmail.hash,
            "victim_id": killmail.victim_id,
            "victim_ship_id": killmail.victim_ship_id,
            "victim_corporation_id": killmail.victim_corporation_id,
            "victim_alliance_id": killmail.victim_alliance_id,
            "victim_total_value": killmail.victim_total_value,
            "victim_solar_system_id": killmail.victim_solar_system_id,
            "attackers": sorted(
                (
                    [
                        attacker.character_id,
                        attacker.corporation_id,
                        attacker.alliance_id,
                        attacker.ship_id,
                        attacker.damage_done,
                        attacker.final_blow,
                    ]
                    for attacker in Attacker.objects.filter(killmail=killmail)
                ),
                key=str,
            ),
        }
        for killmail in Killmail.objects.order_by("killmail_id")
    ]
    # JSON round trip, so tuples and lists compare equal
    return json.loads(
        json.dumps(
            {
                "corporations": corporations,
                "alliances": alliances,
                "entities": entities,
                "killmails": killmails,
            },
            default=str,
        )
    )


def seed(path: str) -> None:
    """Create test data under Alliance Auth 5 and write the snapshot."""
    # Alliance Auth (External Libs)
    from evesde_factory.allianceauth import (
        EveAllianceInfoFactory,
        EveCharacterFactory,
        EveCorporationInfoFactory,
    )
    from evesde_factory.eve_sde import ItemTypeFactory

    alliances = {
        alliance_id: EveAllianceInfoFactory(
            alliance_id=alliance_id, alliance_name=alliance_name
        )
        for alliance_id, alliance_name in ALLIANCES
    }
    corporations = {
        corporation_id: EveCorporationInfoFactory(
            corporation_id=corporation_id, corporation_name=corporation_name
        )
        for corporation_id, corporation_name in CORPORATIONS
    }
    characters = {}
    for index, (character_id, name, corporation_id, alliance_id) in enumerate(
        CHARACTERS
    ):
        character = EveCharacterFactory(
            character_id=character_id,
            character_name=name,
            corporation_id=corporation_id,
            corporation_name=corporations[corporation_id].corporation_name,
            alliance_id=alliance_id,
            alliance_name=alliances[alliance_id].alliance_name if alliance_id else "",
        )
        characters[character_id] = character
        corporation = corporations[corporation_id]
        CorporationsAudit.objects.create(
            corporation=corporation,
            owner=character,
            last_missing_check=(
                datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
                if index == 0
                else None
            ),
        )
        if alliance_id:
            AlliancesAudit.objects.create(
                alliance=alliances[alliance_id], owner=character
            )

    # EveEntity is keyed by EVE ID and refers to itself, no eveonline relation
    for alliance_id, alliance_name in ALLIANCES:
        EveEntity.objects.create(
            id=alliance_id, category="alliance", name=alliance_name
        )
    for corporation_id, corporation_name in CORPORATIONS:
        EveEntity.objects.create(
            id=corporation_id,
            category="corporation",
            name=corporation_name,
            alliance_id=ALLIANCES[0][0] if corporation_id == 98000001 else None,
        )
    for character_id, name, corporation_id, alliance_id in CHARACTERS:
        EveEntity.objects.create(
            id=character_id,
            category="character",
            name=name,
            corporation_id=corporation_id,
            alliance_id=alliance_id,
        )

    ship = ItemTypeFactory(id=SHIP_ID, name="Rifter")
    killmail = Killmail.objects.create(
        killmail_id=123000001,
        killmail_date=datetime(2026, 11, 30, 18, 30, tzinfo=timezone.utc),
        victim_id=90000001,
        victim_ship=ship,
        victim_corporation_id=98000001,
        victim_alliance_id=99000001,
        hash="aa6migrationhash0000000000000000000000000001",
        victim_total_value=150000000,
        victim_fitted_value=20000000,
        victim_destroyed_value=15000000,
        victim_dropped_value=5000000,
        victim_region_id=10000002,
        victim_solar_system_id=30000142,
        victim_position_x=1.5,
        victim_position_y=2.5,
        victim_position_z=3.5,
    )
    Attacker.objects.create(
        killmail=killmail,
        character_id=90000002,
        corporation_id=98000002,
        alliance_id=None,
        ship=ship,
        damage_done=1234,
        final_blow=True,
        weapon_type_id=2929,
        security_status=-1.5,
    )
    Attacker.objects.create(
        killmail=killmail,
        corporation_id=98000001,
        alliance_id=99000001,
        damage_done=66,
        final_blow=False,
    )

    data = snapshot()
    if (
        len(data["corporations"]) != len(CORPORATIONS)
        or len(data["alliances"]) != len(ALLIANCES)
        or len(data["killmails"]) != 1
        or len(data["killmails"][0]["attackers"]) != 2
    ):
        sys.exit(f"Seed failed, unexpected data: {data}")
    with open(path, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=2)
    print(
        f"Seeded {len(CORPORATIONS)} corporation audits, {len(ALLIANCES)} alliance "
        f"audits, {len(data['entities'])} entities, 1 killmail, snapshot written to {path}"
    )


def verify(path: str) -> None:
    """Compare the data under Alliance Auth 6 with the snapshot."""
    with open(path, encoding="utf-8") as file:
        expected = json.load(file)
    actual = snapshot()
    if actual != expected:
        print("Expected:", json.dumps(expected, indent=2))
        print("Actual:", json.dumps(actual, indent=2))
        sys.exit("Data changed during the Alliance Auth 6 migration")

    # Alliance Auth 6 uses the EVE IDs as primary keys of the eveonline models
    for audit in CorporationsAudit.objects.select_related("corporation", "owner"):
        if audit.corporation.pk != audit.corporation.corporation_id:
            sys.exit(
                f"EveCorporationInfo {audit.corporation.corporation_id} has pk "
                f"{audit.corporation.pk}, expected the EVE corporation ID"
            )
        if audit.owner.pk != audit.owner.character_id:
            sys.exit(
                f"EveCharacter {audit.owner.character_id} has pk {audit.owner.pk}, "
                "expected the EVE character ID"
            )
    for audit in AlliancesAudit.objects.select_related("alliance", "owner"):
        if audit.alliance.pk != audit.alliance.alliance_id:
            sys.exit(
                f"EveAllianceInfo {audit.alliance.alliance_id} has pk "
                f"{audit.alliance.pk}, expected the EVE alliance ID"
            )
        if audit.owner.pk != audit.owner.character_id:
            sys.exit(
                f"EveCharacter {audit.owner.character_id} has pk {audit.owner.pk}, "
                "expected the EVE character ID"
            )
    print(
        f"Verified {len(actual['corporations'])} corporation audits, "
        f"{len(actual['alliances'])} alliance audits, {len(actual['entities'])} "
        f"entities, {len(actual['killmails'])} killmail, all data preserved"
    )


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("seed", "verify"):
        sys.exit(__doc__)
    {"seed": seed, "verify": verify}[sys.argv[1]](sys.argv[2])
