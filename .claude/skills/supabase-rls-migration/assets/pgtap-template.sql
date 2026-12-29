-- pgTAP: <area>
-- Requirements: FR-XXX-NNN
begin;
select plan(3);

-- Arrange: test users (fake @example.com addresses)
select tests.create_user('user1@example.com');

-- [FR-XXX-NNN] a signed-in user can do the allowed thing
select tests.authenticate_as('user1@example.com');
select lives_ok(
  $$ select public.create_example_item('hello') $$,
  '[FR-XXX-NNN] user can create an item'
);

-- [NFR-SEC-NNN] direct writes bypassing the RPC are denied
select throws_ok(
  $$ insert into public.example_items (owner_id, title) values (auth.uid(), 'x') $$,
  '42501',
  null,
  '[NFR-SEC-NNN] direct insert is denied'
);

-- [FR-XXX-NNN] anonymous callers are rejected
select tests.clear_authentication();
set local role anon;
select throws_ok(
  $$ select public.create_example_item('nope') $$,
  '42501',
  null,
  '[FR-XXX-NNN] anonymous user cannot create'
);

reset role;
select * from finish();
rollback;
