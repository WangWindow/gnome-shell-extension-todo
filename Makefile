UUID := todo@choco2233
INSTALL_DIR := $(HOME)/.local/share/gnome-shell/extensions/$(UUID)
DIST := metadata.json extension.js prefs.js stylesheet.css libs schemas locale COPYING README.md CHANGELOG.md
JS_FILES := extension.js prefs.js $(shell find libs -name '*.js' | sort)

.PHONY: all schemas check install uninstall pack clean

all: schemas

schemas:
	@glib-compile-schemas --strict schemas

check:
	@for file in $(JS_FILES); do node --check "$$file" || exit 1; done
	@glib-compile-schemas --strict --dry-run schemas
	@echo "Syntax and schema checks passed"

install: schemas
	@rm -rf "$(INSTALL_DIR)"
	@mkdir -p "$(INSTALL_DIR)"
	@cp -r $(DIST) "$(INSTALL_DIR)/"
	@glib-compile-schemas "$(INSTALL_DIR)/schemas"
	@echo "Installed to $(INSTALL_DIR)"
	@echo "Enable with: gnome-extensions enable $(UUID)"
	@echo "On Wayland, log out and back in before enabling."

uninstall:
	@rm -rf "$(INSTALL_DIR)"
	@echo "Removed $(INSTALL_DIR)"

pack: schemas
	@rm -f "$(UUID).zip"
	@zip -qr "$(UUID).zip" $(DIST)
	@echo "Created $(UUID).zip"

clean:
	@rm -f "$(UUID).zip"
	@rm -f schemas/gschemas.compiled
