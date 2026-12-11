import Adw from 'gi://Adw';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk';

import { ExtensionPreferences, gettext as _ } from 'resource:///org/gnome/Shell/Extensions/js/extensions/prefs.js';

const SCHEMA_ID = 'org.gnome.shell.extensions.todo';

function addSwitch(group, settings, key, title, subtitle = null) {
    const row = new Adw.SwitchRow({ title, subtitle });
    settings.bind(key, row, 'active', Gio.SettingsBindFlags.DEFAULT);
    group.add(row);
    return row;
}

function addFileRow(group, settings, key, title, window) {
    const row = new Adw.ActionRow({ title });
    const updateSubtitle = () => {
        row.subtitle = settings.get_string(key);
    };
    updateSubtitle();

    const button = new Gtk.Button({
        label: _('Choose…'),
        valign: Gtk.Align.CENTER,
    });
    button.connect('clicked', () => {
        const dialog = new Gtk.FileDialog({
            title: _('Select file'),
            modal: true,
        });
        dialog.open(window, null, (source, result) => {
            try {
                const file = source.open_finish(result);
                const path = file.get_path();
                if (path !== null) {
                    settings.set_string(key, path);
                    updateSubtitle();
                }
            } catch (error) {
                if (!(error instanceof GLib.Error &&
                    error.matches(Gtk.DialogError, Gtk.DialogError.DISMISSED))) {
                    console.error('todo.txt:', error);
                }
            }
        });
    });

    row.add_suffix(button);
    row.activatable_widget = button;
    group.add(row);
    return row;
}

function addInsertLocationRow(group, settings) {
    const row = new Adw.ComboRow({
        title: _('Location for new tasks'),
        model: Gtk.StringList.new([
            _('Bottom of todo.txt'),
            _('Top of todo.txt'),
        ]),
    });
    row.selected = settings.get_int('task-insert-location') === 1 ? 1 : 0;
    row.connect('notify::selected', () => {
        settings.set_int('task-insert-location', row.selected === 1 ? 1 : 0);
    });
    group.add(row);
    return row;
}

function addShortcutRow(group, settings) {
    const row = new Adw.EntryRow({
        title: _('Open task list'),
    });
    row.text = settings.get_strv('open-key')[0] ?? '';
    row.connect('apply', () => {
        const accelerator = row.text.trim();
        if (accelerator === '') {
            settings.set_strv('open-key', []);
            return;
        }
        const [valid] = Gtk.accelerator_parse(accelerator);
        if (!valid) {
            row.add_css_class('error');
            return;
        }
        row.remove_css_class('error');
        settings.set_strv('open-key', [accelerator]);
    });
    group.add(row);
    return row;
}

export default class TodoTxtPreferences extends ExtensionPreferences {
    fillPreferencesWindow(window) {
        const settings = this.getSettings(SCHEMA_ID);
        window.search_enabled = true;

        const generalPage = new Adw.PreferencesPage({
            title: _('General'),
            icon_name: 'preferences-other-symbolic',
        });
        window.add(generalPage);

        const filesGroup = new Adw.PreferencesGroup({
            title: _('Files'),
            description: _('Paths are expanded relative to your home directory.'),
        });
        generalPage.add(filesGroup);
        addFileRow(filesGroup, settings, 'todotxt-location', _('Todo.txt file'), window);
        addFileRow(filesGroup, settings, 'donetxt-location', _('Done.txt file'), window);

        const behaviorGroup = new Adw.PreferencesGroup({
            title: _('Behavior'),
        });
        generalPage.add(behaviorGroup);
        addSwitch(behaviorGroup, settings, 'auto-archive',
            _('Archive completed tasks automatically'),
            _('Move tasks to done.txt as soon as they are completed.'));
        addSwitch(behaviorGroup, settings, 'show-done',
            _('Show completed tasks'),
            _('Show completed tasks that have not been archived yet.'));
        addSwitch(behaviorGroup, settings, 'add-creation-date',
            _('Add creation date to new tasks'),
            _('Prefix new tasks with the current date in YYYY-MM-DD format.'));
        addSwitch(behaviorGroup, settings, 'confirm-delete',
            _('Confirm before deleting'));
        addSwitch(behaviorGroup, settings, 'keep-open-after-new',
            _('Keep the menu open after adding a task'));
        addSwitch(behaviorGroup, settings, 'order-by-priority',
            _('Order tasks by priority'),
            _('The text file is not reordered; only the menu is sorted.'));
        addInsertLocationRow(behaviorGroup, settings);

        const shortcutGroup = new Adw.PreferencesGroup({
            title: _('Shortcut'),
            description: _('Use an accelerator such as &lt;Super&gt;t or &lt;Control&gt;&lt;Alt&gt;t.'),
        });
        generalPage.add(shortcutGroup);
        addShortcutRow(shortcutGroup, settings);

        const interfacePage = new Adw.PreferencesPage({
            title: _('Interface'),
            icon_name: 'applications-graphics-symbolic',
        });
        window.add(interfacePage);

        const menuGroup = new Adw.PreferencesGroup({
            title: _('Menu'),
        });
        interfacePage.add(menuGroup);
        addSwitch(menuGroup, settings, 'show-new-task-entry',
            _('Show the new task entry'));
        addSwitch(menuGroup, settings, 'show-done-button',
            _('Show the done/archive button'));
        addSwitch(menuGroup, settings, 'show-delete-button',
            _('Show the delete button'));
        addSwitch(menuGroup, settings, 'show-edit-button',
            _('Show the edit button'));
        addSwitch(menuGroup, settings, 'show-open-in-text-editor',
            _('Show “Open in text editor”'));
        addSwitch(menuGroup, settings, 'show-open-preferences',
            _('Show “Preferences”'));

        const panelGroup = new Adw.PreferencesGroup({
            title: _('Top bar'),
        });
        interfacePage.add(panelGroup);
        addSwitch(panelGroup, settings, 'show-status-icon',
            _('Show the icon'));
        addSwitch(panelGroup, settings, 'show-task-count',
            _('Show the number of unfinished tasks'));
    }
}
