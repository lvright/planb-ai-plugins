"""
二维图纸排版内核：文本度量、文本框、容器、标题栏、表格与注释框

契约
    坐标：图纸毫米、y 向上；文本以基线定位；矩形用 Rect（left/bottom/right/top）
    输出：布局结果是纯数据（线 + 文本 + 警告），不依赖 SVG/DXF 渲染器
    验收：单元格文本保证落在单元格内；放不下时裁切并写 warnings，禁止静默溢出
"""

from .annotation import (place_balloon, place_balloon_group, place_dimension_text,
                         place_free_label, place_leader_label, place_view_label)
from .containers import Grid, HStack, Rect, VStack
from .dimension import assign_levels, level_offset, short_dimension_layout
from .metrics import MAX_FONT_MM, MIN_BODY_MM, MIN_LABEL_MM, TextMetrics, default_metrics
from .notes import notes_box_layout, notes_required_height
from .occupancy import Occupancy
from .sheet import DEFAULT_MARGINS, ReservedAreas, SheetLayout
from .table import table_layout
from .template import (fit_view_grid, layout_view_grid, notes_layout_for, paper_size,
                       sheet_commands, sheet_layout, stack_blocks, title_layout_for,
                       zone_layout)
from .textbox import TextBox
from .titleblock import title_block_layout

__all__ = [
    "Grid",
    "HStack",
    "Rect",
    "VStack",
    "MAX_FONT_MM",
    "MIN_BODY_MM",
    "MIN_LABEL_MM",
    "TextMetrics",
    "default_metrics",
    "assign_levels",
    "level_offset",
    "short_dimension_layout",
    "notes_box_layout",
    "notes_required_height",
    "DEFAULT_MARGINS",
    "ReservedAreas",
    "SheetLayout",
    "table_layout",
    "TextBox",
    "title_block_layout",
    "Occupancy",
    "place_balloon",
    "place_balloon_group",
    "place_dimension_text",
    "place_free_label",
    "place_leader_label",
    "place_view_label",
    "fit_view_grid",
    "layout_view_grid",
    "notes_layout_for",
    "paper_size",
    "sheet_commands",
    "sheet_layout",
    "stack_blocks",
    "title_layout_for",
    "zone_layout",
]
