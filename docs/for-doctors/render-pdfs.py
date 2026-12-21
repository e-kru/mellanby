"""Generate print PDFs from the maintained HTML templates on macOS (no network).
Uses CoreText and Quartz rather than a browser print engine. The HTML print
templates are the canonical sources; this native layout is a fallback.
"""
from pathlib import Path
from html.parser import HTMLParser
import json
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
SOURCES = ("praxis-info", "patienten-info", "infokarte", "papierprotokoll", "beispielbericht")
class Content(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.capture = ""
        self.text = ""
        self.blocks = []
        self.table = False
        self.row = []
        self.cell = ""
        self.cell_tag = ""
        self.in_svg = False
    def handle_starttag(self, tag, attrs):
        if tag == "svg":
            self.in_svg = True
        if self.in_svg:
            return
        if tag == "table":
            self.table = True
        if self.table:
            if tag == "tr":
                self.row = []
            elif tag in ("td", "th"):
                self.cell_tag = tag
                self.cell = ""
            elif tag in ("br",) and self.cell_tag:
                self.cell += "\n"
            elif tag == "div" and self.cell:
                self.cell += "\n"
            return
        if self.capture:
            if tag == "br":
                self.text += "\n"
            return
        if tag in ("h1", "h2", "p", "li", "footer", "figcaption"):
            self.capture = tag
            self.text = ""
    def handle_data(self, data):
        if self.in_svg:
            return
        if self.table:
            if self.cell_tag:
                self.cell += data
        elif self.capture:
            self.text += data
    def handle_endtag(self, tag):
        if tag == "svg":
            self.in_svg = False
            return
        if self.in_svg:
            return
        if self.table:
            if tag == self.cell_tag:
                self.row.append(self.cell.strip())
                self.cell_tag = ""
            if tag == "tr":
                self.blocks.append({"kind":"tableRow", "text":"", "cells":self.row})
            if tag == "table":
                self.table = False
                self.blocks.append({"kind":"tableEnd", "text":""})
            return
        if tag == self.capture:
            self.blocks.append({"kind":self.capture,"text":self.text.strip()})
            self.capture = ""
    def error(self, message):
        raise ValueError(message)

with tempfile.TemporaryDirectory(prefix="mellanby-pdf-") as tmp:
    files=[]
    for source in SOURCES:
        parser=Content()
        parser.feed((ROOT/(source+".html")).read_text())
        files.append({"name":source,"a6":source=="infokarte","blocks":parser.blocks})
    payload=Path(tmp)/"source.json"
    payload.write_text(json.dumps(files, ensure_ascii=False))
    subprocess.run(["swift","-module-cache-path",str(Path(tempfile.gettempdir())/"mellanby-swift-cache"),str(ROOT/"render-pdfs.swift"),str(payload),str(ROOT)],check=True)
