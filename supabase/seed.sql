-- ============================================================================
-- MARKETCHAT — Datos de ejemplo (Seed)
-- 1. Crea una cuenta en la app (se creará como 'client') y promuévela a
--    'vendor' en el SQL Editor:
--      update public.profiles set role = 'vendor' where email = 'vendedor@ejemplo.com';
-- 2. Ejecuta este script en el SQL Editor: asignará los 6 productos iniciales
--    al primer vendedor registrado en public.profiles.
-- ============================================================================

do $$
declare
  v_vendor_id uuid;
begin
  select id into v_vendor_id
  from public.profiles
  where role = 'vendor'
  order by created_at asc
  limit 1;

  if v_vendor_id is null then
    raise exception 'Primero promueve al menos un usuario a rol vendor en public.profiles antes de ejecutar seed.sql.';
  end if;

  insert into public.products (vendor_id, name, description, price, currency, category, image_url, stock)
  values
    (
      v_vendor_id,
      'Audífonos Studio ANC Pro',
      'Cancelación activa de ruido adaptativa, 40h de batería, audio Hi-Res inalámbrico y estuche rígido de viaje.',
      249.99,
      'USD',
      'Audio',
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      14
    ),
    (
      v_vendor_id,
      'Teclado Mecánico KeyPro 75%',
      'Chasis de aluminio CNC, switches táctiles hot-swap, retroiluminación blanca cálida y conexión triple modo.',
      165.00,
      'USD',
      'Periféricos',
      'https://images.unsplash.com/photo-1595225476474-87563907a212?auto=format&fit=crop&w=900&q=80',
      9
    ),
    (
      v_vendor_id,
      'Reloj Inteligente Chrono Fit S',
      'Pantalla AMOLED de zafiro, GPS dual de alta precisión, monitoreo de sueño y resistencia al agua 5 ATM.',
      319.50,
      'USD',
      'Wearables',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80',
      6
    ),
    (
      v_vendor_id,
      'Cámara Mirrorless Lumix Prime',
      'Sensor full-frame de 24 MP, grabación 4K 60fps 10-bit y lente fijo 35mm f/1.8 incluido para creadores.',
      1289.00,
      'USD',
      'Fotografía',
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
      4
    ),
    (
      v_vendor_id,
      'Mochila Urbana Tech Waterproof',
      'Compartimento acolchado para laptop de hasta 16 pulgadas, tela balística impermeable y puerto de carga USB-C.',
      89.90,
      'USD',
      'Accesorios',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
      22
    ),
    (
      v_vendor_id,
      'Cafetera Espresso Barista Mini',
      'Bomba italiana de 15 bares, vaporizador de acero inoxidable y calentamiento rápido en 35 segundos.',
      429.00,
      'USD',
      'Hogar',
      'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=900&q=80',
      7
    );
end $$;
