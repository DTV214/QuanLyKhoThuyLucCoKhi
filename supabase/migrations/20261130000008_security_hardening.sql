-- =====================================================================
-- Vá bảo mật
-- Supabase mặc định cấp EXECUTE hàm mới TRỰC TIẾP cho anon + authenticated,
-- nên "revoke ... from public, anon" là CHƯA ĐỦ. Từ đây dùng danh sách cho phép:
-- thu hồi hết, rồi chỉ cấp lại đúng những hàm ứng dụng cần gọi.
-- =====================================================================

-- ---------- 1. Số lượng: chặn NaN / vô cực / quá 3 số lẻ ----------
-- (NaN trong Postgres lớn hơn mọi số → lọt qua "quantity >= 0" và "quantity > 0")
alter table public.inventory
  add constraint inventory_quantity_not_nan check (quantity <> 'NaN'::numeric);
alter table public.stock_movements
  add constraint stock_movements_quantity_not_nan check (quantity <> 'NaN'::numeric);

-- Kiểm tra số theo đơn vị tính của mặt hàng (dùng chung cho nhập, lấy, chuyển, kiểm kê)
create or replace function public.fn_check_number(p_product uuid, p_value numeric)
returns void language plpgsql stable
set search_path = public
as $$
declare v_decimal boolean;
begin
  if p_value is null or p_value in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric) then
    raise exception 'Số lượng không hợp lệ' using errcode = '22023';
  end if;
  if p_value <> round(p_value, 3) then
    raise exception 'Số lượng chỉ được tối đa 3 số lẻ' using errcode = '22023';
  end if;
  select u.allow_decimal into v_decimal
    from public.products p join public.units u on u.id = p.unit_id
   where p.id = p_product and p.is_active;
  if not found then
    raise exception 'Mặt hàng không tồn tại hoặc đã ngừng sử dụng' using errcode = 'P0002';
  end if;
  if not v_decimal and p_value <> trunc(p_value) then
    raise exception 'Mặt hàng này chỉ nhập số lượng nguyên' using errcode = '22023';
  end if;
end $$;

create or replace function public.fn_validate_qty(p_product uuid, p_qty numeric)
returns void language plpgsql stable
set search_path = public
as $$
begin
  perform public.fn_check_number(p_product, p_qty);
  if p_qty <= 0 then
    raise exception 'Số lượng phải lớn hơn 0' using errcode = '22023';
  end if;
end $$;

-- Kiểm kê: thêm kiểm tra số theo đơn vị tính (phần còn lại giữ nguyên)
create or replace function public.fn_adjust(
  p_product_id uuid,
  p_location_id uuid,
  p_counted numeric,
  p_reason text,
  p_document_id uuid default null)
returns jsonb
language plpgsql security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_current numeric;
  v_diff numeric;
  v_mov_id bigint;
begin
  perform public.fn_require_role(array['owner','admin']::public.user_role[]);
  perform public.fn_check_number(p_product_id, p_counted);
  if p_counted < 0 then
    raise exception 'Số đếm thực tế không hợp lệ' using errcode = '22023';
  end if;
  if coalesce(char_length(trim(p_reason)), 0) < 3 then
    raise exception 'Phải ghi lý do điều chỉnh' using errcode = '22023';
  end if;

  insert into public.inventory (product_id, location_id, quantity)
  values (p_product_id, p_location_id, 0)
  on conflict do nothing;

  select quantity into v_current from public.inventory
   where product_id = p_product_id and location_id = p_location_id for update;

  v_diff := p_counted - v_current;
  if v_diff = 0 then
    return jsonb_build_object('movement_id', null, 'difference', 0, 'quantity', v_current);
  end if;

  update public.inventory set quantity = p_counted, updated_at = now()
   where product_id = p_product_id and location_id = p_location_id;

  insert into public.stock_movements
    (document_id, type, product_id, from_location_id, to_location_id, quantity, balance_after, note, user_id)
  values
    (p_document_id, 'ADJUST', p_product_id,
     case when v_diff < 0 then p_location_id end,
     case when v_diff > 0 then p_location_id end,
     abs(v_diff), p_counted, p_reason, v_uid)
  returning id into v_mov_id;

  perform public.fn_notify_managers('adjust', 'Điều chỉnh kiểm kê',
    'Chênh lệch ' || trim_scale(v_diff) || '. Lý do: ' || p_reason,
    jsonb_build_object('movement_id', v_mov_id, 'product_id', p_product_id), v_uid);
  perform public.fn_check_low_stock(p_product_id);

  return jsonb_build_object('movement_id', v_mov_id, 'difference', v_diff, 'quantity', p_counted);
end $$;

-- ---------- 2. Không được tự tắt "phải đổi mật khẩu" ----------
create or replace function public.tg_protect_profile()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if new.role is distinct from old.role
       or new.status is distinct from old.status
       or new.email is distinct from old.email
       or new.created_by is distinct from old.created_by
       or new.must_change_password is distinct from old.must_change_password then
      raise exception 'Không được tự thay đổi quyền hoặc trạng thái tài khoản' using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- ---------- 3. Phiếu chỉ tạo qua fn_create_receipt ----------
drop policy if exists stock_documents_insert on public.stock_documents;
revoke insert, update, delete on public.stock_documents from anon, authenticated;

-- Dòng hàng chỉ được gắn vào phiếu của chính người làm
create or replace function public.tg_movement_document_owner()
returns trigger language plpgsql
set search_path = public
as $$
begin
  if new.document_id is not null and not exists (
    select 1 from public.stock_documents d where d.id = new.document_id and d.created_by = new.user_id
  ) then
    raise exception 'Phiếu không tồn tại hoặc không phải của bạn' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger stock_movements_document_owner before insert on public.stock_movements
  for each row execute function public.tg_movement_document_owner();

-- ---------- 4. Thông báo: người nhận chỉ được sửa cột "đã đọc" ----------
revoke insert, update, delete on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------- 5. Danh sách cho phép gọi hàm ----------
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  -- dùng trong RLS và trigger tìm kiếm
  public.fn_my_role(),
  public.fn_is_manager(),
  public.f_unaccent(text),
  public.f_norm(text),
  -- nghiệp vụ kho (nhập hàng đi qua fn_create_receipt, không gọi thẳng fn_stock_in)
  public.fn_stock_out(uuid, uuid, numeric, date, text, uuid),
  public.fn_create_receipt(jsonb, date, uuid, text, text),
  public.fn_transfer(uuid, uuid, uuid, numeric, date, text, uuid),
  public.fn_adjust(uuid, uuid, numeric, text, uuid),
  public.fn_reverse_movement(bigint, text),
  -- tìm kiếm, lịch sử, báo cáo
  public.fn_search_products(text, uuid, uuid, uuid, uuid, boolean, int, int, uuid, text, numeric, text, boolean),
  public.fn_reversed_ids(bigint[]),
  public.fn_report_summary(),
  public.fn_report_daily(date, date),
  public.fn_report_top_out(date, date, int),
  public.fn_report_low_stock(int)
to authenticated;

-- Hàm tạo sau này: không tự cấp cho anon / authenticated nữa.
-- (Mỗi migration mới vẫn phải "revoke ... from public" rồi "grant ... to authenticated".)
alter default privileges in schema public revoke execute on functions from anon, authenticated;
