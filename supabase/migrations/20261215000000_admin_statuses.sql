-- Admin dashboard, part 1: new values and columns (kept apart from the functions that use them,
-- because a new status value can't be used in the same step that adds it).
--
--  * pending       a shop a maker created waits for an admin's approval before buyers see it
--  * status_note   the reason Asili gives the maker when their shop is waiting or locked
--  * admin_hidden  a product Asili hid; the maker and the website sync can't show it again
--  * category_by_admin  Asili moved the product to another category; the sync leaves it there

alter type maker_status add value if not exists 'pending' before 'active';

alter table makers add column status_note text check (status_note is null or length(status_note) <= 300);

alter table products drop constraint if exists products_hidden_reason_check;
alter table products add constraint products_hidden_reason_check
  check (hidden_reason is null or hidden_reason in ('awaiting_approval', 'not_on_site', 'maker_hidden', 'admin_hidden'));
alter table products add column category_by_admin boolean not null default false;
alter table products add column admin_note text check (admin_note is null or length(admin_note) <= 300);

alter table reports add column admin_note text check (admin_note is null or length(admin_note) <= 500);
alter table reports add constraint reports_reason_size check (length(reason) between 3 and 1000);
