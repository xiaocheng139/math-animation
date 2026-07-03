from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION_START
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


OUT = Path("小学乘法算术题100道.docx")

TYPE_1 = [
    (30, 4), (60, 7), (80, 5), (90, 6), (200, 3),
    (300, 4), (400, 6), (500, 8), (700, 9), (900, 5),
    (20, 30), (30, 50), (40, 60), (50, 70), (80, 90),
    (120, 5), (150, 4), (160, 3), (180, 5), (240, 4),
    (250, 6), (320, 3), (360, 2), (420, 5), (450, 4),
    (600, 7), (800, 8), (1000, 6), (1200, 5), (1500, 4),
    (2000, 3), (2500, 2), (40, 25), (50, 36), (60, 45),
    (70, 80), (90, 100), (110, 30), (130, 20), (140, 50),
    (160, 40), (180, 30), (210, 40), (230, 20), (260, 30),
    (280, 20), (310, 30), (330, 20), (400, 25), (500, 20),
]

TYPE_2 = [
    (5, 6), (6, 7), (7, 8), (8, 9), (9, 6),
    (12, 5), (15, 4), (16, 5), (18, 5), (20, 7),
    (24, 4), (25, 8), (30, 6), (40, 8), (50, 9),
    (60, 8), (70, 6), (80, 7), (90, 5), (100, 9),
    (120, 6), (150, 4), (200, 5), (250, 4), (300, 3),
    (20, 10), (30, 20), (40, 30), (50, 40), (60, 50),
    (70, 60), (80, 70), (90, 80), (100, 90), (120, 50),
    (150, 60), (200, 40), (250, 20), (300, 30), (400, 20),
    (500, 10), (600, 10), (700, 10), (800, 10), (900, 10),
    (25, 20), (35, 20), (45, 20), (55, 20), (65, 20),
]


def assert_problem_sets() -> None:
    assert len(TYPE_1) == 50
    assert len(TYPE_2) == 50

    for a, b in TYPE_1 + TYPE_2:
        product = a * b
        assert product <= 10000, (a, b, product)

    for a, b in TYPE_1:
        assert "0" in str(a) or "0" in str(b), (a, b)

    allowed_inverse_answers = set(range(2, 10)) | set(range(10, 100, 10))
    for a, b in TYPE_2:
        assert b in allowed_inverse_answers, (a, b)


def set_cell_shading(cell, fill: str) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_cell_margins(cell, top=80, start=120, bottom=80, end=120) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for margin_name, margin_value in (
        ("top", top),
        ("start", start),
        ("bottom", bottom),
        ("end", end),
    ):
        node = tc_mar.find(qn(f"w:{margin_name}"))
        if node is None:
            node = OxmlElement(f"w:{margin_name}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(margin_value))
        node.set(qn("w:type"), "dxa")


def set_cell_width(cell, width_dxa: int) -> None:
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_w = tc_pr.find(qn("w:tcW"))
    if tc_w is None:
        tc_w = OxmlElement("w:tcW")
        tc_pr.append(tc_w)
    tc_w.set(qn("w:w"), str(width_dxa))
    tc_w.set(qn("w:type"), "dxa")


def set_table_geometry(table, col_widths_dxa) -> None:
    tbl_pr = table._tbl.tblPr
    tbl_w = tbl_pr.find(qn("w:tblW"))
    if tbl_w is None:
        tbl_w = OxmlElement("w:tblW")
        tbl_pr.append(tbl_w)
    tbl_w.set(qn("w:w"), str(sum(col_widths_dxa)))
    tbl_w.set(qn("w:type"), "dxa")

    tbl_ind = tbl_pr.find(qn("w:tblInd"))
    if tbl_ind is None:
        tbl_ind = OxmlElement("w:tblInd")
        tbl_pr.append(tbl_ind)
    tbl_ind.set(qn("w:w"), "120")
    tbl_ind.set(qn("w:type"), "dxa")

    tbl_layout = tbl_pr.find(qn("w:tblLayout"))
    if tbl_layout is None:
        tbl_layout = OxmlElement("w:tblLayout")
        tbl_pr.append(tbl_layout)
    tbl_layout.set(qn("w:type"), "fixed")

    old_grid = table._tbl.tblGrid
    if old_grid is not None:
        table._tbl.remove(old_grid)
    tbl_grid = OxmlElement("w:tblGrid")
    for width in col_widths_dxa:
        grid_col = OxmlElement("w:gridCol")
        grid_col.set(qn("w:w"), str(width))
        tbl_grid.append(grid_col)
    table._tbl.insert(1, tbl_grid)

    for row in table.rows:
        for idx, cell in enumerate(row.cells):
            set_cell_width(cell, col_widths_dxa[idx])
            set_cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def set_paragraph_style(paragraph, size=11, bold=False, color="000000") -> None:
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(4)
    paragraph.paragraph_format.line_spacing = 1.25
    for run in paragraph.runs:
        run.font.name = "Calibri"
        run._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.color.rgb = RGBColor.from_string(color)


def add_heading(doc: Document, text: str) -> None:
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(14)
    paragraph.paragraph_format.space_after = Pt(7)
    run = paragraph.add_run(text)
    run.font.name = "Calibri"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    run.font.size = Pt(13)
    run.font.bold = True
    run.font.color.rgb = RGBColor(46, 116, 181)


def add_problem_table(doc: Document, problems, kind: str, start_no: int) -> None:
    rows = 25
    table = doc.add_table(rows=rows, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.style = "Table Grid"
    set_table_geometry(table, [4620, 4620])

    for r in range(rows):
        for c in range(2):
            idx = r + c * rows
            number = start_no + idx
            a, b = problems[idx]
            if kind == "direct":
                text = f"{number}.  {a} × {b} = ______"
            else:
                text = f"{number}.  {a} × □ = {a * b}"
            cell = table.cell(r, c)
            paragraph = cell.paragraphs[0]
            paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
            paragraph.add_run(text)
            set_paragraph_style(paragraph, size=11)


def add_answer_table(doc: Document) -> None:
    answers = [(i + 1, a * b) for i, (a, b) in enumerate(TYPE_1)]
    answers += [(i + 51, b) for i, (a, b) in enumerate(TYPE_2)]

    add_heading(doc, "答案")
    table = doc.add_table(rows=25, cols=4)
    table.alignment = WD_TABLE_ALIGNMENT.LEFT
    table.style = "Table Grid"
    set_table_geometry(table, [2310, 2310, 2310, 2310])

    for r in range(25):
        for c in range(4):
            idx = r + c * 25
            number, answer = answers[idx]
            cell = table.cell(r, c)
            paragraph = cell.paragraphs[0]
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            paragraph.add_run(f"{number}. {answer}")
            set_paragraph_style(paragraph, size=10)


def setup_document(doc: Document) -> None:
    section = doc.sections[0]
    section.page_width = Inches(8.5)
    section.page_height = Inches(11)
    section.top_margin = Inches(1)
    section.right_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.header_distance = Inches(0.492)
    section.footer_distance = Inches(0.492)

    styles = doc.styles
    normal = styles["Normal"]
    normal.font.name = "Calibri"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    normal.font.size = Pt(11)
    normal.paragraph_format.space_after = Pt(6)
    normal.paragraph_format.line_spacing = 1.25

    title_style = styles["Title"]
    title_style.font.name = "Calibri"
    title_style._element.rPr.rFonts.set(qn("w:eastAsia"), "Microsoft YaHei")
    title_style.font.size = Pt(22)
    title_style.font.bold = True
    title_style.font.color.rgb = RGBColor(11, 37, 69)


def build_docx() -> None:
    assert_problem_sets()

    doc = Document()
    setup_document(doc)

    title = doc.add_paragraph(style="Title")
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title.paragraph_format.space_after = Pt(8)
    title.add_run("小学乘法算术题 100 道")

    meta = doc.add_paragraph()
    meta.alignment = WD_ALIGN_PARAGRAPH.CENTER
    meta.add_run("姓名：__________    日期：__________    用时：__________")
    set_paragraph_style(meta, size=10, color="555555")

    note = doc.add_paragraph()
    note.add_run("说明：第 1-50 题为带 0 乘数的直接计算，第 51-100 题为反推填空。所有题目的乘积均不超过 10000。")
    set_paragraph_style(note, size=10, color="555555")

    add_heading(doc, "一、直接计算")
    add_problem_table(doc, TYPE_1, "direct", 1)

    add_heading(doc, "二、反推填空")
    add_problem_table(doc, TYPE_2, "inverse", 51)

    doc.add_section(WD_SECTION_START.NEW_PAGE)
    add_answer_table(doc)

    doc.save(OUT)


if __name__ == "__main__":
    build_docx()
    print(OUT.resolve())
