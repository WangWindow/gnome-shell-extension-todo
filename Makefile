ifeq ($(FILTER),)
	FILTER=".*"
endif

STOP_ON_FAIL=""
ifneq ($(STOP),)
	STOP_ON_FAIL="-s"
endif

.PHONY: test
test:
	@GJS_PATH=.:./unit/jsOverride:./unit/lib/:$(GJS_PATH) GI_TYPELIB_PATH=/usr/lib/gnome-shell:/usr/lib/mutter:$(GI_TYPELIB_PATH) LD_LIBRARY_PATH=/usr/lib/gnome-shell:$(LD_LIBRARY_PATH) ./unit/run.js --gjsunit_filter $(FILTER) $(STOP_ON_FAIL)
