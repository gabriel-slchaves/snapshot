"""DEPRECATED — implementation moved to ``naf_sdk.demo.catalog`` (M1, NAPSE-36).

This module re-exports for import compatibility only. Delete after migration
(`git rm` no PR seguinte quando nenhum consumidor importar daqui).
"""

from naf_sdk.demo.catalog import (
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
