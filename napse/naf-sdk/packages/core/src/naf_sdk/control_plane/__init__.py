"""DEPRECATED shim — the fixture catalog moved to ``naf_sdk.demo`` (M1, NAPSE-36).

Kept one release for import compatibility; new code must import from
``naf_sdk.demo``. Remove this package after consumers migrate.
"""

from naf_sdk.demo import (
    get_control_plane_chat_thread,
    list_control_plane_agenda_events,
    list_control_plane_agents,
    list_control_plane_chat_threads,
    list_control_plane_chat_turns,
    list_control_plane_eval_manifests,
    list_control_plane_events,
    list_control_plane_workflows,
)

__all__ = [
    "get_control_plane_chat_thread",
    "list_control_plane_agenda_events",
    "list_control_plane_agents",
    "list_control_plane_chat_threads",
    "list_control_plane_chat_turns",
    "list_control_plane_eval_manifests",
    "list_control_plane_events",
    "list_control_plane_workflows",
]
