ifeq ($(JHBUILD_HOME),)
	JHBUILD_HOME=${HOME}/jhbuild
endif
ifeq ($(FILTER),)
	FILTER=".*"
endif

STOP_ON_FAIL=""
ifneq ($(STOP),)
	STOP_ON_FAIL="-s"
endif

DEBUGCOMMAND=
ifneq ($(DEBUG),)
	DEBUGCOMMAND=libtool --mode=execute gdb --args
endif

FILES=$(shell find -iname '*.js' -and -not \( -name 'run.js' -or -path ./third_party/\* \))

GJS_PATH=.:unit/jsOverride/:${JHBUILD_HOME}/checkout/gnome-shell/js/
GI_TYPELIB_PATH=${JHBUILD_HOME}/checkout/gnome-shell/src/:${JHBUILD_HOME}/checkout/mutter/src:/usr/lib/x86_64-linux-gnu/girepository-1.0/
LD_LIBRARY_PATH=${JHBUILD_HOME}/install/lib/gnome-shell/
export GJS_PATH
export GI_TYPELIB_PATH
export LD_LIBRARY_PATH

.PHONY: test
test:
	@${DEBUGCOMMAND} ${JHBUILD_HOME}/checkout/gnome-shell/src/run-js-test ./unit/run.js --gjsunit_filter ${FILTER} ${STOP_ON_FAIL}

clean:
	@find \( -name '*.rej' -or -name '*.orig' -or -name '*.porig' \) -exec rm -v '{}' \;

realclean: clean
	@rm -rvf third_party/gjsunit/ third_party/logDecorator/ third_party/optparse/ third_party/jsTodoTxt/ third_party/js_expression_eval/ third_party/logger/

check:
	@jshint -c .jshintrc $(FILES)

beautify:
	@find \( -name '*.js' -and -not \( -name 'run.js' -or -path ./third_party/\* \) \) -exec js-beautify -r --indent-size 4 --brace-style end-expand --indent-char ' ' --keep-array-indentation --wrap-line-length 120 --end-with-newline  '{}' \;

release:
	@./make_release.sh

dep:
	@./get_libs.sh

validate:
	@python ./validate_settings.py

xml:
	@python ./json2schema.py

schema: xml
	@glib-compile-schemas schemas

install: dep schema
