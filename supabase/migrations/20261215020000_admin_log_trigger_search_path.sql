-- Security scan: pin where the admin log's protection trigger looks up names.
alter function private.admin_log_is_append_only() set search_path = public;
