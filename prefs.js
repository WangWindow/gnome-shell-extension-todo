const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Section = Extension.imports.preferences.subCategorySection.SubCategorySection;
const Settings = Extension.imports.settings.Settings;
const Subcategory = Extension.imports.preferences.subCategoryTab.SubCategoryTab;
const Utils = Extension.imports.utils;


const schema = 'org.gnome.shell.extensions.TodoTxt';

function init() {
    Utils.initTranslations(Extension);
}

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
            section = new Section(subcategory, this.settings.getHelp(subcategory));
        }
        else {
            section = new Subcategory(subcategory, this.settings.getHelp(subcategory));
        }
        let allInSubContainer = this.settings.getAllInSubcontainer(category, subcategory);
        for (let setting in allInSubContainer) {
            if (allInSubContainer.hasOwnProperty(setting)) {
                section.add(this.creator.getWidget(allInSubContainer[setting][0]));
            }
        }
        return section;
    },

    buildCategoryTab: function(category) {
        let page = this.creator.getCategoryWidget(category);
        let allSubContainers = this.settings.getAllSubContainers(category);
        for (let subCategory in allSubContainers) {
            if (allSubContainers.hasOwnProperty(subCategory)) {
                page.add(this.buildSubCategorySection(category, allSubContainers[subCategory]));
            }
        }
        return page;
    },

    buildPrefsWidget: function() {
        let notebook = new Gtk.Notebook();
        notebook.set_tab_pos(Gtk.PositionType.TOP);
        let allCategories = this.settings.getAllCategories();
        for (let category in allCategories) {
            if (allCategories.hasOwnProperty(category)) {
                let tab = this.buildCategoryTab(allCategories[category]);
                notebook.append_page(tab, tab.getTitle());
            }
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
