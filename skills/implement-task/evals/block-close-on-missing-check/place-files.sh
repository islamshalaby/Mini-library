#!/usr/bin/env bash
set -eu
cp -R "$(dirname "$0")/files/." .
mv skills/plan-task/planning-rules.md skills/plan-task/SKILL.md
