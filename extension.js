// This extension was developed by Bart Libert
//
// Based on code by :
// * Baptiste Saleil http://bsaleil.org/
// * Arnaud Bonatti https://github.com/Obsidien
//
// Licence: GPLv2+
const Clutter = imports.gi.Clutter;
const GLib = imports.gi.GLib;
const Gio = imports.gi.Gio;
const Lang = imports.lang;
const Main = imports.ui.main;
const Meta = imports.gi.Meta;
const PanelMenu = imports.ui.panelMenu;
const PopupMenu = imports.ui.popupMenu;
const Shell = imports.gi.Shell;
const St = imports.gi.St;

const Extension = imports.misc.extensionUtils.getCurrentExtension();
const ConfirmDialog = Extension.imports.confirmDialog;
const EditDialog = Extension.imports.editDialog;
const Errors = Extension.imports.errors;
const Formatter = Extension.imports.formatter.Formatter;
const JsTextFile = Extension.imports.jsTextFile;
const Message = Extension.imports.messageDialog.MessageDialog;
const ScrollablePopupMenu = Extension.imports.scrollablePopupMenu.ScrollablePopupMenu;
const Settings = Extension.imports.settings.Settings;
const Shared = Extension.imports.sharedConstants;
const TodoMenuItem = Extension.imports.todoMenuItem.TodoMenuItem;
const Utils = Extension.imports.utils;

const Third = Extension.imports.third_party;
const Decorator = Third.logDecorator.logDecorator.LogDecorator;
const JsTodo = Third.jsTodoTxt.jsTodoTxt;
const Parser = Third.js_expression_eval.parser.Parser;

const Gettext = imports.gettext;
const _ = Gettext.domain('todotxt').gettext;

const schema = 'org.gnome.shell.extensions.TodoTxt';
const openKey = 'open-key';
const focusKey = 'open-and-focus-key';

const BUTTON_BUSY = 0;
const BUTTON_ERROR = 1;

let todoTxt;
let metaData;


const TodoTxtManager = new Lang.Class({
    Name: 'TodoTxtManager',
    Extends: PanelMenu.Button,
    schema: null,
    settings: null,
    autoarchive: false,
    connectedSignals: null,
    tasks: null,
    debugLevel: Shared.LOG_ERROR,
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
    logger: null,
    showIcon: false,
    icon: null,

    _init: function(logger) {
        PanelMenu.Button.prototype._init.call(this, St.Align.START, 'todo.txt', true);
        this.schema = schema;
        this._initSettings();
        this._loadSettings();

        this.logger = logger;
        this.logger.setLevel(this.debugLevel);

        this.decorator = new Decorator();
        this.decorator.setLogger(this.logger.flow);

        this.popupMenu = new ScrollablePopupMenu(this.actor, St.Align.START, St.Side.TOP, logger);
        this.decorator.addLoggingToNamespace(this.popupMenu);

        this.setMenu(this.popupMenu);

        this.tasks = [];
        this.groupedTasksParameter = [];
        this.groupedTasksParameter[Shared.NO_GROUPING] = '';
        this.groupedTasksParameter[Shared.GROUP_BY_PROJECTS] = 'projects';
        this.groupedTasksParameter[Shared.GROUP_BY_CONTEXTS] = 'contexts';

        this.topbar = new St.BoxLayout({
            style_class: 'panel-status-menu-box'
        });

        this.buttonText = new St.Label({
            text: _('[...]'),
            y_align: Clutter.ActorAlign.CENTER
        });

        try {
            this.buttonText.set_y_expand(true);
        }
        catch (exception) {
            this.logger.debug('Could not set y_expand: ' + exception.message);
        }
        this.buttonText.set_style('text-align:center;');
        this.topbar.add_child(this.buttonText);
        this._updateTopBar(BUTTON_BUSY);

        this.actor.add_actor(this.topbar);

        this._setupFormatter();

        this._installShortcuts();

        this._refresh();
    },

    _setupFormatter: function() {
        this.formatter = new Formatter(this.formatString, this.logger);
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
        if (typeof markup == 'undefined' || markup === null) {
            return;
        }
        let style = '';
        if (markup.changeColor === true) {
            style = style + 'color:' + markup.color.to_string() + ';';
        }
        if (markup.bold === true) {
            style = style + 'font-weight: bold;';
        }
        if (markup.italic === true) {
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
        let item = new TodoMenuItem(task.text, this.urlColor, this.customUrlColor, this.truncateLongTasks,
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
        let params = {
            settingsFile: Utils.getDefaultIfInvalid(Extension.path, Extension.metadata.path) +
                '/settings.json',
            schema: this.schema,
            logger: this.logger
        };
        this.settings = new Settings(params);
    },

    _loadSettings: function() {
        this.todofile = this.settings.get('todotxt-location');
        this.donefile = this.settings.get('donetxt-location');
        this.autoarchive = this.settings.get('auto-archive');
        this.debugLevel = this.settings.get('debug-level');
        this.groupBy = this.settings.get('group-by');
        this.groupUngrouped = this.settings.get('group-ungrouped');
        this.prioritiesMarkup = this.settings.get('priorities-markup');
        this.showDoneButton = this.settings.get('show-done-or-archive-button');
        this.showDeleteButton = this.settings.get('show-delete-button');
        this.showProjectsLabel = this.settings.get('show-projects-label');
        this.showContextsLabel = this.settings.get('show-contexts-label');
        this.showNewTaskEntry = this.settings.get('show-new-task-entry');
        this.stylePriorities = this.settings.get('style-priorities');
        this.addCreationDate = this.settings.get('add-creation-date');
        this.showEditButton = this.settings.get('show-edit-button');
        this.showPriorityButtons = this.settings.get('show-priority-buttons');
        this.showOpenInTextEditor = this.settings.get('show-open-in-text-editor');
        this.clickAction = this.settings.get('click-action');
        this.confirmDelete = this.settings.get('confirm-delete');
        this.urlColor = this.settings.get('url-color');
        this.customUrlColor = this.settings.get('custom-url-color');
        this.expansionMode = this.settings.get('long-tasks-expansion-mode');
        this.truncateLongTasks = this.settings.get('truncate-long-tasks');
        this.longTasksMaxWidth = this.settings.get('long-tasks-max-width');
        this.ellipsizeMode = this.settings.get('long-tasks-ellipsize-mode');
        this.formatString = this.settings.get('display-format-string');
        this.hidePattern = this.settings.get('hide-pattern');
        this.hideIfPatternZero = this.settings.get('hide-if-pattern-zero');
        this.priorityOnDone = this.settings.get('priority-on-done');
        this.showIcon = this.settings.get('show-status-icon');
    },

    _connectSettingsSignals: function() {
        this.settings.registerForChange('auto-archive', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('todotxt-location', Lang.bind(this, this.onTodoFileChanged));
        this.settings.registerForChange('donetxt-location', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('debug-level', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('group-by', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('group-ungrouped', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('priorities-markup', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-done-or-archive-button', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-delete-button', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-projects-label', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-contexts-label', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-new-task-entry', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-open-in-text-editor', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('style-priorities', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('add-creation-date', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-edit-button', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-priority-buttons', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('click-action', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('open-key', Lang.bind(this, this.onShortcutChanged));
        this.settings.registerForChange('open-and-focus-key', Lang.bind(this, this.onShortcutChanged));
        this.settings.registerForChange('confirm-delete', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('url-color', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('custom-url-color', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('long-tasks-expansion-mode', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('truncate-long-tasks', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('long-tasks-max-width', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('long-tasks-ellipsize-mode', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('display-format-string', Lang.bind(this, this.onFormatStringChanged));
        this.settings.registerForChange('hide-pattern', Lang.bind(this, this.onFormatStringChanged));
        this.settings.registerForChange('hide-if-pattern-zero', Lang.bind(this, this.onFormatStringChanged));
        this.settings.registerForChange('priority-on-done', Lang.bind(this, this.onParamChanged));
        this.settings.registerForChange('show-status-icon', Lang.bind(this, this.onIconSettingChanged));
    },

    onIconSettingChanged: function() {
        this.showIcon = this.settings.get('show-status-icon');
        this._updateTopBar();
    },

    _updateTopBar: function(special_case) {
        this._updateButtonText(special_case);
        if (this.showIcon) {
            if (!Utils.isValid(this.icon)) {
                this.icon = new St.Icon({
                    style_class: 'todo-txt-status-icon'
                });
                this.topbar.insert_child_below(this.icon, this.buttonText);
            }
            if (special_case == BUTTON_ERROR) {
                this.icon.icon_name = 'dialog-error-symbolic';
            }
            else {
                this.icon.icon_name = 'object-select-symbolic';
            }
        }
        else {
            if (Utils.isValid(this.icon)) {
                this.topbar.remove_child(this.icon);
                this.icon = null;
            }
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
            try {
                let parsed = Parser.evaluate(this.formatter.getString(this.hidePattern));
                if (parsed === 0) {
                    this.buttonText.set_text('');
                    this.buttonText.get_parent().add_style_class_name('panelButtonHidden');
                    return;
                }
            }
            catch (exception) {
                this.logger.error('Error while parsing zero pattern: ' + exception);
            }
        }
        this.buttonText.get_parent().remove_style_class_name('panelButtonHidden');
        try {
            this.buttonText.set_text('[' + this.formatter.getString() + ']');
        }
        catch (exception) {
            this.logger.error('Error while parsing button pattern: ' + exception);
        }
    },

    _refresh: function() {
        // Clear
        this.menu.removeAll();
        this.menu.clearBottomSection();

        let todoFile = null;
        // Sync
        try {
            todoFile = new JsTextFile.JsTextFile(this.todofile, this.logger);
        }
        catch (exception) {
            this.logger.info('File could not be read, showing \'no file\' menu');
            this._createNoFileMenu();
            return false;
        }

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
            this.menu.bottomSection.add((new PopupMenu.PopupSeparatorMenuItem()).actor);
            let newTaskSection = new PopupMenu.PopupMenuSection();
            this._createNewTaskEntry();
            newTaskSection.actor.add_actor(this.newTask);
            newTaskSection.actor.add_style_class_name('newTaskSection');
            this.menu.bottomSection.add(newTaskSection.actor);
        }

        if (this.showOpenInTextEditor) {
            this.menu.bottomSection.add((new PopupMenu.PopupSeparatorMenuItem()).actor);
            let editorSection = new PopupMenu.PopupMenuSection();
            let editorButton = new PopupMenu.PopupMenuItem(_('Open todo.txt file in text editor'));
            let _this = this;
            editorButton.connect('activate', function(object, event) {
                try {
                    Gio.AppInfo.launch_default_for_uri(GLib.filename_to_uri(_this.todofile, null),
                        global.create_app_launch_context(event.get_time(), 0));
                }
                catch (exception) {
                    let message = new Message(_('Cannot open file'),
                        _('An error occured while trying to launch the default text editor: ') +
                        exception.message);
                    message.open();
                }
            });
            editorSection.addMenuItem(editorButton);
            this.menu.bottomSection.add(editorSection.actor);
        }

        this._updateTopBar();
        return true;
    },

    _addTasksToMain: function(tasks) {
        tasks.sort(this.sortByPriority);
        for (let i = 0; i < tasks.length; i++) {
            let item = this._createTodoItem(tasks[i]);
            this.menu.addMenuItem(item);
        }
        return;
    },

    _createTaskGroups: function() {
        let groupedTasks = {};
        for (let i = 0; i < this.tasks.length; i++) {
            this._createGroupedTask(this.tasks[i], groupedTasks);
        }
        return groupedTasks;
    },

    _sortTaskGroups: function(groupedTasks) {
        for (let groupArray in groupedTasks) {
            if (groupedTasks.hasOwnProperty(groupArray)) {
                groupedTasks[groupArray].sort(this.sortByPriority);
            }
        }
    },

    _createGroupSubMenu: function(name, tasks) {
        let groupItem = new PopupMenu.PopupSubMenuMenuItem(name);
        for (let i = 0; i < tasks.length; i++) {
            let item = this._createTodoItem(tasks[i]);
            groupItem.menu.addMenuItem(item);
        }
        return groupItem;
    },

    _createTasksMenu: function() {
        if (this.groupBy == Shared.NO_GROUPING) {
            this._addTasksToMain(this.tasks);
            return;
        }
        let groupedTasks = this._createTaskGroups();
        this._sortTaskGroups(groupedTasks);
        for (let group in groupedTasks) {
            if (groupedTasks.hasOwnProperty(group)) {
                let groupItem = null;
                if (group == '"__nogroup__"') {
                    if (this.groupUngrouped) {
                        groupItem = this._createGroupSubMenu(_('Ungrouped'), groupedTasks[group]);
                    }
                    else {
                        this._addTasksToMain(groupedTasks[group]);
                        continue;
                    }
                }
                else {
                    groupItem = this._createGroupSubMenu(group.replace(/^"/, '').replace(/"$/, ''),
                        groupedTasks[group]);
                }
                this.menu.addMenuItem(groupItem);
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
                    this.logger.debug('Error while reading task: ' + exception.message);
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
        this.logger.debug('Getting absolute path for symlink ' + symlinkGFile.get_path());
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

    _createNoFileMenu: function() {
        this._updateTopBar(BUTTON_ERROR);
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
            this.settings.set('todotxt-location', todoPath);
            this.settings.set('donetxt-location', donePath);
        }));
        this.menu.removeAll();
        this.menu.clearBottomSection();
        this.menu.addMenuItem(errorItem);
        this.menu.addMenuItem(chooseItem);
        this.menu.addMenuItem(createItem);
    },

    _monitorFile: function() {
        try {
            let jsTextFile = new JsTextFile.JsTextFile(this.todofile, this.logger);
            this.decorator.addLoggingToNamespace(jsTextFile);
            this._cancel_monitors();
            this.logger.debug('File found: ' + this.todofile);
            let fileM = this._get_g_file_for_path(this.todofile);
            this.logger.debug('Monitoring ' + fileM.get_path());
            this.monitor = fileM.monitor(Gio.FileMonitorFlags.NONE, null);
            this.monitor.connect('changed', Lang.bind(this, this._refresh));
            return true;
        }
        catch (exception) {
            this.logger.info('File could not be monitored, showing \'no file\' menu');
            this._createNoFileMenu();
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
        let letSettings = this.settings.getGioSettings();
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
            this.logger.debug('Refresh');
            this._refresh();
            return;
        }
        // If the file is invalid, connect to the signals to cover change to valid one
        this._connectSettingsSignals();
    },

    onFormatStringChanged: function() {
        this.formatString = this.settings.get('display-format-string');
        this.hidePattern = this.settings.get('hide-pattern');
        this.hideIfPatternZero = this.settings.get('hide-if-pattern-zero');
        this.formatter.setFormatString(this.formatString);
        this._updateButtonText();
    },

    onParamChanged: function(self, key) {
        this.logger.debug(key + ' has changed');
        if (key == 'auto-archive') {
            this.autoarchive = this.settings.get('auto-archive');
            return;
        }
        if (key == 'donetxt-location') {
            this.donefile = this.settings.get('donetxt-location');
            return;
        }
        if (key == 'debug-level') {
            this.debugLevel = this.settings.get('debug-level');
            this.logger.setLevel(this.debugLevel);
            return;
        }
        if (key == 'add-creation-date') {
            this.addCreationDate = this.settings.get('add-creation-date');
            return;
        }
        if (key == 'priority-on-done') {
            this.priorityOnDone = this.settings.get('priority-on-done');
            return;
        }
        this._loadSettings();
        this._refresh();
    },

    _addKeyBinding: function(key, keyFunction) {
        if (Main.wm.addKeybinding) {
            let mode = Shell.ActionMode;
            if (typeof mode == 'undefined') {
                mode = Shell.KeyBindingMode;
            }
            Main.wm.addKeybinding(key, this.settings.getGioSettings(), Meta.KeyBindingFlags.NONE,
                mode.ALL, keyFunction);
            return;
        }
        global.display.add_keybinding(key, this.settings.getGioSettings(), Meta.KeyBindingFlags.NONE,
            keyFunction);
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
            this.logger.debug('Task not found');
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
            this.logger.debug('Task not found');
            return false;
        }
        this.tasks[index] = newTask;
        if (save) {
            return this.saveTasksToFile();
        }
        return true;
    },

    _modifyTaskPriorityOnComplete: function(task) {
        if (this.priorityOnDone == Shared.TASK_DONE_PRIORITY_REMOVE) {
            task.priority = null;
            return;
        }
        if (this.priorityOnDone == Shared.TASK_DONE_PRIORITY_KEEP_PRI) {
            task.text += ' pri:' + task.priority;
            task.priority = null;
            return;
        }
    },

    completeTask: function(task) {
        let doneTask = new JsTodo.TodoTxtItem(task.toString());
        this.decorator.addLoggingToNamespace(doneTask);
        doneTask.complete = true;
        doneTask.completed = new Date();
        if (doneTask.priority !== null) {
            this._modifyTaskPriorityOnComplete(doneTask);
        }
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
            this.logger.debug('archiveTask: trying to archive task that is not done');
            return false;
        }
        let jsTextFile = new JsTextFile.JsTextFile(this.donefile, this.logger);
        this.decorator.addLoggingToNamespace(jsTextFile);
        if (!jsTextFile.addLine(task.toString())) {
            this.logger.debug('Could not add task to done file');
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
            this.logger.debug('undefined char, returning ' + chars.charAt(0));
            return chars.charAt(0);
        }
        if ((typeof char == 'undefined' || char === null) && !prev) {
            this.logger.debug('undefined char, returning ' + chars.charAt(chars.length - 1));
            return chars.charAt(chars.length - 1);
        }
        return chars.charAt(chars.indexOf(char) + ((prev === true) ? -1 : 1));
    },

    modifyTaskPriority: function(task, higher) {
        let newTask = new JsTodo.TodoTxtItem(task.toString());
        this.decorator.addLoggingToNamespace(newTask);
        this.logger.debug('Modify' + task.toString() + ', higher:' + higher);
        newTask.priority = this._traverseChars(task.priority, higher);
        return this.modifyTask(task, newTask, true);
    },

    saveTasksToFile: function() {
        let jsTextFile = new JsTextFile.JsTextFile(this.todofile, this.logger);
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
    let logger = Utils.getDefaultLogger();

    let path = Utils.getDefaultIfInvalid(Extension.path, Extension.metadata.path);
    let theme = imports.gi.Gtk.IconTheme.get_default();
    theme.append_search_path(path + '/icons');

    let locales = path + '/locale';
    Gettext.bindtextdomain('todotxt', locales);
    todoTxt = new TodoTxtManager(logger);
    let decorator = new Decorator();
    decorator.setLogger(logger.flow);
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
