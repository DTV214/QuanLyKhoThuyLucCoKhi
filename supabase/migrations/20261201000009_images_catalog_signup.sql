-- =====================================================================
-- Giai đoạn 7.5: chặn tự đăng ký, mọi người thêm được ảnh, danh sách tìm nhanh
-- =====================================================================

-- ---------- 1. Tài khoản mới luôn bị KHOÁ cho đến khi máy chủ kích hoạt ----------
-- Supabase Auth thêm dòng auth.users TRƯỚC rồi mới ghi app_metadata, nên trigger này
-- không đọc được quyền / họ tên. Vì vậy:
--   * trigger chỉ tạo hồ sơ an toàn nhất: nhân viên + khoá
--   * createUser / seed:owner / set-role (service_role) điền thông tin và mở khoá ngay sau đó
-- Người lạ tự đăng ký (nếu quên tắt trên Supabase) vẫn bị khoá, không xem được gì.
create or replace function public.tg_handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, status, must_change_password)
  values (
    new.id,
    new.email,
    case when char_length(split_part(new.email, '@', 1)) >= 2
         then left(split_part(new.email, '@', 1), 100) else 'Người dùng mới' end,
    'staff',
    'locked',
    true
  );
  return new;
end $$;

-- ---------- 2. Thêm ảnh: mọi tài khoản đang hoạt động (chỉ THÊM, không xoá / đổi) ----------
create or replace function public.fn_add_product_images(p_product_id uuid, p_images jsonb)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_current jsonb;
  v_img jsonb;
  v_url text;
  v_pid text;
begin
  perform public.fn_require_role(array['owner','admin','staff']::public.user_role[]);

  if p_images is null or jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) not between 1 and 8 then
    raise exception 'Danh sách ảnh không hợp lệ' using errcode = '22023';
  end if;

  -- Khoá dòng: hai người cùng thêm ảnh một lúc không ghi đè nhau
  select images into v_current from public.products where id = p_product_id and is_active for update;
  if not found then
    raise exception 'Mặt hàng không tồn tại hoặc đã ngừng sử dụng' using errcode = 'P0002';
  end if;

  for v_img in select value from jsonb_array_elements(p_images) loop
    v_url := v_img ->> 'url';
    v_pid := v_img ->> 'publicId';
    if v_url is null or v_pid is null
       or char_length(v_url) > 500 or char_length(v_pid) > 300
       or v_pid !~ '^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*/mat-hang/[A-Za-z0-9_-]+$'
       or v_url !~ '^https://res\.cloudinary\.com/[a-z0-9_-]+/image/upload/'
       or position('/' || v_pid || '.' in v_url) = 0 then
      raise exception 'Ảnh không hợp lệ, vui lòng tải lại' using errcode = '22023';
    end if;
    -- Một ảnh chỉ thuộc một mặt hàng: nếu không, xoá ảnh ở mặt hàng này sẽ làm mất ảnh ở mặt hàng kia
    if exists (select 1 from public.products
                where images @> jsonb_build_array(jsonb_build_object('publicId', v_pid)))
       or v_current @> jsonb_build_array(jsonb_build_object('publicId', v_pid)) then
      raise exception 'Ảnh này đã được dùng' using errcode = '22023';
    end if;
    v_current := v_current || jsonb_build_array(jsonb_build_object('url', v_url, 'publicId', v_pid));
  end loop;

  if jsonb_array_length(v_current) > 8 then
    raise exception 'Mỗi mặt hàng tối đa 8 ảnh' using errcode = '22023';
  end if;

  update public.products set images = v_current where id = p_product_id;
  return v_current;
end $$;

create index if not exists products_images_gin on public.products using gin (images jsonb_path_ops);

-- ---------- 3. Danh sách gọn để tìm ngay trên máy ----------
-- Trả 1 giá trị jsonb (không bị giới hạn 1.000 dòng). SECURITY INVOKER → RLS áp dụng.
--   p_ids = null  → toàn bộ + các lựa chọn của bộ lọc (tối đa 5.000 mặt hàng, nhiều hơn thì items = null)
--   p_ids = {...} → chỉ các mặt hàng vừa thay đổi (tối đa 100)
create or replace function public.fn_catalog(p_ids uuid[] default null)
returns jsonb
language sql stable security invoker
set search_path = public
as $$
  with n as (
    select count(*) as total from public.products where is_active
  ),
  picked as (
    select p.* from public.products p, n
     where p.is_active
       and case when p_ids is null then n.total <= 5000 else p.id = any (p_ids[1:100]) end
  ),
  stock as (
    select i.product_id,
           sum(i.quantity) as total,
           coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'code', l.code, 'quantity', i.quantity, 'warehouseId', z.warehouse_id)
                              order by i.quantity desc, l.code) filter (where i.quantity > 0), '[]'::jsonb) as locs,
           -- kho đang HOẶC đã từng chứa hàng này (để lọc được "sắp hết ở Kho 1" khi Kho 1 đã về 0)
           jsonb_agg(distinct z.warehouse_id) as whs
      from public.inventory i
      join public.locations l on l.id = i.location_id
      join public.racks r on r.id = l.rack_id
      join public.zones z on z.id = r.zone_id
     where i.product_id in (select id from picked)
     group by i.product_id
  ),
  items as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id, 'sku', p.sku, 'partNumber', p.part_number, 'name', p.name, 'imageUrl', p.image_url,
             'categoryId', p.category_id, 'brandId', p.brand_id, 'materialId', p.material_id,
             'countryId', p.country_id, 'unitId', p.unit_id,
             'connectionA', p.connection_a, 'connectionB', p.connection_b,
             'tempMin', p.temp_min, 'tempMax', p.temp_max, 'media', p.media,
             'minStock', p.min_stock,
             'total', coalesce(s.total, 0),
             'locations', coalesce(s.locs, '[]'::jsonb),
             'warehouseIds', coalesce(s.whs, '[]'::jsonb),
             'text', left(p.search_text, 600)
           ) order by p.name, p.id), '[]'::jsonb) as list
      from picked p left join stock s on s.product_id = p.id
  )
  select jsonb_build_object(
    'count', n.total,
    'items', case when p_ids is null and n.total > 5000 then null else items.list end,
    'options', case when p_ids is not null then null else jsonb_build_object(
      'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'code', code, 'name', name, 'parentId', parent_id) order by sort_order, name), '[]'::jsonb) from public.categories),
      'brands',     (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]'::jsonb) from public.brands),
      'materials',  (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]'::jsonb) from public.materials),
      'countries',  (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by name), '[]'::jsonb) from public.countries),
      'units',      (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'code', code, 'name', name, 'allowDecimal', allow_decimal) order by name), '[]'::jsonb) from public.units),
      'warehouses', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name) order by code), '[]'::jsonb) from public.warehouses where is_active)
    ) end)
  from n, items
$$;

revoke execute on function public.fn_add_product_images(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.fn_catalog(uuid[]) from public, anon, authenticated;
grant execute on function public.fn_add_product_images(uuid, jsonb) to authenticated;
grant execute on function public.fn_catalog(uuid[]) to authenticated;

-- ---------- 4. Realtime: báo khi sửa mặt hàng / danh mục để các máy cập nhật danh sách ----------
do $$
declare t text;
begin
  foreach t in array array['products','categories','brands','materials','countries','units','warehouses']
  loop
    if not exists (select 1 from pg_publication_tables
                    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
