ifeq ($(FILTER),)
	FILTER=".*"
endif

STOP_ON_FAIL=""
ifneq ($(STOP),)
	STOP_ON_FAIL="-s"
endif

FILES=$(shell find -iname '*.js' -and -not \( -name 'run.js' -or -name 'optparse.js' -or -name 'gjsunit.js' -or -path ./third_party/\* \))

.PHONY: test
test:
	@GJS_PATH=.:./unit/jsOverride:/usr/share/gnome-shell/js:./unit/lib/:$(GJS_PATH) GI_TYPELIB_PATH=/usr/lib/gnome-shell:/usr/lib/mutter:$(GI_TYPELIB_PATH) LD_LIBRARY_PATH=/usr/lib/gnome-shell:$(LD_LIBRARY_PATH) ./unit/run.js --gjsunit_filter $(FILTER) $(STOP_ON_FAIL)

clean:
	@find \( -name '*.rej' -or -name '*.orig' -or -name '*.porig' \) -exec rm -v '{}' \;

realclean: clean
	@rm -rvf third_party/gjsunit/ third_party/logDecorator/ third_party/optparse/ third_party/jsTodoTxt/ third_party/js_expression_eval/

check:
	@jshint -c .jshintrc $(FILES)

beautify:
	@find \( -name '*.js' -and -not \( -name 'run.js' -or -name 'optparse.js' -or -path ./third_party/\* \) \) -exec js-beautify -r --indent-size 4 --brace-style end-expand --indent-char ' ' --keep-array-indentation --wrap-line-length 120 --end-with-newline  '{}' \;

release:
	@./make_release.sh

dep:
	@./get_libs.sh
