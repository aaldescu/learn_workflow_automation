#!/usr/bin/env python3
"""Interactive CLI quiz for Workflow Engineering roadmap."""

from __future__ import annotations

import json
from pathlib import Path

DATA_FILE = Path(__file__).with_name("quiz_data.json")


def load_data() -> dict:
    with DATA_FILE.open("r", encoding="utf-8") as f:
        return json.load(f)


def grade_label(score_pct: float) -> str:
    if score_pct >= 90:
        return "Expert-ready"
    if score_pct >= 75:
        return "Advanced"
    if score_pct >= 60:
        return "Intermediate"
    return "Foundation needed"


def ask_choice(prompt: str, valid: set[str]) -> str:
    while True:
        value = input(prompt).strip().upper()
        if value in valid:
            return value
        print(f"Invalid choice. Expected one of: {', '.join(sorted(valid))}")


def run_quiz(quiz_key: str, quiz: dict) -> None:
    title = quiz["title"]
    questions = quiz["questions"]

    print("\n" + "=" * 70)
    print(f"{quiz_key}: {title}")
    print("=" * 70)

    score = 0
    for idx, item in enumerate(questions, start=1):
        print(f"\nQ{idx}. {item['q']}")
        for i, opt in enumerate(item["options"], start=1):
            print(f"  {i}. {opt}")

        valid_answers = {str(n) for n in range(1, len(item["options"]) + 1)}
        answer = ask_choice("Your answer (number): ", valid_answers)
        if int(answer) == item["answer"]:
            print("  Correct")
            score += 1
        else:
            correct_text = item["options"][item["answer"] - 1]
            print(f"  Incorrect. Correct answer: {item['answer']}. {correct_text}")
        print(f"  Why: {item['explain']}")

    total = len(questions)
    pct = (score / total) * 100 if total else 0.0
    print("\n" + "-" * 70)
    print(f"Result: {score}/{total} ({pct:.1f}%)")
    print(f"Level: {grade_label(pct)}")

    if pct < 60:
        print("Next step: Re-read module notes and rebuild the exercise with failure cases.")
    elif pct < 75:
        print("Next step: Add stronger idempotency and observability controls.")
    elif pct < 90:
        print("Next step: Practice one interview-level project from course/projects.md.")
    else:
        print("Next step: Run FINAL and perform a full architecture review on one real workflow.")


def main() -> None:
    data = load_data()
    keys = list(data.keys())

    print("Workflow Engineering Interactive Quiz")
    print("Available quizzes:")
    for key in keys:
        print(f"  - {key}: {data[key]['title']}")

    valid_keys = {k.upper() for k in keys}

    while True:
        selected = ask_choice("\nSelect quiz key (or X to exit): ", valid_keys | {"X"})
        if selected == "X":
            print("Exiting. Keep shipping robust workflows.")
            return
        run_quiz(selected, data[selected])


if __name__ == "__main__":
    main()
