#!/bin/sh
xgettext -k_ -kN_ -o messages.pot --no-wrap --package-name="todo.txt gnome-shell extension" ../*.js ../preferences/*.js
python ./extract_settings.py
