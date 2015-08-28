#!/bin/sh
for lang in en nl zh_CN; do
	msgmerge -U po/${lang}.po messages.pot;
done
