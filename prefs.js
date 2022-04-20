const { Gtk, Gdk, Gio } = imports.gi;

const ExtensionUtils = imports.misc.extensionUtils;
const Extension = ExtensionUtils.getCurrentExtension();
const Settings = Extension.imports.settings.Settings;
const Utils = Extension.imports.utils;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;


const schema = 'org.gnome.shell.extensions.TodoTxt';
//
// const PAGE = 0;
// const SECTION = 1;
//
var Prefs = class {

    constructor(schema) {
        const params = {
            settingsFile: `${Extension.path}/settings.json`,
            schema
        };
        // this.hiddenTabs = [];
        // this.hiddenSections = [];
        // this.shownSections = [];
        // this.shownTabs = [];
        this.settings = new Settings(params);
        this.builder = Gtk.Builder.new();
        this.builder.add_from_file(`${Extension.path}/prefs.xml`);
        // this.creator = new Extension.imports.prefsCreator.PrefsCreator(this.settings);
    }

    _connectBooleans() {
        for (const [boolean, ] of this.settings.getAll('boolean')) {
            const button = this.builder.get_object(`${boolean}-switch`);
            if (button === null) {
                log(`${boolean} not supported`);
                continue;
            }
            button.connect('state-set', (object) => {
                log(`changing boolean ${boolean} to ${object.active}`);
                this.settings.set(boolean, object.active);
            });
            button.set_active(this.settings.get(boolean));
        }
    }

    _connectIntegers() {
        for (const [integer, ] of this.settings.getAll('integer')) {
            const combo = this.builder.get_object(`${integer}-combo`);
            if (combo === null) {
                log(`${integer} not supported`);
                continue;
            }
            combo.connect('notify::selected', (object) => {
                log(`changing integer ${integer} to ${object.get_selected()}`);
                this.settings.set(integer, object.get_selected());
            });
            combo.set_selected(this.settings.get(integer));
        }
    }

    _selectPath(entryTarget, title, setting) {
        let dialogTitle = _("Select file");
        if (title !== null) {
            dialogTitle = title;
        }
        const chooser = new Gtk.FileChooserDialog({
            title: dialogTitle,
            action: Gtk.FileChooserAction.OPEN,
            modal: true
        });

        chooser.add_button(_("Cancel"), Gtk.ResponseType.CANCEL);
        chooser.add_button(_("Open"), Gtk.ResponseType.OK);
        chooser.set_default_response(Gtk.ResponseType.OK);
        chooser.connect('response', (dialog, response_id) => {
            if (response_id === Gtk.ResponseType.OK) {
                const file = dialog.get_file();
                if (file) {
                    log(`changing path ${setting} to ${file.get_path()}`);
                    entryTarget.set_subtitle(file.get_path());
                    this.settings.set(setting, file.get_path());
                }
            }
            dialog.destroy();
        });
        chooser.show();
    }

    _connectPaths() {
        for (const [path, ] of this.settings.getAll('path')) {
            const row = this.builder.get_object(`${path}-path`);
            if (row === null) {
                log(`${path} not supported`);
                continue;
            }
            row.connect('activated', (ignored_object) => {
                this._selectPath(row, _(this.settings.getExtraParams(path)['description']), path);
            });
            row.set_subtitle(this.settings.get(path));
        }
    }

    _connectStrings() {
        for (const [string, data] of this.settings.getAll('string')) {
            if (data['widget'] !== undefined) {
                continue;
            }
            const entry = this.builder.get_object(`${string}-entry`);
            if (entry === null) {
                log(`${string} not supported`);
                continue;
            }
            const focusController = new Gtk.EventControllerFocus();
            focusController.connect('leave', (ignored_object) => {
                log(`Setting ${string} to ${entry.get_text()}`);
                this.settings.set(string, entry.get_text());
            });
            entry.add_controller(focusController);

            entry.connect('activate', (ignored_object) => {
                log(`Setting ${string} to ${entry.get_text()}`);
                this.settings.set(string, entry.get_text());
            });
            entry.set_text(this.settings.get(string));
        }
    }

    _connectColors() {
        for (const [string, data] of this.settings.getAll('string')) {
            if (data['widget'] !== 'color') {
                continue;
            }

            const button = this.builder.get_object(`${string}-color-button`);
            if (button === null) {
                log(`${string} not supported`);
                continue;
            }

            const currentColor = new Gdk.RGBA();
            currentColor.parse(this.settings.get(string));
            button.set_rgba(currentColor);

            button.connect('color-set', (ignored_object) => {
                const color = button.get_rgba().to_string();
                log(`Setting ${string} to ${color}`);
                this.settings.set(string, color);
            });
        }
    }

    _connectSpins() {
        for (const [integer, data] of this.settings.getAll('integer')) {
            if (data['widget'] !== 'spin') {
                continue;
            }

            const button = this.builder.get_object(`${integer}-spin-button`);
            if (button === null) {
                log(`${integer} not supported`);
                continue;
            }

            button.set_value(this.settings.get(integer));

            button.connect('value-changed', (entry) => {
                log(`Setting ${integer} to ${entry.get_value_as_int()}`);
                this.settings.set(integer, entry.get_value_as_int());
            });
        }
    }

    _connectHelps() {
        for (const [help, data] of this.settings.getAll('help')) {
            const button = this.builder.get_object(`${help}-help-button`);
            if (button === null) {
                log(`${help} not supported`);
                continue;
            }

            print(data);
            if (data['url'] === null || data['url'] === undefined) {
                log(`${help} has no url`);
                continue;
            }

            button.connect('clicked', (ignored_object) => {
                Gio.AppInfo.launch_default_for_uri_async(data['url'], null, null, null);
            });
        }
    }

    _connectShortcuts() {
        this.builder.add_from_file(`${Extension.path}/preferences/shortcutEditor.xml`);
        for (const [shortcut, ] of this.settings.getAll('shortcut')) {
            const accelerator_label = this.builder.get_object(`${shortcut}-shortcut-accelerator-label`);
            if (accelerator_label === null) {
                log(`${shortcut} not supported`);
                continue;
            }

            const row = this.builder.get_object(`${shortcut}-shortcut`);
            if (row === null) {
                log(`${shortcut} not supported`);
                continue;
            }

            const currentSetting = this.settings.get(shortcut);
            accelerator_label.set_text(currentSetting);
            row.connect('activated', (ignored_object) => {
                const dialog = this.builder.get_object('shortcut-editor-dialog');
                const controller = this.builder.get_object('shortcut-editor-event-controller');
                controller.connect('key-pressed', (widget, keyval, keycode, state) => {
                    let mask = state & Gtk.accelerator_get_default_mod_mask();
                    mask &= ~Gdk.ModifierType.LOCK_MASK;

                    if (mask === 0 && keyval === Gdk.KEY_Escape) { // eslint-disable-line no-magic-numbers
                        log(`${shortcut} not changed`);
                        dialog.close();
                        return Gdk.EVENT_STOP;
                    }

                    if (mask === 0 && keyval === Gdk.KEY_BackSpace) { // eslint-disable-line no-magic-numbers
                        log(`${shortcut} cleared`);
                        this.settings.set(shortcut, '');
                        dialog.close();
                        return Gdk.EVENT_STOP;
                    }

                    if (
                        !Utils.isBindingValid({ mask, keycode, keyval }) ||
                        !Utils.isAccelValid({ mask, keyval })
                    ) {
                        return Gdk.EVENT_STOP;
                    }


                    const keybinding = Gtk.accelerator_name_with_keycode(
                        null,
                        keyval,
                        keycode,
                        mask
                    );
                    log(`Setting ${shortcut} to ${keybinding}`);
                    this.settings.set(shortcut, keybinding);
                    accelerator_label.set_text(keybinding);
                    dialog.close();
                    return Gdk.EVENT_STOP;
                });
                dialog.present();
            });
        }
    }

    fillPreferencesWindow(window) {
        const pages = ['general', 'display', 'priorities', 'extensions'];
        for (const page of pages) {
            window.add(this.builder.get_object(`${page}-page`));
        }
        this._connectBooleans();
        this._connectIntegers();
        this._connectPaths();
        this._connectStrings();
        this._connectColors();
        this._connectSpins();
        this._connectHelps();
        this._connectShortcuts();
    }
//
//     _removeFromArray(array, toRemove) {
//         for (const remove in toRemove) {
//             if (Object.prototype.hasOwnProperty.call(toRemove,remove)) {
//                 const index = array.indexOf(toRemove[remove]);
//                 const NOT_FOUND = -1;
//                 const NUMBER_OF_ITEMS_TO_REMOVE = 1;
//                 if (index > NOT_FOUND) {
//                     array.splice(index, NUMBER_OF_ITEMS_TO_REMOVE);
//                 }
//             }
//         }
//     }
//
//     _showHiddenSectionsIfApplicable() {
//         let updated = false;
//         const removeMe = [];
//         for (const section in this.hiddenSections) {
//             if (this.hiddenSections[section][SECTION].isVisible()) {
//                 this.hiddenSections[section][PAGE].add(this.hiddenSections[section][SECTION]);
//                 updated = true;
//                 removeMe.push(this.hiddenSections[section]);
//                 this.shownSections.push(this.hiddenSections[section]);
//             }
//         }
//         this._removeFromArray(this.hiddenSections, removeMe);
//         return updated;
//     }
//
//     _showHiddenCategoriesIfApplicable() {
//         let updated = false;
//         const removeMe = [];
//         for (const category in this.hiddenTabs) {
//             if (this.hiddenTabs[category].isVisible()) {
//                 this.notebook.append_page(this.hiddenTabs[category], this.hiddenTabs[category].getTitle());
//                 updated = true;
//                 removeMe.push(this.hiddenTabs[category]);
//                 this.shownTabs.push(this.hiddenTabs[category]);
//             }
//         }
//         this._removeFromArray(this.hiddenTabs, removeMe);
//         return updated;
//     }
//
//     _hideSectionsIfApplicable() {
//         let updated = false;
//         const removeMe = [];
//         for (const section in this.shownSections) {
//             if (Object.prototype.hasOwnProperty.call(this.shownSections,section)) {
//                 if (this.shownSections[section][SECTION].isVisible() === false) {
//                     log(`FOO: ${this.shownSections[section][SECTION]}`);
//                     this.shownSections[section][PAGE].remove(this.shownSections[section][SECTION]);
//                     updated = true;
//                     removeMe.push(this.shownSections[section]);
//                     this.hiddenSections.push(this.shownSections[section]);
//                 }
//             }
//         }
//         this._removeFromArray(this.shownSections, removeMe);
//         return updated;
//     }
//
//     _hideCategoriesIfApplicable() {
//         let updated = false;
//         const removeMe = [];
//         for (const category in this.shownTabs) {
//             if (Object.prototype.hasOwnProperty.call(this.shownTabs,category)) {
//                 if (this.shownTabs[category].isVisible() === false) {
//                     const page = this.notebook.page_num(this.shownTabs[category]);
//                     this.notebook.remove_page(page);
//                     updated = true;
//                     removeMe.push(this.shownTabs[category]);
//                     this.hiddenTabs.push(this.shownTabs[category]);
//                 }
//             }
//         }
//         this._removeFromArray(this.shownTabs, removeMe);
//         return updated;
//     }
//
//
//     _visibilityHasChanged() {
//         this._showHiddenSectionsIfApplicable();
//         this._hideSectionsIfApplicable();
//         this._showHiddenCategoriesIfApplicable();
//         this._hideCategoriesIfApplicable();
//     }
//
//     buildSubCategorySection(category, subcategory) {
//         const section = this.creator.getSubCategoryWidget(category, subcategory);
//         const allInSubContainer = this.settings.getAllInSubcontainer(category, subcategory);
//         for (const setting in allInSubContainer) {
//             if (Object.prototype.hasOwnProperty.call(allInSubContainer,setting)) {
//                 const SETTING_NAME = 0;
//                 const widget = this.creator.getWidget(allInSubContainer[setting][SETTING_NAME]);
//                 section.add(widget);
//                 if (widget !== null) {
//                     widget.connect('visibility-changed', () => this._visibilityHasChanged());
//                 }
//             }
//         }
//         return section;
//     }
//
//     buildCategoryTab(category) {
//         const page = this.creator.getCategoryWidget(category);
//         const allSubContainers = this.settings.getAllSubContainers(category);
//         for (const subCategory in allSubContainers) {
//             if (Object.prototype.hasOwnProperty.call(allSubContainers,subCategory)) {
//                 const section = this.buildSubCategorySection(category, allSubContainers[subCategory]);
//                 if (section.isVisible()) {
//                     page.add(section);
//                     this.shownSections.push([page, section]);
//                 } else {
//                     this.hiddenSections.push([page, section]);
//                 }
//             }
//         }
//         return page;
//     }
//
//     buildPrefsWidget() {
//         this.notebook = new Gtk.Notebook();
//         this.notebook.set_tab_pos(Gtk.PositionType.TOP);
//         const allCategories = this.settings.getAllCategories();
//         for (const category in allCategories) {
//             if (Object.prototype.hasOwnProperty.call(allCategories,category)) {
//                 const tab = this.buildCategoryTab(allCategories[category]);
//                 if (tab.isVisible()) {
//                     this.notebook.append_page(tab, tab.getTitle());
//                 } else {
//                     this.hiddenTabs.push(tab);
//                 }
//             }
//         }
//         this.frame = new Gtk.Box({
//             orientation: Gtk.Orientation.VERTICAL
//         });
//
//         this.frame.append(this.notebook);
//
//         return this.frame;
//     }
};

/* exported init */
function init() {
    ExtensionUtils.initTranslations();
}
//
// /* exported buildPrefsWidget */
// function buildPrefsWidget() {
//     const prefs = new Prefs(schema);
//     return prefs.buildPrefsWidget();
// }
//
// /* vi: set expandtab tabstop=4 shiftwidth=4: */
//

/* exported fillPreferencesWindow */
function fillPreferencesWindow(window) {
    const prefs = new Prefs(schema);
    prefs.fillPreferencesWindow(window);
}
