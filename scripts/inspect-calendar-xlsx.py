import json
import re
import sys
from datetime import datetime, timedelta
import xml.etree.ElementTree as ET
import zipfile

MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"m": MAIN_NS, "r": REL_NS}


def workbook_rows(filename):
    with zipfile.ZipFile(filename) as archive:
        shared = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = [
                "".join(node.text or "" for node in item.iter(f"{{{MAIN_NS}}}t"))
                for item in root
            ]

        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        relationships = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in relationships}

        for sheet in workbook.find("m:sheets", NS):
            target = targets[sheet.attrib[f"{{{REL_NS}}}id"]].lstrip("/")
            if not target.startswith("xl/"):
                target = "xl/" + target
            root = ET.fromstring(archive.read(target))
            rows = []
            for row in root.findall(".//m:sheetData/m:row", NS):
                values = {}
                for cell in row.findall("m:c", NS):
                    column = re.match(r"[A-Z]+", cell.attrib.get("r", "")).group()
                    cell_type = cell.attrib.get("t")
                    value_node = cell.find("m:v", NS)
                    if cell_type == "inlineStr":
                        value = "".join(node.text or "" for node in cell.findall(".//m:t", NS))
                    elif value_node is None:
                        value = ""
                    elif cell_type == "s":
                        value = shared[int(value_node.text)]
                    elif cell_type == "b":
                        value = value_node.text == "1"
                    else:
                        value = value_node.text
                    values[column] = value
                if values:
                    rows.append(values)
            yield sheet.attrib["name"], rows


def excel_date(value):
    return (datetime(1899, 12, 30) + timedelta(days=int(value))).strftime("%Y-%m-%d")


def calendar_data(paths):
    production = list(workbook_rows(paths[0]))[0][1][5:]
    stories = list(workbook_rows(paths[1]))[0][1][5:]
    ads = list(workbook_rows(paths[2]))[0][1][5:]
    rows = []
    for row in production:
        rows.append({
            "sourceId": row["A"], "kind": "Feed", "type": row["B"], "title": row["C"],
            "deadline": excel_date(row["D"]), "approvalDate": excel_date(row["E"]),
            "postDate": excel_date(row["F"]), "owner": row["G"], "referenceTitle": row["H"],
            "reference": row["I"], "copy": row["J"], "dataLink": row["K"],
            "assetsLink": row["L"], "status": row["M"], "notes": row["N"],
        })
    for row in stories:
        rows.append({
            "sourceId": row["A"], "kind": "Story", "type": "Story", "day": row["B"],
            "format": row["C"], "title": row["D"], "deadline": excel_date(row["E"]),
            "postDate": excel_date(row["F"]), "owner": row["G"], "referenceTitle": row["H"],
            "reference": row["I"], "copy": row["J"], "dataLink": row["K"],
            "assetsLink": row["L"], "status": row["M"], "notes": row["N"],
        })
    for row in ads:
        rows.append({
            "sourceId": row["A"], "kind": "Ads", "type": "Campaign", "creativeType": row["B"],
            "title": row["C"], "platform": row["D"], "deadline": excel_date(row["E"]),
            "approvalDate": excel_date(row["F"]), "postDate": excel_date(row["G"]),
            "runEnd": excel_date(row["H"]), "audienceBudget": row["I"],
            "referenceTitle": row["J"], "reference": row["K"], "copy": row["L"],
            "dataLink": row["M"], "assetsLink": row["N"], "status": row["O"], "notes": row["P"],
        })
    return rows


def main(args):
    if args and args[0] == "--build":
        output, paths = args[1], args[2:]
        rows = calendar_data(paths)
        meta = {
            "revision": "bimmantra-december-2026-v2", "month": "2026-12",
            "sourceFiles": [path.rsplit("\\", 1)[-1].rsplit("/", 1)[-1] for path in paths],
            "counts": {"Feed": 23, "Story": 31, "Ads": 10},
        }
        content = (
            "/* Imported from the three user-supplied Bimmantra December 2026 workbooks. */\n"
            "window.DIGIVIK_BIMMANTRA_DECEMBER_META=" + json.dumps(meta, ensure_ascii=False, indent=2) + ";\n"
            "window.DIGIVIK_BIMMANTRA_DECEMBER=" + json.dumps(rows, ensure_ascii=False, indent=2) + ";\n"
        )
        with open(output, "w", encoding="utf-8", newline="\n") as destination:
            destination.write(content)
        print(f"Built {output} with {len(rows)} calendar items.")
        return
    for path in args:
        print(f"\nFILE {path}")
        for name, rows in workbook_rows(path):
            print(f"SHEET {name} ROWS {len(rows)}")
            print(json.dumps(rows, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main(sys.argv[1:])
