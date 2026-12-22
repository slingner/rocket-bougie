-- Seven products kept the address of the product they were copied from. Run this after
-- lib/old-product-addresses.ts is live, so the old addresses forward to the new ones.
-- The lobster is lobster-sticker-1 because lobster-sticker forwards to Bunny with Sunflower.
update products p
set handle = new.handle, updated_at = now()
from (values
  ('d2e96eb3-f725-454e-b406-2eae8cbccadb'::uuid, 'river-otters-at-muir-woods-print'),
  ('9290a25c-139a-4919-b195-78cb6f1ae9cb', 'bunny-with-sunflower-sticker'),
  ('7d8e6198-6f1b-4be7-8b2c-fc42167389c6', 'lobster-sticker-1'),
  ('357a3ef0-3e8a-4a0c-bcd5-b30dab910ab7', 'canele-french-pastry-sticker'),
  ('4b3d5733-1345-477d-847b-b2ea612e44b9', 'space-kitties-vinyl-sticker-pack'),
  ('08606668-8f74-4f7c-8570-2f3118e22f80', 'peacock-mini-print-postcard'),
  ('57c3ff43-55b0-45a1-8ded-7580da78b3c8', 'redwood-tree-sticker')
) as new(id, handle)
where p.id = new.id;
