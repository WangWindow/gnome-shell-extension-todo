#!/bin/sh
rm todo.zip
glib-compile-schemas schemas
zip todo.zip -r * -i@dist_files.lst
