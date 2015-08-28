#!/bin/sh
xgettext -k_ -kN_ -o messages.pot ../**/*.js
python ./extract_settings.py
