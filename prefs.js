const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Section = Extension.imports.preferences.subCategorySection.SubCategorySection;
const Settings = Extension.imports.settings.Settings;
const Subcategory = Extension.imports.preferences.subCategoryTab.SubCategoryTab;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;

const schema = 'org.gnome.shell.extensions.TodoTxt';

function init() {}

function buildPrefsWidget() {
    let prefs = new Prefs(schema);
    return prefs.buildPrefsWidget();
}

const Prefs = new Lang.Class({
    Name: 'Prefs',
    settings: null,

    _init: function(schema) {
        let params = {
            settingsFile: Extension.path + '/settings.json',
            schema: schema
        };
        this.settings = new Settings(params);
        this.creator = new Extension.imports.prefsCreator.PrefsCreator(this.settings);
    },

    buildSubCategorySection: function(category, subcategory) {
        let section = null;
        if (this.settings.getType(subcategory, category) == 'subsection') {
            section = new Section(_(subcategory), this.settings.getHelp(subcategory));
        }
        else {
            section = new Subcategory(_(subcategory), this.settings.getHelp(subcategory));
        }
        for (let setting of this.settings.getAllInSubcontainer(category, subcategory)) {
            section.add(this.creator.getWidget(setting[0]));
        }
        return section;
    },

    buildCategoryTab: function(category) {
        let page = this.creator.getCategoryWidget(_(category));
        for (let subCategory of this.settings.getAllSubContainers(category)) {
            page.add(this.buildSubCategorySection(category, subCategory));
        }
        return page;
    },

    buildPrefsWidget: function() {
        let notebook = new Gtk.Notebook();
        notebook.set_tab_pos(Gtk.PositionType.TOP);
        for (let category of this.settings.getAllCategories()) {
            let tab = this.buildCategoryTab(category);
            notebook.append_page(tab, tab.getTitle());
        }
        let frame = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
        });

        frame.add(notebook);

        frame.show_all();

        return frame;
    }
});

/* vi: set expandtab tabstop=4 shiftwidth=4: */
