import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import St from 'gi://St';

import {
    PopupImageMenuItem,
    PopupMenuItem,
    PopupSeparatorMenuItem,
} from 'resource:///org/gnome/shell/ui/popupMenu.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import { gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';

import { confirmAction, showMessage } from './dialogs.js';
import { expandPath, fileExists, readLines, writeLines } from './file.js';
import { NewTaskEntry } from './newTaskEntry.js';
import { ScrollablePopupMenu } from './scrollablePopupMenu.js';
import { comparePriority, TodoTxtItem, today } from './todoTxt.js';
import { TodoMenuItem } from './todoMenuItem.js';
import { TodoTopBar } from './topBar.js';

const SCHEMA_ID = 'org.gnome.shell.extensions.todo';
const OPEN_KEY = 'open-key';

export const TodoTxtManager = GObject.registerClass({
    GTypeName: 'TodoTxtManager',
}, class extends PanelMenu.Button {
    _init(extension) {
        super._init(0, 'todo.txt', true);

        this._extension = extension;
        this._settings = extension.getSettings(SCHEMA_ID);
        this._cancellable = new Gio.Cancellable();
        this._queue = Promise.resolve();
        this._tasks = [];
        this._destroyed = false;
        this._fileMonitor = null;
        this._fileMonitorId = 0;
        this._settingsId = 0;
        this._menuOpenId = 0;
        this._newTaskEntry = null;
        this._keybindingAdded = false;

        this._menu = new ScrollablePopupMenu(this, 0, St.Side.TOP);
        this.setMenu(this._menu);

        this._topbar = new TodoTopBar(this._settings);
        this.add_child(this._topbar);

        this._menuOpenId = this.menu.connect('open-state-changed', (_menu, open) => {
            if (open)
                this._newTaskEntry?.grab_key_focus();
        });

        this._settingsId = this._settings.connect('changed', (_settings, key) => {
            this._onSettingsChanged(key);
        });

        this._addKeybinding();
        this._startFileMonitor();
        this._refresh();
    }

    get settings() {
        return this._settings;
    }

    _getTodoPath() {
        return expandPath(this._settings.get_string('todotxt-location'));
    }

    _getDonePath() {
        return expandPath(this._settings.get_string('donetxt-location'));
    }

    _getDefaultDirectory() {
        return GLib.build_filenamev([GLib.get_user_data_dir(), 'todo.txt']);
    }

    _isCancelled(error) {
        return error instanceof GLib.Error &&
            error.matches(Gio.IOErrorEnum, Gio.IOErrorEnum.CANCELLED);
    }

    _enqueue(operation) {
        this._queue = this._queue.then(async () => {
            if (this._destroyed)
                return;
            try {
                await operation();
            } catch (error) {
                if (this._destroyed || this._isCancelled(error))
                    return;
                console.error('todo.txt:', error);
                this._topbar.setError();
                showMessage(_('Todo.txt error'), error.message ?? `${error}`);
            }
        });
        return this._queue;
    }

    _refresh() {
        if (this._destroyed)
            return;
        this._topbar.setBusy();
        this._enqueue(() => this._reload());
    }

    async _reload(focusNewTask = false) {
        const path = this._getTodoPath();
        let lines;
        try {
            lines = await readLines(path, this._cancellable);
        } catch (error) {
            if (this._isCancelled(error))
                return;
            this._showNoFileMenu(path);
            return;
        }

        if (this._destroyed)
            return;

        this._tasks = lines
            .filter(line => line.trim() !== '')
            .map(line => new TodoTxtItem(line));

        this._buildMenu();
        this._topbar.setTasks(this._tasks);

        if (focusNewTask && this.menu.isOpen)
            this._newTaskEntry?.grab_key_focus();
    }

    _buildMenu() {
        this.menu.removeAll();
        this._newTaskEntry = null;

        const showNewTask = this._settings.get_boolean('show-new-task-entry');
        const insertAtTop = this._settings.get_int('task-insert-location') === 1;
        const showDone = this._settings.get_boolean('show-done');
        const orderByPriority = this._settings.get_boolean('order-by-priority');

        if (showNewTask && insertAtTop) {
            this._addNewTaskEntry();
            if (this._tasks.length > 0)
                this.menu.addMenuItem(new PopupSeparatorMenuItem());
        }

        const visibleTasks = this._tasks.filter(task => showDone || !task.complete);
        if (orderByPriority)
            visibleTasks.sort(comparePriority);
        for (const task of visibleTasks)
            this.menu.addMenuItem(new TodoMenuItem(task, this));

        if (visibleTasks.length === 0 && !showNewTask) {
            const emptyItem = new PopupMenuItem(_('No tasks'));
            emptyItem.setSensitive(false);
            this.menu.addMenuItem(emptyItem);
        }

        if (showNewTask && !insertAtTop) {
            if (visibleTasks.length > 0)
                this.menu.addMenuItem(new PopupSeparatorMenuItem());
            this._addNewTaskEntry();
        }

        const showEditor = this._settings.get_boolean('show-open-in-text-editor');
        const showPreferences = this._settings.get_boolean('show-open-preferences');
        if (showEditor || showPreferences) {
            this.menu.addMenuItem(new PopupSeparatorMenuItem());
            if (showEditor) {
                const item = new PopupImageMenuItem(
                    _('Open todo.txt in text editor'), 'document-open-symbolic');
                item.connect('activate', () => this._openInTextEditor());
                this.menu.addMenuItem(item);
            }
            if (showPreferences) {
                const item = new PopupImageMenuItem(
                    _('Preferences'), 'preferences-system-symbolic');
                item.connect('activate', () => this._extension.openPreferences());
                this.menu.addMenuItem(item);
            }
        }

        if (this.menu.isOpen)
            this.menu.updateHeight();
    }

    _addNewTaskEntry() {
        this._newTaskEntry = new NewTaskEntry(this);
        this.menu.addMenuItem(this._newTaskEntry);
    }

    _showNoFileMenu(path) {
        this._topbar.setError();
        this.menu.removeAll();
        this._newTaskEntry = null;

        const message = new PopupMenuItem(
            _('No valid todo.txt file found at %s').replace('%s', path || _('unknown path')));
        message.setSensitive(false);
        this.menu.addMenuItem(message);

        const chooseItem = new PopupMenuItem(_('Select a file in preferences…'));
        chooseItem.connect('activate', () => this._extension.openPreferences());
        this.menu.addMenuItem(chooseItem);

        const createItem = new PopupMenuItem(
            _('Create todo.txt and done.txt in %s').replace('%s', this._getDefaultDirectory()));
        createItem.connect('activate', () => this._enqueue(() => this._createDefaultFiles()));
        this.menu.addMenuItem(createItem);
    }

    async _createDefaultFiles() {
        const directory = this._getDefaultDirectory();
        if (GLib.mkdir_with_parents(directory, 0o755) !== 0)
            throw new Error(`Could not create ${directory}`);

        const todoPath = GLib.build_filenamev([directory, 'todo.txt']);
        const donePath = GLib.build_filenamev([directory, 'done.txt']);
        if (!fileExists(todoPath))
            await writeLines(todoPath, []);
        if (!fileExists(donePath))
            await writeLines(donePath, []);

        this._settings.set_string('todotxt-location', todoPath);
        this._settings.set_string('donetxt-location', donePath);
        this._startFileMonitor();
        await this._reload();
    }

    async _saveTasks() {
        const lines = this._tasks
            .map(task => task.toString())
            .filter(line => line.trim() !== '');
        await writeLines(this._getTodoPath(), lines);
    }

    async _appendToDone(task) {
        const donePath = this._getDonePath();
        let lines = [];
        if (fileExists(donePath))
            lines = await readLines(donePath, this._cancellable);

        if (this._settings.get_int('task-insert-location') === 1)
            lines.unshift(task.toString());
        else
            lines.push(task.toString());

        await writeLines(donePath, lines);
    }

    addTask(text) {
        return this._enqueue(async () => {
            const task = new TodoTxtItem(text);
            if (this._settings.get_boolean('add-creation-date') &&
                !task.complete && task.creationDate === null) {
                task.creationDate = today();
            }

            if (this._settings.get_int('task-insert-location') === 1)
                this._tasks.unshift(task);
            else
                this._tasks.push(task);

            try {
                await this._saveTasks();
            } catch (error) {
                this._tasks = this._tasks.filter(candidate => candidate !== task);
                throw error;
            }

            const keepOpen = this._settings.get_boolean('keep-open-after-new');
            if (keepOpen)
                await this._reload(true);
            else
                this.menu.close();
        });
    }

    updateTask(oldTask, text) {
        return this._enqueue(async () => {
            const index = this._tasks.indexOf(oldTask);
            if (index === -1)
                return;

            const newTask = new TodoTxtItem(text);
            this._tasks[index] = newTask;
            try {
                await this._saveTasks();
            } catch (error) {
                this._tasks[index] = oldTask;
                throw error;
            }
            await this._reload();
        });
    }

    completeTask(task) {
        return this._enqueue(async () => {
            const index = this._tasks.indexOf(task);
            if (index === -1 || task.complete)
                return;

            const doneTask = new TodoTxtItem(task.toString());
            doneTask.markDone();
            this._tasks[index] = doneTask;

            let todoSaved = false;
            try {
                await this._saveTasks();
                todoSaved = true;
                if (this._settings.get_boolean('auto-archive')) {
                    await this._appendToDone(doneTask);
                    const doneIndex = this._tasks.indexOf(doneTask);
                    if (doneIndex !== -1)
                        this._tasks.splice(doneIndex, 1);
                    try {
                        await this._saveTasks();
                    } catch (error) {
                        if (doneIndex !== -1)
                            this._tasks.splice(index, 0, doneTask);
                        throw error;
                    }
                }
            } catch (error) {
                if (!todoSaved)
                    this._tasks[index] = task;
                throw error;
            }
            await this._reload();
        });
    }

    archiveTask(task) {
        return this._enqueue(async () => {
            if (!task.complete || this._tasks.indexOf(task) === -1)
                return;

            await this._appendToDone(task);
            const previousTasks = this._tasks;
            this._tasks = this._tasks.filter(candidate => candidate !== task);
            try {
                await this._saveTasks();
            } catch (error) {
                this._tasks = previousTasks;
                throw error;
            }
            await this._reload();
        });
    }

    confirmDelete(task) {
        if (!this._settings.get_boolean('confirm-delete')) {
            this.deleteTask(task);
            return;
        }
        confirmAction(
            _('Delete task'),
            _('Delete “%s”?').replace('%s', task.text),
            _('Delete'),
            () => this.deleteTask(task));
    }

    deleteTask(task) {
        return this._enqueue(async () => {
            const index = this._tasks.indexOf(task);
            if (index === -1)
                return;

            this._tasks.splice(index, 1);
            try {
                await this._saveTasks();
            } catch (error) {
                this._tasks.splice(index, 0, task);
                throw error;
            }
            await this._reload();
        });
    }

    _openInTextEditor() {
        const path = this._getTodoPath();
        if (!fileExists(path)) {
            showMessage(_('Could not open file'),
                _('No valid todo.txt file found at %s').replace('%s', path || _('unknown path')));
            return;
        }

        try {
            Gio.AppInfo.launch_default_for_uri(Gio.File.new_for_path(path).get_uri(), null);
        } catch (error) {
            showMessage(_('Could not open file'), error.message ?? `${error}`);
        }
    }

    _addKeybinding() {
        try {
            Main.wm.addKeybinding(
                OPEN_KEY,
                this._settings,
                Meta.KeyBindingFlags.NONE,
                Shell.ActionMode.ALL,
                () => this.menu.toggle());
            this._keybindingAdded = true;
        } catch (error) {
            console.warn('todo.txt: could not add keybinding', error);
        }
    }

    _removeKeybinding() {
        if (!this._keybindingAdded)
            return;
        Main.wm.removeKeybinding(OPEN_KEY);
        this._keybindingAdded = false;
    }

    _onSettingsChanged(key) {
        if (this._destroyed)
            return;

        if (key === 'show-status-icon' || key === 'show-task-count')
            return;

        if (key === 'open-key') {
            this._removeKeybinding();
            this._addKeybinding();
            return;
        }

        if (key === 'donetxt-location')
            return;

        if (key === 'todotxt-location')
            this._startFileMonitor();

        this._refresh();
    }

    _startFileMonitor() {
        this._stopFileMonitor();
        const path = this._getTodoPath();
        if (!path || !fileExists(path))
            return;

        try {
            const file = Gio.File.new_for_path(path);
            this._fileMonitor = file.monitor(
                Gio.FileMonitorFlags.WATCH_MOVES | Gio.FileMonitorFlags.WATCH_MOUNTS, null);
            this._fileMonitorId = this._fileMonitor.connect('changed', () => this._refresh());
        } catch (error) {
            console.warn('todo.txt: could not monitor file', error);
        }
    }

    _stopFileMonitor() {
        if (this._fileMonitorId !== 0) {
            this._fileMonitor.disconnect(this._fileMonitorId);
            this._fileMonitorId = 0;
        }
        if (this._fileMonitor !== null) {
            this._fileMonitor.cancel();
            this._fileMonitor = null;
        }
    }

    destroy() {
        if (this._destroyed)
            return;

        this._destroyed = true;
        this._cancellable.cancel();
        this._stopFileMonitor();
        this._removeKeybinding();

        if (this._settingsId !== 0) {
            this._settings.disconnect(this._settingsId);
            this._settingsId = 0;
        }
        if (this._menuOpenId !== 0) {
            this.menu.disconnect(this._menuOpenId);
            this._menuOpenId = 0;
        }

        this._topbar?.destroy();
        this._topbar = null;
        this._extension = null;
        this._settings = null;
        this._menu = null;

        super.destroy();
    }
});
