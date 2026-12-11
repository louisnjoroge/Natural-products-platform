-- "Recommend a maker" now saves (audit fix 18). Anyone can send one without an account, so keep
-- each one small; visitors can add recommendations but never read them.
alter table recommendations
  add constraint recommendations_sizes check (
    char_length(maker_name) between 2 and 120
    and (handle_or_link is null or char_length(handle_or_link) <= 200)
    and cardinality(makes) <= 10
  );
-- Asili follows up; the "tell them it was me" option needs an account, so it stays off.
alter table recommendations alter column credit_me set default false;
revoke select, update, delete on recommendations from anon;
