const Gtk = imports.gi.Gtk;
const Lang = imports.lang;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const Lib = Extension.imports.third_party.lib;
const Shared = Extension.imports.sharedConstants;
const JsPacker = Extension.imports.jsPacker;
const Gdk = imports.gi.Gdk;
const GObject = imports.gi.GObject;
const ButtonCellRenderer = Extension.imports.buttonCellRenderer;

const Gettext = imports.gettext.domain('todotxt');
const _ = Gettext.gettext;

const schema = 'org.gnome.shell.extensions.TodoTxt';

const COL_PRIORITY = 0;
const COL_CHANGE_COLOR = 1;
const COL_COLOR = 2;
const COL_BOLD = 3;
const COL_ITALIC = 4;

const COL_COMBO_VALUE = 0;
const COL_COMBO_TEXT = 1;

const shortcuts = {
    'open-key': _('Open task list'),
    'open-and-focus-key': _('Open task list and focus new task entry')
};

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

    launchFileChooser: function(caller, entryTarget, title, setting) {
        let dialogTitle = _('Select file');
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
        let _this = this;
        if (chooser.run() == 1) {
            filename = chooser.get_filename();
            if (filename) {
                entryTarget.set_text(filename);
                log('Setting ' + setting + ' to ' + filename);
                _this.settings.set_string(setting, filename);
            }
        }
        chooser.destroy();
    },

    checkForDuplicatePriorities: function(model) {
        let seenPriorities = [];
        let [validIterator, iter] = model.get_iter_first();
        while (validIterator) {
            let priority = model.get_value(iter, COL_PRIORITY);
            if (seenPriorities.indexOf(priority) == -1) {
                seenPriorities.push(priority);
            }
            else {
                let dialog = new Gtk.MessageDialog({
                    buttons: Gtk.ButtonsType.OK,
                    text: _('Duplicate priority: ') + priority,
                    message_type: Gtk.MessageType.ERROR
                });
                dialog.run();
                dialog.destroy();
                return false;
            }
            validIterator = model.iter_next(iter);
        }
        return true;
    },

    checkForInvalidPriorities: function(model) {
        return this.checkPriorityCondition(model, function(priority) {
                return (/^[A-Z]$/).test(priority);
            },
            _('Wrong priority'));
    },

    checkPriorityCondition: function(model, check_function, message) {
        let [validIterator, iter] = model.get_iter_first();
        let result = true;
        let priority = '@';
        while (validIterator && result) {
            priority = model.get_value(iter, COL_PRIORITY);
            result = check_function(priority);
            validIterator = model.iter_next(iter);
        }
        if (!result) {
            let dialog = new Gtk.MessageDialog({
                buttons: Gtk.ButtonsType.OK,
                text: message + ': ' + priority,
                message_type: Gtk.MessageType.ERROR
            });
            dialog.run();
            dialog.destroy();
            return false;
        }
        return true;
    },

    validateModel: function(model) {
        if (!this.checkForDuplicatePriorities(model)) {
            return false;
        }
        if (!this.checkForInvalidPriorities(model)) {
            return false;
        }
        return true;
    },

    updatePriorityStylingFromModelRow: function(model, row, replace_prio) {
        if (!this.validateModel(model)) {
            model.remove(row);
            return;
        }
        this.updatePriorityStyling(
            model.get_value(row, COL_PRIORITY), model.get_value(row, COL_CHANGE_COLOR), model.get_value(row,
                COL_COLOR), model.get_value(row, COL_BOLD), model.get_value(row, COL_ITALIC), replace_prio);
    },

    updatePriorityStyling: function(priority, change_color, color, bold, italic, replace_prio) {
        if (priority === null) {
            log('Priority can not be null');
            return;
        }
        var currentValue = this.prioritiesMarkup[priority];
        if (currentValue === undefined) {
            // create new tuple with default values
            currentValue = [false, 'rgb(255,255,255)', false, false];
            this.prioritiesMarkup[priority] = currentValue;
        }
        if (change_color !== null) {
            if (change_color === true) {
                if (color !== null) {
                    currentValue[Shared.STYLE_COLOR] = color;
                }
            }
            currentValue[Shared.STYLE_CHANGE_COLOR] = change_color;
        }
        if (bold !== null) {
            currentValue[Shared.STYLE_BOLD] = bold;
        }
        if (italic !== null) {
            currentValue[Shared.STYLE_ITALIC] = italic;
        }
        if (replace_prio != priority) {
            if ((replace_prio !== null) && (replace_prio !== undefined)) {
                delete this.prioritiesMarkup[replace_prio];
            }
        }
        this.settings.set_value('priorities-markup', JsPacker.pack_priorities_dictionary(this.prioritiesMarkup));
    },

    removePriorityStyle: function(priority) {
        if (priority === null) {
            log('Priority can not be null');
            return;
        }
        delete this.prioritiesMarkup[priority];
        this.settings.set_value('priorities-markup', JsPacker.pack_priorities_dictionary(this.prioritiesMarkup));
    },

    buildLocationSettings: function(parentContainer, text, setting, description, help) {
        let locationHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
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
            label: _('Browse')
        });
        locationBrowse.connect('clicked', Lang.bind(this, this.launchFileChooser, locationValue, description,
            setting));
        let _this = this;
        locationValue.connect('focus-out-event', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + locationValue.get_text());
            _this.settings.set_string(setting, locationValue.get_text());
        }));
        locationValue.connect('activate', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + locationValue.get_text());
            _this.settings.set_string(setting, locationValue.get_text());
        }));

        if (help !== undefined) {
            locationLabel.set_tooltip_text(help);
            locationValue.set_tooltip_text(help);
        }

        locationHbox.pack_start(locationLabel, true, true, 0);
        locationHbox.add(locationValue);
        locationHbox.add(locationBrowse);

        parentContainer.add(locationHbox);
    },

    buildFilesSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('<b>Files</b>'),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20,
            spacing: 6
        });

        this.buildLocationSettings(vbox, _('Todo.txt location'), 'todotxt-location', _(
                'Select location of todo.txt file'),
            _('Location of the text file that contains the tasks in todo.txt syntax'));
        this.buildLocationSettings(vbox, _('Done.txt location'), 'donetxt-location', _(
                'Select location of done.txt file'),
            _('Location of the text file that contains completed (archived) tasks'));

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildSettingsSwitch: function(parentContainer, labelText, setting, help) {
        let switchHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
        });
        let switchLabel = new Gtk.Label({
            label: labelText,
            xalign: 0,
        });
        let settingsSwitch = new Gtk.Switch({
            active: this.settings.get_boolean(setting)
        });
        if (help !== undefined) {
            switchLabel.set_tooltip_text(help);
            settingsSwitch.set_tooltip_text(help);
        }
        let _this = this;
        settingsSwitch.connect('notify::active', Lang.bind(this, function(object) {
            log('changing boolean ' + setting + ' to ' + object.active);
            _this.settings.set_boolean(setting, object.active);
        }));
        switchHbox.pack_start(switchLabel, true, true, 0);
        switchHbox.add(settingsSwitch);
        parentContainer.add(switchHbox);
    },

    buildComboBox: function(parentContainer, labelText, setting, options, help, extraFunctionOnChange) {
        if (options === null) {
            return;
        }
        let comboHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
        });
        let comboLabel = new Gtk.Label({
            label: labelText,
            xalign: 0
        });
        let model = new Gtk.ListStore();
        model.set_column_types([GObject.TYPE_INT, GObject.TYPE_STRING]);
        if (options.length === 0) {
            comboBox.sensitive = false;
        }
        let comboBox = new Gtk.ComboBox({
            model: model
        });

        for (let i = 0; i < options.length; i++) {
            if (options[i] === null || typeof options[i] == 'undefined') {
                continue;
            }
            let row = model.insert(i);
            model.set(row, [COL_COMBO_VALUE, COL_COMBO_TEXT], [i, options[i]]);
            if (model.get_value(row, COL_COMBO_VALUE) === this.settings.get_int(setting)) {
                comboBox.set_active_iter(row);
            }
        }
        let cell = new Gtk.CellRendererText();
        comboBox.pack_start(cell, true);
        comboBox.add_attribute(cell, 'text' , COL_COMBO_TEXT);

        let _this = this;
        comboBox.connect('changed', Lang.bind(this, function(object) {
            let model = object.get_model();
            let [success, iter] = object.get_active_iter();
            if (!success) {
                return;
            }
            let activeValue = model.get_value(iter, COL_COMBO_VALUE);
            let activeText = model.get_value(iter, COL_COMBO_TEXT);
            log('changing ' + setting + ' to ' +  activeValue + ' (' + activeText + ')');
            _this.settings.set_int(setting, activeValue);
            if ((typeof extraFunctionOnChange !== 'undefined') && (extraFunctionOnChange !== null)) {
                extraFunctionOnChange(activeValue);
            }
        }));

        if (help !== undefined) {
            comboLabel.set_tooltip_text(help);
            comboBox.set_tooltip_text(help);
        }

        comboHbox.pack_start(comboLabel, true, true, 0);
        comboHbox.add(comboBox);
        parentContainer.add(comboHbox);
    },

    buildSpinButton: function(parentContainer, labelText, setting, help) {
        let spinHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
        });
        let spinLabel = new Gtk.Label({
            label: labelText,
            xalign: 0
        });
        let adjustment = new Gtk.Adjustment({
            lower: 1,
            upper: 65535,
            step_increment: 1
        });
        let spinButton = new Gtk.SpinButton({
            adjustment: adjustment,
            snap_to_ticks: true
        });
        spinButton.set_value(this.settings.get_int(setting));
        let _this = this;
        spinButton.connect('value-changed', function(entry) {
            _this.settings.set_int(setting, entry.get_value_as_int());
        });

        if (help !== undefined) {
            spinLabel.set_tooltip_text(help);
            spinButton.set_tooltip_text(help);
        }

        spinHbox.pack_start(spinLabel, true, true, 0);
        spinHbox.add(spinButton);
        parentContainer.add(spinHbox);
    },

    buildAcceleratorSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('<b>Shortcuts</b>'),
            use_markup: true,
            xalign: 0
        });
        parentContainer.add(label);
        let model = new Gtk.ListStore();
        model.set_column_types([
            GObject.TYPE_STRING, GObject.TYPE_STRING, GObject.TYPE_INT, GObject.TYPE_INT
        ]);

        for (let shortcut in shortcuts) {
            if (shortcuts.hasOwnProperty(shortcut)) {
                let row = model.insert(10);
                let [key, mods] = Gtk.accelerator_parse(this.settings.get_strv(shortcut)[0]);
                model.set(row, [0, 1, 2, 3], [shortcut, shortcuts[shortcut], mods, key]);
            }
        }

        let treeview = new Gtk.TreeView({
            'expand': true,
            'model': model
        });

        let cellrend = new Gtk.CellRendererText();
        let col = new Gtk.TreeViewColumn({
            'title': _('Function'),
            'expand': true
        });

        col.pack_start(cellrend, true);
        col.add_attribute(cellrend, 'text', 1);

        treeview.append_column(col);

        cellrend = new Gtk.CellRendererAccel({
            'editable': true,
            'accel-mode': Gtk.CellRendererAccelMode.GTK
        });
        let _this = this;
        cellrend.connect('accel-edited', function(rend, iter, key, mods) {
            let value = Gtk.accelerator_name(key, mods);

            let [succ, iterator] = model.get_iter_from_string(iter);

            if (!succ) {
                throw new Error('Something is broken!');
            }

            let name = model.get_value(iterator, 0);

            model.set(iterator, [2, 3], [mods, key]);

            _this.settings.set_strv(name, [value]);
        });

        cellrend.connect('accel-cleared', function(rend, iter) {
            let [succ, iterator] = model.get_iter_from_string(iter);

            if (!succ) {
                throw new Error('Something is broken!');
            }

            model.set(iterator, [3], [0]);
            let name = model.get_value(iterator, 0);
            _this.settings.set_strv(name, ['']);
        });

        col = new Gtk.TreeViewColumn({
            'title': _('Key')
        });

        col.pack_end(cellrend, false);
        col.add_attribute(cellrend, 'accel-mods', 2);
        col.add_attribute(cellrend, 'accel-key', 3);

        treeview.append_column(col);

        parentContainer.add(treeview);

    },

    buildGeneralSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('<b>General</b>'),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20,
            spacing: 6
        });

        this.buildSettingsSwitch(vbox, _('Auto-archive done tasks'), 'auto-archive',
            _('Whether completed tasks will be automatically archived (i.e. moved to the done.txt file)'));
        this.buildSettingsSwitch(vbox, _('Auto-add creation date to new tasks'), 'add-creation-date',
            _('Whether a creation date is automatically added to newly created tasks'));
        let options = [];
        options[Shared.CLICK_ACTION_EDIT] = _('Edit task');
        options[Shared.CLICK_ACTION_DONE] = _('Mark task as done or archive task');
        options[Shared.CLICK_ACTION_NONE] = _('Nothing');
        this.buildComboBox(vbox, _('Action on clicking task'), 'click-action', options, _(
            'What to do when a task is clicked'));
        this.buildSettingsSwitch(vbox, _('Confirm task deletion'), 'confirm-delete',
            _('Whether a confirmation dialog is shown before deleting a task'));
        let debugLevels = [];
        debugLevels[Shared.LOG_FLOW] = 'Flow';
        debugLevels[Shared.LOG_DEBUG] = 'Debug';
        debugLevels[Shared.LOG_DETAIL] ='Detail';
        debugLevels[Shared.LOG_INFO] = 'Info';
        debugLevels[Shared.LOG_ERROR] = 'Error';
        this.buildComboBox(vbox, _('Debug level'), 'debug-level', debugLevels,
                _('Level of debug information'));

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildGroupingSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('Grouping'),
            margin_top: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });

        let options = [];
        options[Shared.NO_GROUPING] = _('No grouping');
        options[Shared.GROUP_BY_PROJECTS] = _('Projects');
        options[Shared.GROUP_BY_CONTEXTS] = _('Contexts');
        this.buildComboBox(vbox, _('Group tasks by'), 'group-by', options,
            _('Task can be grouped together based on the selected property'));
        this.buildSettingsSwitch(vbox, _('Put ungrouped tasks in seperate group'), 'group-ungrouped',
            _(
                'Tasks that don\'t have the grouping priority can be put in a special \'ungrouped\' group, or shown outside any groups'
            ));

        parentContainer.append_page(vbox, label);
    },

    buildShowHideElementsSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('Interface Elements'),
            margin_top: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });

        this.buildSettingsSwitch(vbox, _('Show done/archive task button'), 'show-done-or-archive-button',
            _(
                'Whether a button is shown to mark active tasks as completed or to archive completed tasks, if auto-archive is off'
            ));
        this.buildSettingsSwitch(vbox, _('Show delete task button'), 'show-delete-button', _(
            'Whether a button is shown to delete a task'));
        this.buildSettingsSwitch(vbox, _('Show edit task button'), 'show-edit-button', _(
            'Whether a button is shown to edit a task'));
        this.buildSettingsSwitch(vbox, _('Show change task priority buttons'), 'show-priority-buttons',
            _('Whether arrows are shown to increase or decrease the task priority'));
        this.buildSettingsSwitch(vbox, _('Show projects'), 'show-projects-label',
            _('Whether projects are shown in the interface (does not affect grouping)'));
        this.buildSettingsSwitch(vbox, _('Show contexts'), 'show-contexts-label',
            _('Whether contexts are shown in the interace (does not affect grouping)'));
        this.buildSettingsSwitch(vbox, _('Show new task entry'), 'show-new-task-entry',
            _(
                'Whether an entry field is shown to create new tasks (new tasks can also be added by modifying the todo.txt file)'
            ));
        this.buildSettingsSwitch(vbox, _('Show \'open in text editor\''), 'show-open-in-text-editor',
            _('Whether a menu element is shown to open the todo.txt file in the default text editor'));

        parentContainer.append_page(vbox, label);
    },

    buildTaskTruncationSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('Truncating'),
            margin_top: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });

        this.buildSettingsSwitch(vbox, _('Truncate long tasks'), 'truncate-long-tasks', _(
            'Whether long tasks are truncated if they exceed a specified width'));

        this.buildSpinButton(vbox, _('Maximum task width in pixels'), 'long-tasks-max-width', _(
            'The maximum width of tasks that is displayed. Longer tasks will be truncated'));

        let options = [];
        options[Shared.TASK_EXPAND_SCROLL] = _('Scroll up/down to contract/expand');
        options[Shared.TASK_EXPAND_BUTTON] = _('Dedicated button');
        options[Shared.TASK_EXPAND_BOTH] = _('Both');
        this.buildComboBox(vbox, _('Method to expand/contract truncated tasks'), 'long-tasks-expansion-mode',
            options, _('The action that will initiate expansion and contraction of tasks'));

        let ellipsizeOptions = [];
        ellipsizeOptions[Shared.TASK_ELLIPSIZE_START] = _('Start');
        ellipsizeOptions[Shared.TASK_ELLIPSIZE_MIDDLE] = _('Middle');
        ellipsizeOptions[Shared.TASK_ELLIPSIZE_END] = _('End');
        this.buildComboBox(vbox, _('Location to truncate long tasks'), 'long-tasks-ellipsize-mode',
            ellipsizeOptions, _('The location in the task text where the ellipsization will occur'));

        parentContainer.append_page(vbox, label);
    },

    buildExtendedHelp: function(parentContainer, helpText) {
        let helpButton = new Gtk.Button({
            label: _('Help'),
        });

        let buttonBox = new Gtk.HButtonBox({
            layout_style: Gtk.ButtonBoxStyle.END
        });

        helpButton.connect('clicked', Lang.bind(this, function(object) {
            let dialog = new Gtk.MessageDialog({
                buttons: Gtk.ButtonsType.OK,
                text: helpText,
                message_type: Gtk.MessageType.INFO
            });
            dialog.run();
            dialog.destroy();
        }));
        buttonBox.add(helpButton);
        parentContainer.add(buttonBox);
    },

    buildTextField: function(parentContainer, text, setting, help) {
        let textFieldHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
        });
        let textFieldLabel = new Gtk.Label({
            label: text,
            xalign: 0
        });
        let textFieldValue = new Gtk.Entry({
            hexpand: true
        });
        textFieldValue.set_text(this.settings.get_string(setting));
        let _this = this;
        textFieldValue.connect('focus-out-event', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + textFieldValue.get_text());
            _this.settings.set_string(setting, textFieldValue.get_text());
        }));
        textFieldValue.connect('activate', Lang.bind(this, function(object) {
            log('Setting ' + setting + ' to ' + textFieldValue.get_text());
            _this.settings.set_string(setting, textFieldValue.get_text());
        }));

        if (help !== undefined) {
            textFieldLabel.set_tooltip_text(help);
            textFieldValue.set_tooltip_text(help);
        }

        textFieldHbox.pack_start(textFieldLabel, true, true, 0);
        textFieldHbox.add(textFieldValue);
        parentContainer.add(textFieldHbox);
    },

    buildTopBarSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('Top Bar'),
            margin_top: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        this.buildTextField(vbox, 'Template string for display', 'display-format-string',
                'Template that determines what is displayed in the top bar');
        this.buildSettingsSwitch(vbox, _('Hide if pattern is zero'), 'hide-if-pattern-zero',
            _('Whether the top bar interface should be hidden if the pattern below equals zero'));
        this.buildTextField(vbox, 'Pattern to match for zero', 'hide-pattern',
                'If this template evaluates to zero, the top bar element will be hidden. Shorcuts still work.');
        this.buildExtendedHelp(vbox, _('Templates can contain the following patterns:') +
                '\r\n' +
                '\t{undone}: ' + _('number of tasks that are not completed yet') +
                '\r\n' +
                '\t{unarchived}: ' + _('number of tasks that are not archived yet') +
                '\r\n\r\n' +
                _('You can also use a prefix to pad a number.') +
                '\r\n' +
                _('The prefix consists of three elements:') +
                '\r\n' +
                '\t' + _('A number indicating the desired width. If the number is wider, no padding will be done') +
                '\r\n' +
                '\t' + _('A letter indicating the padding direction:') +
                '\r\n'+
                '\t\tl: ' + _('Pad left') +
                '\r\n' +
                '\t\tr: ' + _('Pad right') +
                '\r\n' +
                '\t\tL: ' + _('Pad at both sides, but more at left side if uneven padding') +
                '\r\n' +
                '\t\tR: ' + _('Pad at both sides, but more at right side if uneven padding') +
                '\r\n' +
                '\t' + _('The character to pad with (optional, default is a space)') +
                '\r\n' +
                '\t' + _('A \':\' to split the prefix and the wildcard') +
                '\r\n\r\n' +
                _('Examples:') +
                '\r\n' +
                '\t{3lx:undone} ' + _('will render as') + ' [xx2] ' + _('for 2 undone tasks') +
                '\r\n' +
                '\t{4R0:unarchived} ' + _('will render as') + ' [0300] ' + _('if there are 3 unarchived tasks') +
                '\r\n\r\n' +
                _('Note that padding cannot be used for the zero-matching pattern'));
        parentContainer.append_page(vbox, label);
    },

    buildLinkColorSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('URL Color'),
            margin_top: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        let options = [];
        options[Shared.URL_COLOR_TASK] = _('Same as task');
        options[Shared.URL_COLOR_THEME] = _('Get color from theme');
        options[Shared.URL_COLOR_CUSTOM] = _('Custom color');

        let customColorButtonHbox = new Gtk.Box({
            orientation: Gtk.Orientation.HORIZONTAL,
            spacing: 6
        });
        let customColorButtonLabel = new Gtk.Label({
            label: _('Custom color for URLs'),
            xalign: 0,
        });
        let oldColor = new Gdk.RGBA();
        oldColor.parse(this.settings.get_string('custom-url-color'));
        let customColorButton = new Gtk.ColorButton({
            'sensitive': (this.settings.get_int('url-color') == Shared.URL_COLOR_CUSTOM),
            'rgba': oldColor
        });
        customColorButtonLabel.set_tooltip_text(_(
            'This color will be used for URLs if \'Custom color\' was selected above'));
        customColorButton.set_tooltip_text(_(
            'This color will be used for URLs if \'Custom color\' was selected above'));
        let _this = this;
        customColorButton.connect('color-set', Lang.bind(this, function(object) {
            let color = customColorButton.get_rgba().to_string();
            log('Setting custom-url-color to ' + color);
            _this.settings.set_string('custom-url-color', color);
        }));

        this.buildComboBox(vbox, _('Color for detected URLs'), 'url-color', options, _(
            'When URLs are detected in a task, they will be displayed in this color'), Lang.bind(this,
            function(comboValue) {
                customColorButton.set_sensitive(comboValue == Shared.URL_COLOR_CUSTOM);
            }));

        customColorButtonHbox.pack_start(customColorButtonLabel, true, true, 0);
        customColorButtonHbox.add(customColorButton);
        vbox.add(customColorButtonHbox);

        parentContainer.append_page(vbox, label);
    },

    buildPrioritiesSettings: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('<b>Priorities display</b>'),
            use_markup: true,
            xalign: 0
        });
        let vbox = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            margin_left: 20
        });

        this.buildSettingsSwitch(vbox, _('Style priorities'), 'style-priorities',
            _('Whether tasks with a certain priority are shown in a specific style'));

        parentContainer.add(label);
        parentContainer.add(vbox);
    },

    buildGeneralTab: function(notebook) {
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        let title = new Gtk.Label({
            label: _('General'),
            margin_top: 0
        });
        this.buildFilesSettings(page);
        this.buildGeneralSettings(page);
        this.buildAcceleratorSettings(page);
        notebook.append_page(page, title);
    },

    buildDisplayTab: function(notebook) {
        let subnotebook = new Gtk.Notebook();
        subnotebook.set_tab_pos(Gtk.PositionType.TOP);
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        let title = new Gtk.Label({
            label: _('Display'),
            margin_top: 0
        });
        this.buildGroupingSettings(subnotebook);
        this.buildShowHideElementsSettings(subnotebook);
        this.buildLinkColorSettings(subnotebook);
        this.buildTaskTruncationSettings(subnotebook);
        this.buildTopBarSettings(subnotebook);
        page.add(subnotebook);
        notebook.append_page(page, title);
    },

    buildPriorityStyleWidget: function(model, row, priority, change_color, color, bold, italic) {
        let newRow = model.insert(row);
        model.set(newRow, [COL_PRIORITY, COL_CHANGE_COLOR, COL_COLOR, COL_BOLD, COL_ITALIC], [priority,
            change_color, color, bold, italic]);
    },

    buildPrioritiesFromSettings: function(parentContainer, startRow) {
        let prioritiesRawValue = this.settings.get_value('priorities-markup');
        this.prioritiesMarkup = {};
        JsPacker.unpack_priorities_dictionary(prioritiesRawValue, this.prioritiesMarkup);
        let i = 1;
        for (let markup in this.prioritiesMarkup) {
            if (this.prioritiesMarkup.hasOwnProperty(markup)) {
                this.buildPriorityStyleWidget(parentContainer, startRow + i, markup, this.prioritiesMarkup[
                        markup][Shared.STYLE_CHANGE_COLOR], this.prioritiesMarkup[markup][Shared.STYLE_COLOR],
                    this.prioritiesMarkup[markup][Shared.STYLE_BOLD], this.prioritiesMarkup[markup][Shared.STYLE_ITALIC]
                );
                i = i + 1;
            }
        }
        return i;
    },

    buildToggleColumn: function(title, attribute_column, model) {
        let column = new Gtk.TreeViewColumn({
            'title': title,
            'expand': true
        });

        let renderer = new Gtk.CellRendererToggle({
            activatable: true
        });
        let _this = this;
        renderer.connect('toggled', function(rend, iter) {
            let newActiveState = !rend.active;
            let [returnCode, row] = model.get_iter_from_string(iter);
            if (!returnCode) {
                throw new Error('Something is broken!');
            }
            model.set(row, [attribute_column], [newActiveState]);
            _this.updatePriorityStylingFromModelRow(model, row);
        });
        column.pack_start(renderer, true);
        column.add_attribute(renderer, 'active', attribute_column);
        return column;
    },

    buildPrioritiesStyleScroller: function(parentContainer) {
        let label = new Gtk.Label({
            label: _('<b>Styles</b>'),
            use_markup: true,
            xalign: 0
        });
        parentContainer.add(label);
        let scroller = new Gtk.ScrolledWindow();
        let model = new Gtk.ListStore();
        model.set_column_types([
            GObject.TYPE_STRING, GObject.TYPE_BOOLEAN, GObject.TYPE_STRING, GObject.TYPE_BOOLEAN, GObject.TYPE_BOOLEAN
        ]);
        this.buildPrioritiesFromSettings(model, 1);

        let treeview = new Gtk.TreeView({
            'expand': true,
            'model': model
        });

        let prioCol = new Gtk.TreeViewColumn({
            'title': _('Priority'),
            'expand': true,
            'sort-indicator': true,
            'sort-column-id': COL_PRIORITY,
        });

        let prioRend = new Gtk.CellRendererText({
            editable: true
        });
        let _this = this;
        prioRend.connect('edited', function(rend, iter, newPrio) {
            let [returnCode, row] = model.get_iter_from_string(iter);
            if (!returnCode) {
                throw new Error('Something is broken!');
            }
            let oldPrio = model.get_value(row, [COL_PRIORITY]);
            model.set(row, [COL_PRIORITY], [newPrio]);
            _this.updatePriorityStylingFromModelRow(model, row, oldPrio);
        });
        prioCol.pack_start(prioRend, true);
        prioCol.add_attribute(prioRend, 'text', COL_PRIORITY);

        treeview.append_column(prioCol);

        treeview.append_column(this.buildToggleColumn('Change color', COL_CHANGE_COLOR, model));

        let colorCol = new Gtk.TreeViewColumn({
            'title': _('Color'),
            'expand': true,
        });

        let colorRend = new ButtonCellRenderer.ButtonCellRenderer({
            activatable: true
        });
        colorRend.connect('clicked', function(rend, iter) {
            let [returnCode, row] = model.get_iter_from_string(iter);
            if (!returnCode) {
                throw new Error('Something is broken!');
            }
            let oldColor = new Gdk.RGBA();
            oldColor.parse(model.get_value(row, [COL_COLOR]));
            let colorChooser = new Gtk.ColorChooserDialog({
                modal: true,
                rgba: oldColor
            });
            if (colorChooser.run() == Gtk.ResponseType.OK) {
                let newColor_reference = new Gdk.RGBA();
                let newColor = colorChooser.get_rgba(newColor_reference);
                if (!(newColor instanceof Gdk.RGBA)) {
                    newColor = newColor_reference;
                }
                model.set(row, [COL_COLOR], [newColor.to_string()]);
                _this.updatePriorityStylingFromModelRow(model, row);
            }
            colorChooser.destroy();
        });
        colorCol.pack_start(colorRend, true);
        colorCol.add_attribute(colorRend, 'cell-background', COL_COLOR);
        colorCol.add_attribute(colorRend, 'sensitive', COL_CHANGE_COLOR);
        treeview.append_column(colorCol);

        treeview.append_column(this.buildToggleColumn('Bold', COL_BOLD, model));
        treeview.append_column(this.buildToggleColumn('Italic', COL_ITALIC, model));

        model.set_sort_column_id(COL_PRIORITY, Gtk.SortType.ASCENDING);
        scroller.add(treeview);
        parentContainer.add(scroller);

        let toolbar = new Gtk.Toolbar();
        toolbar.get_style_context().add_class(Gtk.STYLE_CLASS_INLINE_TOOLBAR);

        let addButton = new Gtk.ToolButton({
            stock_id: Gtk.STOCK_ADD,
            label: _('Add style'),
            is_important: true
        });
        toolbar.add(addButton);
        addButton.connect('clicked', Lang.bind(this, function() {
            let dialog = new Gtk.MessageDialog({
                buttons: Gtk.ButtonsType.OK_CANCEL,
                text: _('Please enter the priority'),
                message_type: Gtk.MessageType.QUESTION,
                title: _('New priority style'),
            });
            let dialogbox = dialog.get_content_area();
            let userentry = new Gtk.Entry();
            dialogbox.pack_end(userentry, false, false, 0);
            dialog.show_all();
            let response = dialog.run();
            let priority = userentry.get_text();
            if (response && (priority !== '')) {
                let newRow = model.insert(10);
                model.set(newRow, [COL_PRIORITY, COL_CHANGE_COLOR, COL_COLOR, COL_BOLD, COL_ITALIC], [
                    priority, false, 'rgb(255,255,255)', false, false]);
                if (!this.validateModel(model)) {
                    model.remove(newRow);
                }
            }
            dialog.destroy();
        }));
        let deleteButton = new Gtk.ToolButton({
            stock_id: Gtk.STOCK_DELETE,
            label: _('Delete')
        });
        toolbar.add(deleteButton);
        deleteButton.connect('clicked', Lang.bind(this, function() {
            let [success, model, iter] = treeview.get_selection().get_selected();
            this.removePriorityStyle(model.get_value(iter, COL_PRIORITY));
            if (success) {
                model.remove(iter);
            }
        }));
        parentContainer.add(toolbar);
    },

    buildPrioritiesTab: function(notebook) {
        let page = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            vexpand: true,
            spacing: 6
        });
        let title = new Gtk.Label({
            label: _('Priorities'),
            margin_top: 0
        });
        this.buildPrioritiesSettings(page);
        this.buildPrioritiesStyleScroller(page);
        notebook.append_page(page, title);
    },

    buildPrefsWidget: function() {
        let notebook = new Gtk.Notebook();
        notebook.set_tab_pos(Gtk.PositionType.TOP);
        this.buildGeneralTab(notebook);
        this.buildDisplayTab(notebook);
        this.buildPrioritiesTab(notebook);
        let frame = new Gtk.Box({
            orientation: Gtk.Orientation.VERTICAL,
            border_width: 10,
            spacing: 6
        });

        frame.add(notebook);

        frame.show_all();

        return frame;
    }
};

/* vi: set expandtab tabstop=4 shiftwidth=4: */
