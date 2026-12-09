# Django
import django.db.models.deletion
from django.db import migrations, models


class AlterFieldKeepForeignKey(migrations.AlterField):
    """AlterField that only drops or creates the single column index on MySQL.

    Django's AlterField drops and re-adds the foreign key constraint on MySQL
    when ``db_index`` changes, which rebuilds the whole table. The composite
    indexes that start with the same column already back the constraint, so
    dropping the index alone is enough and runs in place.
    """

    def _column(self, state, app_label):
        model = state.apps.get_model(app_label, self.model_name)
        return model, model._meta.get_field(self.name).column

    def database_forwards(self, app_label, schema_editor, from_state, to_state):
        if schema_editor.connection.vendor != "mysql":
            super().database_forwards(app_label, schema_editor, from_state, to_state)
            return
        model, column = self._column(to_state, app_label)
        table = model._meta.db_table
        with schema_editor.connection.cursor() as cursor:
            constraints = schema_editor.connection.introspection.get_constraints(
                cursor, table
            )
        for name, info in constraints.items():
            if (
                info["index"]
                and info["columns"] == [column]
                and not info["primary_key"]
                and not info["unique"]
            ):
                schema_editor.execute(
                    f"DROP INDEX {schema_editor.quote_name(name)} "
                    f"ON {schema_editor.quote_name(table)}"
                )

    def database_backwards(self, app_label, schema_editor, from_state, to_state):
        if schema_editor.connection.vendor != "mysql":
            super().database_backwards(app_label, schema_editor, from_state, to_state)
            return
        model, column = self._column(to_state, app_label)
        table = model._meta.db_table
        schema_editor.execute(
            f"CREATE INDEX {schema_editor.quote_name(f'{table}_{column}_idx')} "
            f"ON {schema_editor.quote_name(table)} ({schema_editor.quote_name(column)})"
        )


class Migration(migrations.Migration):

    dependencies = [
        (
            "killstats",
            "0004_alter_attacker_corporation_alter_eveentity_alliance_and_more",
        ),
    ]

    operations = [
        migrations.RemoveIndex(
            model_name="attacker",
            name="attacker_corp_fb_idx",
        ),
        migrations.RemoveIndex(
            model_name="attacker",
            name="attacker_ally_fb_idx",
        ),
        AlterFieldKeepForeignKey(
            model_name="attacker",
            name="alliance",
            field=models.ForeignKey(
                blank=True,
                db_index=False,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="attacker_alliance",
                to="killstats.eveentity",
            ),
        ),
        AlterFieldKeepForeignKey(
            model_name="attacker",
            name="character",
            field=models.ForeignKey(
                blank=True,
                db_index=False,
                null=True,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="attacker_character",
                to="killstats.eveentity",
            ),
        ),
        AlterFieldKeepForeignKey(
            model_name="attacker",
            name="killmail",
            field=models.ForeignKey(
                db_index=False,
                on_delete=django.db.models.deletion.CASCADE,
                related_name="attacker_killmail",
                to="killstats.killmail",
            ),
        ),
    ]
