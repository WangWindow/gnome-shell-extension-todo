#!/bin/sh
xgettext -k_ -kN_ -o messages.pot ../*.js ../preferences/*.js
python ./extract_settings.py
