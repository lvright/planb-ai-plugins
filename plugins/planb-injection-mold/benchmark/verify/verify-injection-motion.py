"""
回读机构样件的独立实体，核对斜导柱脱离临界区、限位与斜顶扫掠
"""
import argparse
import json
import math
from pathlib import Path
import sys

import cadquery as cq

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "host" / "python"))
from mold_motion import angle_pin_plan, driven_distance, swept_clearance


def check_drives():
    body = {"xMm": 70, "yMm": 70, "zMm": 75}
    for axis in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0)):
        for sign in (1, -1):
            plate = {"id": "mount", "zTopMm": 50 if sign > 0 else 0, "zBottomMm": 0 if sign > 0 else -50}
            center = {"xMm": axis[0] * 130, "yMm": axis[1] * 130, "zMm": -sign * 38.5}
            for stroke in (10, 50):
                pin = angle_pin_plan(plate, [plate], axis, body, center, stroke, 15,
                                     {"diaMm": 12, "headDiaMm": 20, "headThicknessMm": 7}, 0.26, 70)
                slope = ((pin["entryX"] - pin["exitX"]) * axis[0] + (pin["entryY"] - pin["exitY"]) * axis[1]) / 50
                assert abs(-sign * slope - math.tan(math.radians(15))) < 1e-6
                assert pin["driveInsufficient"] == (stroke == 50)
                assert pin["openingMm"] < pin["releaseMm"]
                assert abs(driven_distance(pin, 0)) < 1e-5
                assert abs(driven_distance(pin, pin["openingMm"]) - min(pin["driveStrokeMm"], stroke)) < 1e-5
    # 首末两处均避让，中途有一根立柱撞入滑块。
    obstacle = {"id": "post", "xMm": 50, "yMm": 4, "radiusMm": 3, "zMinMm": -1, "zMaxMm": 1}
    (gap, key), bounds = swept_clearance({"xMm": 0, "yMm": 0, "zMm": 0},
                                         {"xMm": 10, "yMm": 10, "zMm": 10},
                                         [1, 0, 0], 100, [obstacle])
    assert key == "post" and gap == -4 and bounds[0] == [-5, 105]


def check_assembly(folder):
    plan = json.loads((folder / "machining-plan.json").read_text(encoding="utf-8"))

    def part(name):
        return cq.importers.importStep(str(folder / "parts" / (name + ".step"))).val()

    assert plan["sliders"] and plan["lifters"]
    for index, slider in enumerate(plan["sliders"], 1):
        pin = slider["anglePin"]
        assert pin["driveInsufficient"] is False
        assert pin["plateId"] != slider["slot"]["plateId"]
        base = "slider-" + str(index)
        slider_body = part(base)
        guide = part(base + "-angle-pin")
        seat = part(base + "-seat")
        stop = part(base + "-stop")
        assert stop.distance(seat) < 0.01
        assert abs(slider_body.distance(stop) - slider["strokeMm"]) < 0.01
        points = [row["openingMm"] for row in slider["motion"]["samples"]]
        points += [pin["shoulderOpeningMm"] + (pin["openingMm"] - pin["shoulderOpeningMm"]) * i / 10
                   for i in range(1, 10)]
        points += [pin["openingMm"] + (pin["releaseMm"] - pin["openingMm"]) * i / 10 for i in range(1, 10)]
        for opening in points:
            distance = driven_distance(pin, opening)
            moving = slider_body.translate(tuple(c * distance for c in slider["axis"]))
            pin_at_opening = guide.translate((0, 0, pin["openingSign"] * opening))
            assert abs(pin_at_opening.intersect(moving).Volume()) < 1e-5, opening
            assert moving.distance(seat) < 0.01
            assert abs(moving.distance(stop) - (slider["strokeMm"] - distance)) < 0.01
            if pin["deadTravelMm"] <= opening <= pin["openingMm"]:
                assert pin_at_opening.distance(moving) < 0.001
        print(f"{slider['id']} 导柱 {len(points)} 个位置无实体重叠，横移 {slider['strokeMm']} mm，脱开开距 {pin['releaseMm']} mm")
    for index, lifter in enumerate(plan["lifters"], 1):
        rod = part("lifter-" + str(index) + "-rod")
        core = part("insert-core")
        support = part("plate-support-plate")
        wear = part("lifter-" + str(index) + "-wear")
        assert lifter["motion"]["sweepVerified"] and lifter["motion"]["sweepOverlapMm3"] == 0
        for step in range(9):
            dz = lifter["strokeMm"] * step / 8
            lateral = dz * math.tan(math.radians(lifter["angleDeg"]))
            pose = rod.translate((lateral * lifter["axis"][0], lateral * lifter["axis"][1], dz))
            assert abs(pose.intersect(core).Volume()) < 0.001
            assert abs(pose.intersect(support).Volume()) < 0.001
            assert abs(pose.distance(wear) - lifter["guideSlot"]["clearanceMm"]) < 0.001
        print(f"{lifter['id']} 斜顶杆 9 个位置通过，型芯扫掠无干涉，横移 {lifter['motion']['lateralTravelMm']} mm")
    assert all(spring["travelInsufficient"] and spring["selectionRequired"] for spring in plan["springs"])
    assert any(slider["insert"]["strokeInsufficient"] for slider in plan["sliders"])
    print("侧孔未完全退出及弹簧压并风险均已识别，禁止按此样件开模")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path, help="P1 机构验收样件的 3d 目录")
    args = parser.parse_args()
    check_drives()
    check_assembly(args.folder)
