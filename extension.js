// This extension was developed by Bart Libert
//
// Based on code by :
// * Baptiste Saleil http://bsaleil.org/
// * Arnaud Bonatti https://github.com/Obsidien
//
// Licence: GPLv2+
const St = imports.gi.St;
const PanelMenu = imports.ui.panelMenu;
const PopupMenu = imports.ui.popupMenu;
const Main = imports.ui.main;
const Lang = imports.lang;
const Clutter = imports.gi.Clutter;
const Gio = imports.gi.Gio;
const Extension = imports.misc.extensionUtils.getCurrentExtension();
const JsTodo = Extension.imports.third_party.jsTodoTxt;
const JsTextFile = Extension.imports.jsTextFile;
const Lib = Extension.imports.third_party.lib;
const Shared = Extension.imports.sharedConstants;
const GLib = imports.gi.GLib;
const JsPacker = Extension.imports.jsPacker;
const EditDialog = Extension.imports.editDialog;
const ConfirmDialog = Extension.imports.confirmDialog;
const Meta = imports.gi.Meta;
const Shell = imports.gi.Shell;
const MessageTray = imports.ui.messageTray;
const Util = imports.misc.util;
const Gdk = imports.gi.Gdk;
const UrlHighlighter = Extension.imports.urlHighlighter;
const Ellipsize = imports.gi.Pango.EllipsizeMode;
const Message = Extension.imports.messageDialog.MessageDialog;
const Errors = Extension.imports.errors;
const Logger = Extension.imports.logger;
const Decorator = Extension.imports.logDecorator.LogDecorator;
const Formatter = Extension.imports.formatter.Formatter;
const Parser = Extension.imports.third_party.parser.Parser;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

const schema = 'org.gnome.shell.extensions.TodoTxt';
const openKey = 'open-key';
const focusKey = 'open-and-focus-key';

const BUTTON_BUSY = 0;
const BUTTON_ERROR = 1;

let todoTxt;
let metaData;

const PopupUrlMenuItem = new Lang.Class({
    Name: 'PopupUrlMenuItem',
    Extends: PopupMenu.PopupBaseMenuItem,
    labelExpanded: false,
    ellipsizeMode: Shared.TASK_ELLIPSIZE_MIDDLE,
    maxWidth: undefined,

    _RGBAColorToHex: function(rgbaColor) {
        return (0 + (Math.round(rgbaColor * 255)).toString(16)).slice(-2);
    },

    _RGBAStringtoHexString: function(rgbaColorSting) {
        let rgbaColor = new Gdk.RGBA();
        rgbaColor.parse(rgbaColorSting);
        return '#' + this._RGBAColorToHex(rgbaColor.red) + '' +
            this._RGBAColorToHex(rgbaColor.green) + '' +
            this._RGBAColorToHex(rgbaColor.blue);
    },

    expandLabel: function() {
        if (!this.labelExpanded) {
            let singleLineWidth = this.label.clutter_text.get_preferred_width(-1)[1];
            let singleLineHeight = this.label.clutter_text.get_preferred_height(-1)[1];
            let numberOfLinesNeeded = Math.round((singleLineWidth / this.maxWidth) + 1);

            this.label.clutter_text.set_ellipsize(Ellipsize.NONE);
            this.label.clutter_text.set_line_wrap(true);
            this.label.clutter_text.set_line_wrap_mode(imports.gi.Pango.WrapMode.WORD_CHAR);
            this.label.set_height(numberOfLinesNeeded * singleLineHeight);

            this.labelExpanded = true;
        }
    },

    _convertEllipsizeMode: function(configEllipsizeMode) {
        if (this.ellipsizeMode == Shared.TASK_ELLIPSIZE_START) {
            return Ellipsize.START;
        }
        if (this.ellipsizeMode == Shared.TASK_ELLIPSIZE_MIDDLE) {
            return Ellipsize.MIDDLE;
        }
        return Ellipsize.END;
    },

    contractLabel: function() {
        if (this.labelExpanded) {
            this.label.clutter_text.set_ellipsize(this._convertEllipsizeMode(this.ellipsizeMode));
            this.label.clutter_text.set_line_wrap(false);
            this.label.clutter_text.set_line_wrap_mode(imports.gi.Pango.WrapMode.WORD_CHAR);
            this.label.set_height(-1);
            this.labelExpanded = false;
        }
    },

    _init: function(text, urlColor, customUrlColor, truncateLongTasks, expansionMode, maxWidth, ellipsizeMode,
        params) {
        this.parent(params);
        this.ellipsizeMode = ellipsizeMode;
        this.maxWidth = maxWidth;
        if (!('addActor' in PopupUrlMenuItem.prototype)) {
            PopupUrlMenuItem.prototype.addActor = function(element) {
                this.actor.add(element);
            };
        }

        let markupFunction = function(url, color) {
            return '<span foreground="' + color + '"><u>' + url + '</u></span>';
        };
        if (urlColor == Shared.URL_COLOR_TASK) {
            markupFunction = function(url, color) {
                return '<u>' + url + '</u>';
            };
        }
        if (urlColor == Shared.URL_COLOR_CUSTOM) {
            let hexColor = this._RGBAStringtoHexString(customUrlColor);
            markupFunction = function(url, color) {
                return '<span foreground="' + hexColor + '"><u>' + url + '</u></span>';
            };
        }

        let highlighter = new UrlHighlighter.TaskURLHighlighter(text, false, true, markupFunction);
        this.label = highlighter.actor;
        this.addActor(this.label);
        this.label.x_expand = true;

        if (!truncateLongTasks) {
            return;
        }

        this.label.clutter_text.set_ellipsize(this._convertEllipsizeMode(this.ellipsizeMode));
        this.label.set_reactive(true);
        if (expansionMode == Shared.TASK_EXPAND_SCROLL || expansionMode == Shared.TASK_EXPAND_BOTH) {
            this.label.connect('scroll-event', Lang.bind(this, function(o, e) {
                if (e.get_scroll_direction() == Clutter.ScrollDirection.UP) {
                    this.contractLabel();
                    return;
                }
                if (e.get_scroll_direction() == Clutter.ScrollDirection.DOWN) {
                    this.expandLabel();
                    return;
                }
            }));
        }
        this.label.set_style('max-width: ' + maxWidth + 'px');
    }
});

const TodoTxtManager = new Lang.Class({
    Name: 'TodoTxtManager',
    Extends: PanelMenu.Button,
    schema: null,
    settings: null,
    autoarchive: false,
    connectedSignals: null,
    tasks: null,
    debugLevel: false,
    groupBy: null,
    groupUngrouped: false,
    monitor: null,
    linkMonitor: null,
    confirmDelete: true,
    expansionMode: Shared.TASK_EXPAND_SCROLL,
    truncateLongTasks: false,
    longTasksMaxWidth: 300,
    ellipsizeMode: Shared.TASK_ELLIPSIZE_MIDDLE,
    formatter: null,
    formatString: '{unarchived}',
    decorator: null,

    _init: function() {
        PanelMenu.Button.prototype._init.call(this, St.Align.START);
        Logger.setPrefix('[todo.txt]');

        this.decorator = new Decorator();
        this.tasks = [];
        this.groupedTasksParameter = [];
        this.groupedTasksParameter[Shared.NO_GROUPING] = '';
        this.groupedTasksParameter[Shared.GROUP_BY_PROJECTS] = 'projects';
        this.groupedTasksParameter[Shared.GROUP_BY_CONTEXTS] = 'contexts';

        this.buttonText = new St.Label({
            text: _('[...]'),
            y_align: Clutter.ActorAlign.CENTER
        });

        try {
            this.buttonText.set_y_expand(true);
        }
        catch (exception) {
            Logger.debug('Could not set y_expand: ' + exception.message);
        }

        this.buttonText.set_style('text-align:center;');
        this.actor.add_actor(this.buttonText);
        this.schema = schema;

        this._initSettings();

        this._loadSettings();

        this._setupFormatter();

        Logger.setLevel(this.debugLevel);

        this._installShortcuts();

        this._refresh();
    },

    _setupFormatter: function() {
        this.formatter = new Formatter(this.formatString);
        this.decorator.addLoggingToNamespace(this.formatter);
        this.formatter.setLeftDelimiter('{');
        this.formatter.setRightDelimiter('}');
        this.formatter.setTokenLength(0);
        this.formatter.setReplacement('unarchived', Lang.bind(this, function() {
            return this.getNbOfUnarchivedTasks();
        }));
        this.formatter.setReplacement('undone', Lang.bind(this, function() {
            return this.getNbOfUndoneTasks();
        }));
    },

    getNbOfUnarchivedTasks: function() {
        if (this.tasks === null) {
            return 0;
        }
        return this.tasks.length;
    },

    getNbOfUndoneTasks: function() {
        let count = 0;
        for (let i = 0, len = this.tasks.length; i < len; i++) {
            if (!this.tasks[i].complete) {
                count++;
            }
        }
        return count;
    },

    _createNewTaskEntry: function() {
        this.newTask = new St.Entry({
            name: 'newTaskEntry',
            hint_text: _('New task...'),
            track_hover: true,
            can_focus: true
        });

        let tasksMenu = this.menu;
        let buttonText = this.buttonText;

        let entryNewTask = this.newTask.clutter_text;

        let _this = this;

        entryNewTask.connect('key-press-event', function(o, e) {
            let symbol = e.get_key_symbol();
            if ((symbol == Clutter.Return) || (symbol == Clutter.KP_Enter)) {
                tasksMenu.close();
                if (o.get_text() === '') {
                    return;
                }
                _this._updateButtonText(BUTTON_BUSY);
                let newTask = new JsTodo.TodoTxtItem(o.get_text());
                _this.decorator.addLoggingToNamespace(newTask);
                _this.addTask(newTask);
            }
        });
    },

    _applyPriorityStyling: function(task, item) {
        if (!this.stylePriorities) {
            return;
        }
        let markup = this.prioritiesMarkup[task.priority];
        if (typeof markup == 'undefined') {
            return;
        }
        let style = '';
        if (markup[Shared.STYLE_CHANGE_COLOR] === true) {
            style = style + 'color:' + markup[Shared.STYLE_COLOR] + ';';
        }
        if (markup[Shared.STYLE_BOLD] === true) {
            style = style + 'font-weight: bold;';
        }
        if (markup[Shared.STYLE_ITALIC] === true) {
            style = style + 'font-style: italic;';
        }
        item.actor.set_style(style);
    },

    _addLabel: function(task, labelSource, item) {
        let label = new St.Label({
            text: '',
            x_align: St.Align.END
        });
        if (task[labelSource] !== null) {
            label.set_text(task[labelSource].join());
            item.addActor(label);
        }
    },

    _addProjectsLabel: function(task, item) {
        if (this.showProjectsLabel) {
            this._addLabel(task, 'projects', item);
        }
    },

    _addContextsLabel: function(task, item) {
        if (this.showContextsLabel) {
            this._addLabel(task, 'contexts', item);
        }
    },

    _createButton: function(icon) {
        let button = new St.Button({
            child: new St.Icon({
                icon_name: icon,
                icon_size: 16
            }),
            y_align: St.Align.START
        });
        return button;
    },

    _addDoneButton: function(task, item) {
        let doneButton = this._createButton('object-select-symbolic');
        let _this = this;
        doneButton.connect('clicked', function() {
            _this._updateButtonText(BUTTON_BUSY);
            _this.completeTask(task);
        });
        item.addActor(doneButton);
    },

    _addExpandButton: function(task, item) {
        let expandButton = this._createButton('content-loading-symbolic');
        expandButton.connect('clicked', function() {
            if (item.labelExpanded) {
                item.contractLabel();
            }
            else {
                item.expandLabel();
            }
        });
        item.addActor(expandButton);
    },

    _addArchiveButton: function(task, item) {
        let archiveButton = this._createButton('document-save-symbolic');
        let _this = this;
        archiveButton.connect('clicked', function() {
            _this._updateButtonText(BUTTON_BUSY);
            _this.archiveTask(task);
        });
        item.actor.add_style_class_name('doneTaskItem');
        item.addActor(archiveButton);
    },

    _addDeleteButton: function(task, item) {
        let deleteButton = this._createButton('edit-delete-symbolic');
        let _this = this;
        deleteButton.connect('clicked', function() {
            if (_this.confirmDelete) {
                _this.menu.close();
                _this._launchDeleteDialog(task);
            }
            else {
                _this._updateButtonText(BUTTON_BUSY);
                _this.removeTask(task);
            }
        });
        item.addActor(deleteButton);
    },

    _addEditButton: function(task, item) {
        let editButton = this._createButton('input-keyboard-symbolic');
        let _this = this;
        editButton.connect('clicked', function() {
            _this.menu.close();
            _this._launchEditDialog(task);
        });
        item.addActor(editButton);
    },

    _addPriorityButton: function(task, item, up) {
        let prioButton = this._createButton('go-' + ((up === true) ? 'up' : 'down') + '-symbolic');
        let _this = this;
        prioButton.connect('clicked', function() {
            _this._updateButtonText(BUTTON_BUSY);
            _this.modifyTaskPriority(task, up);
        });
        item.addActor(prioButton);
    },

    _addPriorityButtons: function(task, item) {
        this._addPriorityButton(task, item, true);
        this._addPriorityButton(task, item, false);
    },

    _addButtons: function(task, item) {
        if (this.expansionMode == Shared.TASK_EXPAND_BUTTON || this.expansionMode == Shared.TASK_EXPAND_BOTH) {
            this._addExpandButton(task, item);
        }
        if (this.showDoneButton) {
            if (!task.complete) {
                this._addDoneButton(task, item);
            }
            else {
                this._addArchiveButton(task, item);
            }
        }
        if (this.showDeleteButton) {
            this._addDeleteButton(task, item);
        }
        if (this.showEditButton) {
            this._addEditButton(task, item);
        }
        if (this.showPriorityButtons) {
            this._addPriorityButtons(task, item);
        }
    },

    _launchEditDialog: function(task) {
        let oldTask = task;
        let _this = this;
        let editDialog = new EditDialog.EditDialog(function(newTask) {
            _this.modifyTask(oldTask, newTask, true);
        });
        this.decorator.addLoggingToNamespace(editDialog);
        editDialog.open(task.toString());
    },

    _launchDeleteDialog: function(task) {
        let _this = this;
        let confirmDialog = new ConfirmDialog.ConfirmDialog(_('Confirm removal'), _(
            'Really delete the following task?') + '\n' + task.text, function() {
            _this._updateButtonText(BUTTON_BUSY);
            _this.removeTask(task);
        });
        this.decorator.addLoggingToNamespace(confirmDialog);
        confirmDialog.open();
    },

    _createTodoItem: function(task) {
        let item = new PopupUrlMenuItem(task.text, this.urlColor, this.customUrlColor, this.truncateLongTasks,
            this.expansionMode, this.longTasksMaxWidth, this.ellipsizeMode);
        this._addProjectsLabel(task, item);
        this._addContextsLabel(task, item);
        this._addButtons(task, item);
        this._applyPriorityStyling(task, item);
        if (this.clickAction == Shared.CLICK_ACTION_NONE) {
            return item;
        }
        let _this = this;
        item.connect('activate', function() {
            switch (_this.clickAction) {
                case Shared.CLICK_ACTION_EDIT:
                    _this._launchEditDialog(task);
                    break;
                case Shared.CLICK_ACTION_DONE:
                    _this.completeTask(task);
                    break;
            }
        });
        return item;
    },

    _initSettings: function() {
        let settings = new Lib.Settings(this.schema);
        this.settings = settings.getSettings();
    },

    _loadSettings: function() {
        this.todofile = this.settings.get_string('todotxt-location').replace('$HOME', GLib.get_home_dir()).replace(
            '~', GLib.get_home_dir());
        this.donefile = this.settings.get_string('donetxt-location').replace('$HOME', GLib.get_home_dir()).replace(
            '~', GLib.get_home_dir());
        this.autoarchive = this.settings.get_boolean('auto-archive');
        this.debugLevel = this.settings.get_int('debug-level');
        this.groupBy = this.settings.get_int('group-by');
        this.groupUngrouped = this.settings.get_boolean('group-ungrouped');
        let prioritiesRawValue = this.settings.get_value('priorities-markup');
        this.prioritiesMarkup = {};
        JsPacker.unpack_priorities_dictionary(prioritiesRawValue, this.prioritiesMarkup);
        this.showDoneButton = this.settings.get_boolean('show-done-or-archive-button');
        this.showDeleteButton = this.settings.get_boolean('show-delete-button');
        this.showProjectsLabel = this.settings.get_boolean('show-projects-label');
        this.showContextsLabel = this.settings.get_boolean('show-contexts-label');
        this.showNewTaskEntry = this.settings.get_boolean('show-new-task-entry');
        this.stylePriorities = this.settings.get_boolean('style-priorities');
        this.addCreationDate = this.settings.get_boolean('add-creation-date');
        this.showEditButton = this.settings.get_boolean('show-edit-button');
        this.showPriorityButtons = this.settings.get_boolean('show-priority-buttons');
        this.showOpenInTextEditor = this.settings.get_boolean('show-open-in-text-editor');
        this.clickAction = this.settings.get_int('click-action');
        this.confirmDelete = this.settings.get_boolean('confirm-delete');
        this.urlColor = this.settings.get_int('url-color');
        this.customUrlColor = this.settings.get_string('custom-url-color');
        this.expansionMode = this.settings.get_int('long-tasks-expansion-mode');
        this.truncateLongTasks = this.settings.get_boolean('truncate-long-tasks');
        this.longTasksMaxWidth = this.settings.get_int('long-tasks-max-width');
        this.ellipsizeMode = this.settings.get_int('long-tasks-ellipsize-mode');
        this.formatString = this.settings.get_string('display-format-string');
        this.hidePattern = this.settings.get_string('hide-pattern');
        this.hideIfPatternZero = this.settings.get_boolean('hide-if-pattern-zero');
    },

    _connectSettingsSignals: function() {
        if (this.connectedSignals === null) {
            this.connectedSignals = [];
            this.connectedSignals.push(this.settings.connect('changed::auto-archive',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::todotxt-location',
                Lang.bind(this, this.onTodoFileChanged)));
            this.connectedSignals.push(this.settings.connect('changed::donetxt-location',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::debug-level',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::group-by',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::group-ungrouped',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::priorities-markup', Lang.bind(this,
                this
                .onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-done-or-archive-button', Lang.bind(
                this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-delete-button', Lang.bind(this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-projects-label', Lang.bind(this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-contexts-label', Lang.bind(this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-new-task-entry', Lang.bind(this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-open-in-text-editor', Lang.bind(
                this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::style-priorities',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::add-creation-date', Lang.bind(this,
                this
                .onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-edit-button',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::show-priority-buttons', Lang.bind(
                this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::click-action',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::open-key',
                Lang.bind(this, this.onShortcutChanged)));
            this.connectedSignals.push(this.settings.connect('changed::open-and-focus-key', Lang.bind(this,
                this.onShortcutChanged)));
            this.connectedSignals.push(this.settings.connect('changed::confirm-delete',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::url-color',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::custom-url-color',
                Lang.bind(this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::long-tasks-expansion-mode', Lang.bind(
                this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::truncate-long-tasks', Lang.bind(this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::long-tasks-max-width', Lang.bind(
                this,
                this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::long-tasks-ellipsize-mode', Lang.bind(
                this, this.onParamChanged)));
            this.connectedSignals.push(this.settings.connect('changed::display-format-string', Lang.bind(
                this, this.onFormatStringChanged)));
            this.connectedSignals.push(this.settings.connect('changed::hide-pattern', Lang.bind(
                this, this.onFormatStringChanged)));
            this.connectedSignals.push(this.settings.connect('changed::hide-if-pattern-zero', Lang.bind(
                this, this.onFormatStringChanged)));
        }
    },

    _updateButtonText: function(special_case) {
        if (special_case == BUTTON_BUSY) {
            this.buttonText.set_text('[...]');
            return;
        }
        if (special_case == BUTTON_ERROR) {
            this.buttonText.set_text('[ X ]');
            return;
        }
        if (this.hideIfPatternZero) {
            let parsed = Parser.evaluate(this.formatter.getString(this.hidePattern));
            if (parsed === 0) {
                this.buttonText.set_text('');
                this.buttonText.get_parent().add_style_class_name('panelButtonHidden');
                return;
            }
        }
        this.buttonText.get_parent().remove_style_class_name('panelButtonHidden');
        this.buttonText.set_text('[' + this.formatter.getString() + ']');
    },

    _refresh: function() {
        let tasksMenu = this.menu;

        // Clear
        tasksMenu.removeAll();

        // Sync
        let todoFile = new JsTextFile.JsTextFile(this.todofile);
        this.decorator.addLoggingToNamespace(todoFile);
        if (!todoFile.exists()) {
            return false;
        }

        this._createTasksFromFile(todoFile.getLines());

        this._createTasksMenu();

        this._updateButtonText();

        if (!this.showNewTaskEntry && !this.showOpenInTextEditor) {
            return true;
        }

        if (this.showNewTaskEntry) {
            tasksMenu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            let newTaskSection = new PopupMenu.PopupMenuSection();
            this._createNewTaskEntry();
            newTaskSection.actor.add_actor(this.newTask);
            newTaskSection.actor.add_style_class_name('newTaskSection');
            tasksMenu.addMenuItem(newTaskSection);
        }

        if (this.showOpenInTextEditor) {
            tasksMenu.addMenuItem(new PopupMenu.PopupSeparatorMenuItem());
            let editorSection = new PopupMenu.PopupMenuSection();
            let editorButton = new PopupMenu.PopupMenuItem(_('Open todo.txt file in text editor'));
            let _this = this;
            editorButton.connect('activate', function(object, event) {
                try{
                    Gio.AppInfo.launch_default_for_uri(GLib.filename_to_uri(_this.todofile, null),
                        global.create_app_launch_context(event.get_time(), 0));
                }
                catch(exception) {
                    let message = new Message(_('Cannot open file'),
                    _('An error occured while trying to launch the default text editor: ') + exception.message);
                    message.open();
                }
            });
            editorSection.addMenuItem(editorButton);
            tasksMenu.addMenuItem(editorSection);
        }

        return true;
    },

    _createTasksMenu: function() {
        if (this.groupBy == Shared.NO_GROUPING) {
            this.tasks.sort(this.sortByPriority);
            for (let i = 0; i < this.tasks.length; i++) {
                let item = this._createTodoItem(this.tasks[i]);
                this.menu.addMenuItem(item);
            }
            return;
        }
        let groupedTasks = {};
        for (let i = 0; i < this.tasks.length; i++) {
            this._createGroupedTask(this.tasks[i], groupedTasks);
        }
        for (let groupArray in groupedTasks) {
            if (groupedTasks.hasOwnProperty(groupArray)) {
                groupedTasks[groupArray].sort(this.sortByPriority);
            }
        }
        for (let group in groupedTasks) {
            if (groupedTasks.hasOwnProperty(group)) {
                let groupItem = null;
                if (group == '"__nogroup__"') {
                    if (this.groupUngrouped) {
                        groupItem = new PopupMenu.PopupSubMenuMenuItem(_('Ungrouped'));
                    }
                    else {
                        groupItem = this;
                    }
                }
                else {
                    groupItem = new PopupMenu.PopupSubMenuMenuItem(group.replace(/^"/, '').replace(/"$/, ''));
                }
                for (let i = 0; i < groupedTasks[group].length; i++) {
                    let item = this._createTodoItem(groupedTasks[group][i]);
                    groupItem.menu.addMenuItem(item);
                }
                if (groupItem != this) {
                    this.menu.addMenuItem(groupItem);
                }
            }
        }
    },

    _createTasksFromFile: function(lines) {
        this.tasks.length = 0;
        for (let i = 0; i < lines.length; i++) {
            if (lines[i] !== '' && lines[i] != '\n') {
                try {
                    let task = new JsTodo.TodoTxtItem(lines[i]);
                    this.decorator.addLoggingToNamespace(task);
                    this.tasks.push(task);
                }
                catch (exception) {
                    Logger.debug('Error while reading task: ' + exception.message);
                }
            }

        }
    },

    _createGroupedTask: function(task, groupedTasks) {
        let groups = task[this.groupedTasksParameter[this.groupBy]];
        if (groups === null) {
            groups = ['__nogroup__'];
        }
        for (let group in groups) {
            if (groups.hasOwnProperty(group)) {
                let groupName = '"' + groups[group] + '"';
                if (typeof groupedTasks[groupName] == 'undefined') {
                    groupedTasks[groupName] = [task];
                }
                else {
                    groupedTasks[groupName].push(task);
                }
            }
        }
    },

    _get_symlink_target_absolute: function(symlinkGFile) {
        Logger.debug('Getting absolute path for symlink ' + symlinkGFile.get_path());
        let parentDir = symlinkGFile.get_parent();
        if (parentDir === null) {
            parentDir = Gio.file_new_for_path('/');
        }
        let symlinkTarget = symlinkGFile.query_info('standard::symlink-target', 0, null).get_symlink_target();
        return parentDir.resolve_relative_path(symlinkTarget);
    },

    _linkChanged: function() {
        if (this._monitorFile()) {
            this._refresh();
        }
    },

    _get_g_file_for_path: function(path) {
        let gFile = Gio.file_new_for_path(path);
        if (gFile.query_info('standard::is-symlink', 0, null).get_is_symlink()) {
            this.linkMonitor = gFile.monitor(Gio.FileMonitorFlags.NONE, null);
            this.linkMonitor.connect('changed', Lang.bind(this, this._linkChanged));
            return this._get_symlink_target_absolute(gFile);
        }
        return gFile;
    },

    _monitorFile: function() {
        let jsTextFile = new JsTextFile.JsTextFile(this.todofile);
        this.decorator.addLoggingToNamespace(jsTextFile);
        if (jsTextFile.exists()) {
            this._cancel_monitors();
            Logger.debug('File found: ' + this.todofile);
            let fileM = this._get_g_file_for_path(this.todofile);
            Logger.debug('Monitoring ' + fileM.get_path());
            this.monitor = fileM.monitor(Gio.FileMonitorFlags.NONE, null);
            this.monitor.connect('changed', Lang.bind(this, this._refresh));
            return true;
        }
        else {
            this._updateButtonText(BUTTON_ERROR);
            let errorItem = new PopupMenu.PopupMenuItem(_('No valid todo.txt file specified'));
            let chooseItem = new PopupMenu.PopupMenuItem('> ' + _('Select location in settings'));
            chooseItem.connect('activate', Lang.bind(this, function() {
                var runPrefs = 'gnome-shell-extension-prefs ' + Extension.metadata.uuid;
                Main.Util.trySpawnCommandLine(runPrefs);
            }));
            let createPath = GLib.build_pathv('/', [GLib.get_user_data_dir(), 'todo.txt']);
            let createItem = new PopupMenu.PopupMenuItem('> ' + _('Create todo.txt and done.txt file in ') +
                createPath);
            createItem.connect('activate', Lang.bind(this, function() {
                GLib.mkdir_with_parents(createPath, 493);
                let todoPath = GLib.build_filenamev([createPath, 'todo.txt']);
                let donePath = GLib.build_filenamev([createPath, 'done.txt']);
                GLib.file_set_contents(todoPath, '');
                GLib.file_set_contents(donePath, '');
                this.settings.set_string('todotxt-location', todoPath);
                this.settings.set_string('donetxt-location', donePath);
            }));
            this.menu.removeAll();
            this.menu.addMenuItem(errorItem);
            this.menu.addMenuItem(chooseItem);
            this.menu.addMenuItem(createItem);
            return false;
        }
    },

    _enable: function() {
        let menuManager = Main.panel._menus || Main.panel.menuManager;
        menuManager.addMenu(this.menu);

        this._monitorFile();
        this._connectSettingsSignals();
    },

    _cancel_monitors: function() {
        if (this.monitor !== null) {
            this.monitor.cancel();
        }
        if (this.linkMonitor !== null) {
            this.linkMonitor.cancel();
        }
    },

    _disable: function() {
        let menuManager = Main.panel._menus || Main.panel.menuManager;
        menuManager.removeMenu(this.menu);
        this._cancel_monitors();
        global.display.remove_keybinding(openKey);
        global.display.remove_keybinding(focusKey);
        let letSettings = this.settings;
        if (this.connectedSignals !== null) {
            this.connectedSignals.forEach(function(signal) {
                    if (signal) {
                        letSettings.disconnect(signal);
                    }
                }

            );
        }
        this.connectedSignals = null;
    },

    onTodoFileChanged: function() {
        this._loadSettings();
        if (this.monitor !== null) {
            this.monitor.cancel();
        }
        if (this._monitorFile()) {
            Logger.debug('Refresh');
            this._refresh();
            return;
        }
        // If the file is invalid, connect to the signals to cover change to valid one
        this._connectSettingsSignals();
    },

    onFormatStringChanged: function() {
        this.formatString = this.settings.get_string('display-format-string');
        this.hidePattern = this.settings.get_string('hide-pattern');
        this.hideIfPatternZero = this.settings.get_boolean('hide-if-pattern-zero');
        this.formatter.setFormatString(this.formatString);
        this._updateButtonText();
    },

    onParamChanged: function() {
        this._loadSettings();
        Logger.setLevel(this.debugLevel);
        this._refresh();
    },

    _addKeyBinding: function(key, keyFunction) {
        if (Main.wm.addKeybinding) {
            let mode = Shell.ActionMode;
            if (typeof mode == 'undefined') {
                mode = Shell.KeyBindingMode;
            }
            Main.wm.addKeybinding(key, this.settings, Meta.KeyBindingFlags.NONE, mode.ALL, keyFunction);
            return;
        }
        global.display.add_keybinding(key, this.settings, Meta.KeyBindingFlags.NONE, keyFunction);
    },

    _removeKeyBinding: function(key) {
        if (Main.wm.removeKeybinding) {
            Main.wm.removeKeybinding(key);
        }
        else {
            global.display.remove_keybinding(key);
        }
    },

    _installShortcuts: function() {
        this._addKeyBinding(openKey, Lang.bind(this, function() {
            this.menu.open();
        }));
        this._addKeyBinding(focusKey, Lang.bind(this, function() {
            this.menu.open();
            this.newTask.grab_key_focus();
        }));
    },

    onShortcutChanged: function() {
        this._removeKeyBinding(openkey);
        this._removeKeyBinding(focusKey);
        this._loadSettings();
    },

    removeTask: function(task) {
        let index = this.tasks.indexOf(task);
        if (index == -1) {
            Logger.debug('Task not found');
            return false;
        }
        this.tasks.splice(index, 1);
        return this.saveTasksToFile();
    },

    addTask: function(task) {
        if (this.addCreationDate) {
            task.date = new Date();
        }
        this.tasks.push(task);
        return this.saveTasksToFile();
    },

    modifyTask: function(oldTask, newTask, save) {
        let index = this.tasks.indexOf(oldTask);
        if (index == -1) {
            Logger.debug('Task not found');
            return false;
        }
        this.tasks[index] = newTask;
        if (save) {
            return this.saveTasksToFile();
        }
        return true;
    },

    completeTask: function(task) {
        let doneTask = new JsTodo.TodoTxtItem(task.toString());
        this.decorator.addLoggingToNamespace(doneTask);
        doneTask.complete = true;
        doneTask.completed = new Date();
        // Modify tasks list, but don't save yet
        if (!this.modifyTask(task, doneTask, false)) {
            return false;
        }
        // If autoarchive is on, archive task and save both files
        if (this.autoarchive) {
            return this.archiveTask(doneTask);
        }
        // If autoarchive is off, only save todo.txt file
        return this.saveTasksToFile();
    },

    archiveTask: function(task) {
        if (!task.complete) {
            Logger.debug('archiveTask: trying to archive task that is not done');
            return false;
        }
        let jsTextFile = new JsTextFile.JsTextFile(this.donefile);
        this.decorator.addLoggingToNamespace(jsTextFile);
        if (!jsTextFile.addLine(task.toString())) {
            Logger.debug('Could not add task to done file');
        }
        try {
            jsTextFile.saveFile(true);
            return this.removeTask(task);
        }
        catch (exception) {
            let title = _('Error writing file');
            let message = null;
            if (exception.type == Errors.TodoTxtErrorTypes.FILE_WRITE_PERMISSION_ERROR ||
                exception.type == Errors.TodoTxtErrorTypes.FILE_WRITE_ERROR) {
                message = new Message(title, exception.message);
            }
            else {
                message = new Message(title, _('Unknown error during file write: ' + exception.toString()));
            }
            message.open();
        }
        return false;
    },

    _traverseChars: function(char, prev) {
        let chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (char == chars.charAt(0) && prev) {
            return char;
        }
        if (char == chars.charAt(chars.length - 1) && !prev) {
            return char;
        }
        if ((typeof char == 'undefined' || char === null) && prev) {
            Logger.debug('undefined char, returning ' + chars.charAt(0));
            return chars.charAt(0);
        }
        if ((typeof char == 'undefined' || char === null) && !prev) {
            Logger.debug('undefined char, returning ' + chars.charAt(chars.length -1));
            return chars.charAt(chars.length - 1);
        }
        return chars.charAt(chars.indexOf(char) + ((prev === true) ? -1 : 1));
    },

    modifyTaskPriority: function(task, higher) {
        let newTask = new JsTodo.TodoTxtItem(task.toString());
        this.decorator.addLoggingToNamespace(newTask);
        Logger.debug('Modify' + task.toString() + ', higher:' + higher);
        newTask.priority = this._traverseChars(task.priority, higher);
        return this.modifyTask(task, newTask, true);
    },

    saveTasksToFile: function() {
        let jsTextFile = new JsTextFile.JsTextFile(this.todofile);
        this.decorator.addLoggingToNamespace(jsTextFile);
        let textArray = [];
        for (let i = 0; i < this.tasks.length; i++) {
            textArray[i] = this.tasks[i].toString();
        }
        jsTextFile.setLines(textArray);
        try {
            return jsTextFile.saveFile(true);
        }
        catch (exception) {
            let title = _('Error writing file');
            let message = null;
            if (exception.type == Errors.TodoTxtErrorTypes.FILE_WRITE_PERMISSION_ERROR ||
                exception.type == Errors.TodoTxtErrorTypes.FILE_WRITE_ERROR) {
                message = new Message(title, exception.message);
            }
            else {
                message = new Message(title, _('Unknown error during file write: ' + exception.toString()));
            }
            message.open();
        }
        return false;
    },

    sortByPriority: function(a, b) {
        if (a.priority === null) {
            if (b.priority === null) {
                return 0;
            }
            // Convention: 'null' has smaller priority then everything else
            return 1;
        }
        if (b.priority === null) {
            // Case a==null, b==null already covered
            return -1;
        }
        return (a.priority.charCodeAt(0) - b.priority.charCodeAt(0));
    }
});

function enable() {
    let locales = Extension.metadata.path + '/locale';
    Gettext.bindtextdomain('todotxt', locales);
    todoTxt = new TodoTxtManager();
    let decorator = new Decorator();
    decorator.addLoggingToNamespace(todoTxt);
    todoTxt._enable();
    Main.panel.addToStatusArea('todoTxt', todoTxt);
}

function disable() {
    todoTxt._disable();
    todoTxt.destroy();
    todoTxt = null;
}

/* vi: set expandtab tabstop=4 shiftwidth=4: */
