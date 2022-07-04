#!/bin/sh
xgettext -k_ -kN_ -o messages.pot --no-wrap --package-name="todo.txt gnome-shell extension" ../*.js ../libs/*.js
python ./extract_settings.py
