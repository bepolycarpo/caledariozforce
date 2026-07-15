
REVOKE EXECUTE ON FUNCTION public.can_view_operations_mission(public.operations_missions) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.can_edit_operations_mission(public.operations_missions) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.record_operations_mission_history() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.complete_operations_mission(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.reopen_operations_mission(uuid, public.operations_status) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.move_operations_mission(uuid, public.operations_horizon) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.complete_daily_item(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.uncomplete_daily_item(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.can_view_operations_mission(public.operations_missions) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_operations_mission(public.operations_missions) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_operations_mission(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reopen_operations_mission(uuid, public.operations_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.move_operations_mission(uuid, public.operations_horizon) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_daily_item(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.uncomplete_daily_item(uuid) TO authenticated;
