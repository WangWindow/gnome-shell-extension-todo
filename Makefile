FILES=$(shell find -iname '*.js' -and -not \( -name 'run.js' -or -path ./third_party/\* -or -path ./node_modules/\* \))

.PHONY: test check
help:
	@echo "Following targets are available:"
	@echo "\thelp      show this help (default action if no target specified)"
	@echo "\ttest      run unit tests"
	@echo "\tcheck     perform jshint checks on project code"
	@echo "\tbeautify  style the code with js-beautify"
	@echo "\tdep       download and setup external depencies"
	@echo "\tclean     remove all temporary files (*.rej, *.orig, *.porig, *~)"
	@echo "\trealclean remove all temporary files and external dependencies"
	@echo "\trelease   tags repo with new version and creates a new zip file for distribution"
	@echo "\tvalidate  validates settings.json file"
	@echo "\txml       creates settings xml file, based on json file"
	@echo "\tschema    compiles settings xml into schema"
	@echo "\tinstall   prepares directory to be used as extension in gnome-shell"

test:
	@$(if $(COVERAGE),GJS_COVERAGE_PREFIXES=$(shell pwd) GJS_COVERAGE_OUTPUT=.coverage,) $(firstword $(JASMINE) jasmine) $(if $(MAKE_TERMOUT),--color,--no-color) $(if $(V),--verbose,)
	@$(if $(COVERAGE),lcov -r .coverage/coverage.lcov "**/third_party/**/*" "**/unit/**/*" "**/spec/*" -o .coverage/coverage.lcov)

.coverage/coverage.lcov: COVERAGE=1
.coverage/coverage.lcov: test

html-coverage: .coverage/coverage.lcov
	@rm -rf coverage
	@$(firstword $(GEN_HTML) genhtml) --output-directory coverage --branch-coverage .coverage/coverage.lcov

clean:
	@find \( -name '*.rej' -or -name '*.orig' -or -name '*.porig' -or -name '*~' \) -exec rm -v '{}' \;
	@rm -rfv .coverage

realclean: clean
	@git submodule deinit --all
	@rm -rfv schemas
	@rm -rfv coverage

check:
	@$(if $(shell command -v $(ESLINT) 2> /dev/null),$(ESLINT),\
		$(if $(shell command -v eslint 2> /dev/null),eslint,\
			$(if $(shell command -v npx 2> /dev/null),npx eslint,\
				$(if $(shell command -v npm 2> /dev/null),$(shell npm bin)/eslint,\
					"**Eslint not found**"\
				)\
			)\
		)\
	)\
	$(if $(FIX),--fix,) $(FILES)


beautify: FIX=1
beautify: check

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

install: realclean dep schema
