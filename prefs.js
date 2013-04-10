const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Lib = Extension.imports.lib;
const Shared = Extension.imports.sharedConstants;
const JsPacker = Extension.imports.jsPacker;
const Gdk = imports.gi.Gdk;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;

const schema = "org.gnome.shell.extensions.TodoTxt";

function init() {

}

function buildPrefsWidget() {
    let prefs = new Prefs(schema);

    return prefs.buildPrefsWidget();
}

function Prefs(schema) {
    this.init(schema);
}

Prefs.prototype = {
    settings: null,
    hboxsList: [],

    init: function(schema) {
        let settings = new Lib.Settings(schema);
        this.settings = settings.getSettings();
    },

    launchFileChooser: function(caller, entryTarget, title) {
        let dialogTitle = _("Select file");
        if (title !== null) {
            dialogTitle = title;
        }
        let chooser = new Gtk.FileChooserDialog({
            title: dialogTitle,
            action: Gtk.FileChooserAction.OPEN,
            modal: true
        });

        chooser.add_button(Gtk.STOCK_CANCEL, 0);
        chooser.add_button(Gtk.STOCK_OPEN, 1);
        chooser.set_default_response(1);
        let filename = null;
        if (chooser.run() == 1) {
            filename = chooser.get_filename();
            if (filename) {
                log(filename);
                entryTarget.set_text(filename);
            }
        }
        chooser.destroy();
    },

    updatePriorityStyling: function(priority, color, bold, italic) {
        if (priority === null) {
            log("Priority can not be null");
            return;
        }
        var currentValue = this.prioritiesMarkup[priority];
        if (currentValue === null) {
            // create new tuple with default values
            currentValue = ["rgb(255,255,255)", false, false];
            this.prioritiesMarkup[priority] = currentValue;
        }
        if (color !== null) {
            currentValue[Shared.STYLE_COLOR] = color;
        }
        if (bold !== null) {
            currentValue[Shared.STYLE_BOLD] = bold;
        }
        if (italic !== null) {
            currentValue[Shared.STYLE_ITALIC] = italic;
        }
        this.settings.set_value("priorities-markup", JsPacker.pack_priorities_dictionary(this.prioritiesMarkup));
    },

    buildLocationSettings: function(parentContainer, text, setting, description) {
        let locationHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL
        });
        let locationLabel = new Gtk.Label({
            label: text,
            xalign: 0
        });
        let locationValue = new Gtk.Entry({
            hexpand: true
        });
        locationValue.set_text(this.settings.get_string(setting));
        let locationBrowse = new Gtk.Button({
            label: _("Browse")
        });
        locationBrowse.connect("clicked", Lang.bind(this, this.launchFileChooser, locationValue, description));
        let locationApply = new Gtk.Button({
            label: _("Apply")
        });
        let _this = this;
        locationApply.connect("clicked", Lang.bind(this, function(object) {
            log("Setting " + setting + " to " + locationValue.get_text());
            _this.settings.set_string(setting, locationValue.get_text());
        }));
        locationHbox.pack_start(locationLabel, true, true, 0);
        locationHbox.add(locationValue);
        locationHbox.add(locationBrowse);
        locationHbox.add(locationApply);

        parentContainer.add(locationHbox);
    },

    buildFilesSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>Files</b>"),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        this.buildLocationSettings(vbox, _("Todo.txt location"), "todotxt-location", _("Select location of todo.txt file"));
        this.buildLocationSettings(vbox, _("Done.txt location"), "donetxt-location", _("Select location of done.txt file"));

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildSettingsSwitch: function(parentContainer, labelText, setting) {
        let switchHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL
        });
        let switchLabel = new Gtk.Label({
            label: labelText,
            xalign: 0
        });
        let settingsSwitch = new Gtk.Switch({
            active: this.settings.get_boolean(setting)
        });
        let _this = this;
        settingsSwitch.connect('notify::active', Lang.bind(this, function(object) {
            log("changing boolean " + setting + " to " + object.active);
            _this.settings.set_boolean(setting, object.active);
        }));
        switchHbox.pack_start(switchLabel, true, true, 0);
        switchHbox.add(settingsSwitch);
        parentContainer.add(switchHbox);
    },

    buildComboBox: function(parentContainer, labelText, setting, options) {
        if (options === null) {
            return;
        }
        let comboHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL
        });
        let comboLabel = new Gtk.Label({
            label: labelText,
            xalign: 0
        });
        let comboBox = new Gtk.ComboBoxText();
        if (options.length === 0) {
            comboBox.sensitive = false;
        }
        for (let i = 0; i < options.length; i++) {
            comboBox.insert_text(i, options[i]);
            if (i === this.settings.get_int(setting)) {
                comboBox.set_active(i);
            }
        }
        let _this = this;
        comboBox.connect('changed', Lang.bind(this, function(object) {
            log("changing " + setting + " to " + object.get_active() + " (" + options[object.get_active()] + ")");
            _this.settings.set_int(setting, object.get_active());
        }));
        comboHbox.pack_start(comboLabel, true, true, 0);
        comboHbox.add(comboBox);
        parentContainer.add(comboHbox);
    },

    buildGeneralSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>General</b>"),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        this.buildSettingsSwitch(vbox, _("Auto-archive done tasks"), "auto-archive");
        this.buildSettingsSwitch(vbox, _("Auto-add creation date to new tasks"), "add-creation-date");
        let options = [];
        options[Shared.CLICK_ACTION_EDIT] = _("Edit task");
        options[Shared.CLICK_ACTION_DONE] = _("Mark task as done or archive task");
        options[Shared.CLICK_ACTION_NONE] = _("Nothing");
        this.buildComboBox(vbox, _("Action on clicking task"), "click-action", options);
        this.buildSettingsSwitch(vbox, _("Debug mode"), "debug-mode");

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildGroupingSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>Grouping</b>"),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        let options = [];
        options[Shared.NO_GROUPING] = _("No grouping");
        options[Shared.GROUP_BY_PROJECTS] = _("Projects");
        options[Shared.GROUP_BY_CONTEXTS] = _("Contexts");
        this.buildComboBox(vbox, _("Group tasks by"), "group-by", options);
        this.buildSettingsSwitch(vbox, _("Put ungrouped tasks in seperate group"), "group-ungrouped");

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildShowHideElementsSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>Show/hide elements</b>"),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        this.buildSettingsSwitch(vbox, _("Show done/archive task button"), "show-done-or-archive-button");
        this.buildSettingsSwitch(vbox, _("Show delete task button"), "show-delete-button");
        this.buildSettingsSwitch(vbox, _("Show edit task button"), "show-edit-button");
        this.buildSettingsSwitch(vbox, _("Show projects"), "show-projects-label");
        this.buildSettingsSwitch(vbox, _("Show contexts"), "show-contexts-label");
        this.buildSettingsSwitch(vbox, _("Show new task entry"), "show-new-task-entry");

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildPrioritiesSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>Priorities display</b>"),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        this.buildSettingsSwitch(vbox, _("Style priorities"), "style-priorities");

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildGeneralTab: function(notebook) {
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true
        });
        let title = new Gtk.Label({
            label: _("General")
        });
        this.buildFilesSettings(page);
        this.buildGeneralSettings(page);
        notebook.append_page(page, title);
    },

    buildDisplayTab: function(notebook) {
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true
        });
        let title = new Gtk.Label({
            label: _("Display")
        });
        this.buildGroupingSettings(page);
        this.buildShowHideElementsSettings(page);
        notebook.append_page(page, title);
    },

    buildPriorityStyleWidget: function(parentContainer, row, priority, color, bold, italic) {
        log(priority);
        let combo = new Gtk.ComboBoxText({
            margin_right: 10
        });
        let alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        for (let i = 0; i < alphabet.length; i++) {
            if(this.prioritiesMarkup[alphabet.charAt(i)] != null) {
                // Priority is already configured, only show it in "own" combo box
                if (alphabet.charAt(i) == priority) {
                    log(alphabet.charAt(i));
                    combo.append_text("Priority (" + alphabet.charAt(i) + ")");
                    combo.set_active(0);
                    combo.set_button_sensitivity(Gtk.SensitivityType.OFF);
                }
            }
            else if(priority == '+') {
                combo.append_text("Priority (" + alphabet.charAt(i) + ")");
            }
        }
        let rgbaColor = new Gdk.RGBA();
        rgbaColor.parse(color);
        let colorButton = new Gtk.ColorButton({
            margin_right: 10,
            rgba: rgbaColor
        });
        colorButton.connect('color-set', Lang.bind(this, function(object) {
            _this.updatePriorityStyling(_priority, object.get_rgba().to_string(), null, null);
        }));
        let boldButton = new Gtk.ToggleButton({
            margin_right: 10,
            active: bold
        });
        let _priority = priority;
        let _this = this;
        boldButton.connect('toggled', Lang.bind(this, function(object) {
            _this.updatePriorityStyling(_priority, null, object.get_active(), null);
        }));
        let boldLabel = new Gtk.Label({
            label: "<b>B</b>",
            use_markup: true,
            margin_left: 10,
            margin_right: 10
        });
        boldButton.add(boldLabel);
        let italicButton = new Gtk.ToggleButton({
            active: italic
        });
        let italicLabel = new Gtk.Label({
            label: "<i>I</i>",
            use_markup: true,
            margin_left: 10,
            margin_right: 10
        });
        italicButton.connect('toggled', Lang.bind(this, function(object) {
            _this.updatePriorityStyling(_priority, null, null, object.get_active());
        }));
        italicButton.add(italicLabel);
        let deleteButton = new Gtk.ToolButton({
            stock_id: Gtk.STOCK_REMOVE,
            label: _("Remove")
        });
        parentContainer.attach(combo, 0, row, 1, 1);
        parentContainer.attach(colorButton, 1, row, 1, 1);
        parentContainer.attach(boldButton, 2, row, 1, 1);
        parentContainer.attach(italicButton, 3, row, 1, 1);
        parentContainer.attach(deleteButton, 4, row, 1, 1);
        parentContainer.show_all();
    },

    buildPrioritiesFromSettings: function(parentContainer, startRow) {
        let prioritiesRawValue = this.settings.get_value("priorities-markup");
        this.prioritiesMarkup = {};
        JsPacker.unpack_priorities_dictionary(prioritiesRawValue, this.prioritiesMarkup);
        let i = 1;
        for (let markup in this.prioritiesMarkup) {
            if (this.prioritiesMarkup.hasOwnProperty(markup)) {
                this.buildPriorityStyleWidget(parentContainer, startRow + i, markup, this.prioritiesMarkup[markup][Shared.STYLE_COLOR], this.prioritiesMarkup[markup][Shared.STYLE_BOLD], this.prioritiesMarkup[markup][Shared.STYLE_ITALIC]);
                i = i + 1;
            }
        }
        return i;
    },

    buildPrioritiesStyleScroller: function(parentContainer) {
        let label = new Gtk.Label({
            label: _("<b>Styles</b>"),
            use_markup: true,
            xalign: 0
        });
        let scroller = new Gtk.ScrolledWindow();
        let viewport = new Gtk.Viewport();
        let box = new Gtk.Grid({
            margin_left: 20,
            border_width: 10,
            vexpand: true
        });
        scroller.add(viewport);
        viewport.add(box);
        box.attach(new Gtk.Label({
            label: _("Priority"),
            xalign: 0
        }), 0, 0, 1, 1);
        box.attach(new Gtk.Label({
            label: _("Color"),
            hexpand: true,
            xalign: 0
        }), 1, 0, 1, 1);
        box.attach(new Gtk.Label({
            label: _("Bold"),
            hexpand: true,
            xalign: 0
        }), 2, 0, 1, 1);
        box.attach(new Gtk.Label({
            label: _("Italic"),
            hexpand: true,
            xalign: 0
        }), 3, 0, 1, 1);
        parentContainer.add(label);
        parentContainer.add(scroller);
        let nextRow = this.buildPrioritiesFromSettings(box, 1);
        let addButton = new Gtk.ToolButton({
            stock_id: Gtk.STOCK_ADD,
            label: _("Add")
        });
        addButton.connect("clicked", Lang.bind(this, function(object){
            this.buildPriorityStyleWidget(box, nextRow + 1, "+", "rgb(255,255,255)", false, false);
            nextRow++;
        }));
        parentContainer.add(addButton);
    },

    buildPrioritiesTab: function(notebook) {
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true
        });
        let title = new Gtk.Label({
            label: _("Priorities")
        });
        this.buildPrioritiesSettings(page);
        this.buildPrioritiesStyleScroller(page);
        notebook.append_page(page, title);
    },

    buildPrefsWidget: function() {
        let notebook = new Gtk.Notebook();
        this.buildGeneralTab(notebook);
        this.buildDisplayTab(notebook);
        this.buildPrioritiesTab(notebook);
        let frame = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10
        });

        frame.add(notebook);

        frame.show_all();

        return frame;
    }
};

/* vi: set expandtab tabstop=4 shiftwidth=4: */

