#!/bin/sh
rm todo.zip
LATEST_TAG=`hg tip --template '{latesttag}\n'`
LATEST_VERSION=`echo ${LATEST_TAG} | sed -e 's/v//'`
NEW_VERSION=$((LATEST_VERSION+1))
json -I -f metadata.json -E "this.version = ${NEW_VERSION}"
hg commit -m "Update metadata"
hg tag "v${NEW_VERSION}"
glib-compile-schemas schemas
zip "todo.txt@bart.libert.gmail.com-v${NEW_VERSION}.zip" -r * -i@dist_files.lst
