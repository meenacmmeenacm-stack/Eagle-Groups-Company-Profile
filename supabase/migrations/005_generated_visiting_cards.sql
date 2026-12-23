-- Allow visiting cards generated from entered manager data when no front
-- image has been uploaded. Uploaded front/back images still take priority
-- in the website's 3D gallery.

ALTER TABLE public.visiting_cards
  DROP CONSTRAINT IF EXISTS visiting_cards_front_image_url_check;

COMMENT ON COLUMN public.visiting_cards.front_image_url IS
  'Optional uploaded front image. When empty, the website generates the 3D card front from manager/company data.';
COMMENT ON COLUMN public.visiting_cards.back_image_url IS
  'Optional uploaded back image. When empty, the website generates the 3D card back from contact data.';
