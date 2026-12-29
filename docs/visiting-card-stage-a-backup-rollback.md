# Visiting Cards Stage A — backup, migration, verification, and rollback

Stage A adds `front_design`, `back_design`, and `contact_items` to
`public.visiting_cards`. It does not change the current renderer, admin
editor, public page, or download. Do not run the live migration until Meena
approves it after testing Stage A.

## Content model

Canonical content remains in the existing columns:

- Company: `company_slug` and optional `display_company_name`
- Slogan: `card_title`
- Employee: `manager_name`, `designation`, `department`, `employee_id`
- Contacts: `phone`, `whatsapp`, `email`, `website`, `address`
- Images: `logo_*`, `photo_*`, `front_image_*`, `back_image_*`,
  `original_file_*`

`front_design` and `back_design` contain presentation only:

- `version`
- `templateId`
- colours and gradient
- shape style, colours, and visibility
- logo/photo visibility, position, and size
- element `contentRef`, visibility, X/Y/width, alignment, font, size,
  weight, colour, auto-fit, and minimum font size

They do not contain copied company, employee, or contact text. The database
trigger rejects `text` or `value` inside design elements.

### How `contact_items` works

`contact_items` is an ordered presentation list:

```json
[
  {
    "id": "primary-phone",
    "type": "phone",
    "source": "phone",
    "icon": "phone",
    "visible": true
  },
  {
    "id": "phone-2",
    "type": "phone",
    "source": "custom",
    "value": "+91 ...",
    "icon": "smartphone",
    "visible": true
  },
  {
    "id": "email",
    "type": "email",
    "source": "email",
    "icon": "mail",
    "visible": true
  }
]
```

- `source: "phone"` reads the existing `phone` column.
- `source: "whatsapp"` reads `whatsapp`.
- `source: "email"` reads `email`.
- `source: "website"` reads `website`.
- `source: "address"` reads `address`.
- Referenced entries must not contain `value`; the trigger rejects copied
  values.
- `source: "custom"` is only for an additional phone number. Its `value` is
  stored only in `contact_items`, so that number still has one storage place.
- Editing the primary phone, WhatsApp, email, website, or address in Stage C
  will update its existing column. Editing an additional phone will update
  its custom contact item.

## Backup before live migration

Use both a database backup and a table-level export.

### 1. Confirm the project and current row count

In Supabase SQL Editor, run:

```sql
select count(*) as visiting_card_count
from public.visiting_cards;

select id, manager_name, company_slug, is_published, updated_at
from public.visiting_cards
order by created_at;
```

Record the count and IDs outside Supabase.

### 2. Take a Supabase backup

In the Supabase Dashboard for the Eagle Groups project:

1. Open **Database → Backups**.
2. Create or confirm a recent backup/snapshot if the plan supports it.
3. Record the backup timestamp.

Free-plan projects may not provide the same restore options as paid plans, so
also complete the table export below.

### 3. Export the table

Preferred command-line backup, using the database connection string from
Supabase Dashboard → **Connect**. Do not paste the password into chat or commit
it to Git.

```bash
pg_dump "$SUPABASE_DB_URL" \
  --table=public.visiting_cards \
  --data-only \
  --column-inserts \
  --file=visiting_cards_before_008.sql
```

Also export the schema:

```bash
pg_dump "$SUPABASE_DB_URL" \
  --table=public.visiting_cards \
  --schema-only \
  --file=visiting_cards_schema_before_008.sql
```

If `pg_dump` is unavailable, use Supabase Table Editor → `visiting_cards` →
Export CSV, and save the CSV outside the repository.

### 4. Record Storage objects

Stage A does not move or delete Storage files. For completeness, record the
objects under `site-media/visiting-cards/`:

```sql
select bucket_id, name, metadata ->> 'size' as size_bytes, updated_at
from storage.objects
where bucket_id = 'site-media'
  and name like 'visiting-cards/%'
order by name;
```

Save that result with the backup.

### 5. Verify the backup

- Confirm the SQL/CSV file is non-empty.
- Confirm its row count matches the live count.
- Keep it outside Git because it contains employee contact details.

## Live migration approval gate

Only after Meena approves:

1. Apply `supabase/migrations/008_visiting_card_side_designs.sql`.
2. Do not deploy Stage B/C/D code as part of the migration step.
3. Run the verification queries below.
4. Confirm the current website and admin still load. Stage A is additive and
   the current app does not require the new columns.

## Verification after migration

```sql
select
  count(*) as total_cards,
  count(*) filter (where front_design <> '{}'::jsonb) as front_designs,
  count(*) filter (where back_design <> '{}'::jsonb) as back_designs,
  count(*) filter (where jsonb_array_length(contact_items) > 0) as contact_lists
from public.visiting_cards;

select
  id,
  manager_name,
  front_design ->> 'templateId' as front_template,
  back_design ->> 'templateId' as back_template,
  contact_items
from public.visiting_cards
order by created_at;
```

Check that:

- Total card count is unchanged.
- Existing names, companies, contacts, images, and publish states are
  unchanged.
- `contact_items` contains references, not copied primary contact values.
- No design element contains `text` or `value`.
- `front_design.colors`, `front_design.shapes`, and `front_design.logo`
  (and `back_design.photo` on the back) are JSON objects, not scalars.
- Colour values inside `colors` are `#RRGGBB` hex strings and
  `gradientAngle` is a number between 0 and 360.

Negative tests in a transaction, followed by rollback, can confirm the trigger:

```sql
begin;

update public.visiting_cards
set contact_items = '[{"id":"bad","type":"phone","source":"phone","value":"copied"}]'::jsonb
where id = (select id from public.visiting_cards limit 1);
-- Expected: error saying the referenced value must not be copied.

update public.visiting_cards
set front_design = '{"version":1,"templateId":"angled-gradient","colors":"navy"}'::jsonb
where id = (select id from public.visiting_cards limit 1);
-- Expected: error saying front_design.colors must be an object.

update public.visiting_cards
set front_design = '{"version":1,"templateId":"angled-gradient","colors":{"primary":"navy-blue"}}'::jsonb
where id = (select id from public.visiting_cards limit 1);
-- Expected: error saying the colour must be a #RRGGBB hex colour.

rollback;
```

## Rollback

Stage A is additive. The safest rollback is to leave the three new columns in
place and roll back application code, because the current app ignores them.

If the columns must be removed before any Stage B/C/D data is created:

```sql
begin;

drop trigger if exists trg_validate_visiting_card_side_designs
  on public.visiting_cards;

drop function if exists public.validate_visiting_card_side_designs();

alter table public.visiting_cards
  drop constraint if exists visiting_cards_front_design_object_check,
  drop constraint if exists visiting_cards_back_design_object_check,
  drop constraint if exists visiting_cards_contact_items_array_check,
  drop constraint if exists visiting_cards_front_design_size_check,
  drop constraint if exists visiting_cards_back_design_size_check,
  drop constraint if exists visiting_cards_contact_items_size_check,
  drop constraint if exists visiting_cards_contact_items_count_check;

alter table public.visiting_cards
  drop column if exists front_design,
  drop column if exists back_design,
  drop column if exists contact_items;

commit;
```

Notes:

- This rollback deletes only Stage A design/contact-presentation data.
- It does not delete canonical card content or Storage files.
- The expanded legacy `template_id` check also allows `angled-gradient`.
  Leaving that allowance in place is harmless. Restoring the old check is only
  safe after confirming no card uses `angled-gradient` in `template_id`.
- If Stage B/C/D has already saved independent designs or additional phone
  numbers, export `front_design`, `back_design`, and `contact_items` before
  using this rollback, or restore from the pre-migration backup instead.
