import Clutter from 'gi://Clutter';
import GObject from 'gi://GObject';
import Pango from 'gi://Pango';
import St from 'gi://St';

import { PopupBaseMenuItem } from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { gettext as _ } from 'resource:///org/gnome/shell/extensions/extension.js';

export const TodoMenuItem = GObject.registerClass({
    GTypeName: 'TodoMenuItem',
}, class extends PopupBaseMenuItem {
    _init(task, manager) {
        super._init({
            activate: false,
            hover: true,
        });
        this.remove_style_class_name('popup-inactive-menu-item');
        this.add_style_class_name('todo-task-item');

        this._task = task;
        this._manager = manager;
        this._editing = false;

        if (task.priority !== null) {
            this._priorityLabel = new St.Label({
                text: `(${task.priority})`,
                style_class: 'todo-task-priority',
                y_align: Clutter.ActorAlign.CENTER,
            });
            this.add_child(this._priorityLabel);
        }

        this._label = new St.Label({
            text: task.text === '' ? _('(empty task)') : task.text,
            style_class: 'todo-task-label',
            x_expand: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this._label.clutter_text.set_ellipsize(Pango.EllipsizeMode.END);
        if (task.complete)
            this._label.add_style_class_name('todo-task-done');
        this.add_child(this._label);

        this._buttonBox = new St.BoxLayout({
            style_class: 'todo-task-buttons',
            x_align: Clutter.ActorAlign.END,
            y_align: Clutter.ActorAlign.CENTER,
        });
        this.add_child(this._buttonBox);
        this._buildButtons();
    }

    _buildButtons() {
        const settings = this._manager.settings;

        if (settings.get_boolean('show-done-button')) {
            if (this._task.complete) {
                this._addButton('document-save-symbolic', _('Archive task'),
                    () => this._manager.archiveTask(this._task));
            } else {
                this._addButton('object-select-symbolic', _('Mark task as done'),
                    () => this._manager.completeTask(this._task));
            }
        }

        if (settings.get_boolean('show-edit-button'))
            this._addButton('document-edit-symbolic', _('Edit task'), () => this._enterEditMode());

        if (settings.get_boolean('show-delete-button'))
            this._addButton('edit-delete-symbolic', _('Delete task'), () => this._manager.confirmDelete(this._task));
    }

    _addButton(iconName, accessibleName, callback) {
        const button = new St.Button({
            style_class: 'todo-task-button',
            child: new St.Icon({
                icon_name: iconName,
                icon_size: 14,
            }),
            can_focus: true,
            reactive: true,
            track_hover: true,
            y_align: Clutter.ActorAlign.CENTER,
        });
        button.set_accessible_name(accessibleName);
        button.connect('clicked', callback);
        this._buttonBox.add_child(button);
    }

    _enterEditMode() {
        if (this._editing)
            return;

        this._editing = true;
        this._label.hide();
        this._priorityLabel?.hide();
        this._buttonBox.hide();

        this._editEntry = new St.Entry({
            name: 'editTask',
            text: this._task.toString(),
            can_focus: true,
            x_expand: true,
        });
        this._editEntry.add_style_class_name('todo-task-edit-entry');
        this._editEntry.set_primary_icon(new St.Icon({
            icon_name: 'document-save-symbolic',
            icon_size: 14,
        }));
        this._editEntry.set_secondary_icon(new St.Icon({
            icon_name: 'edit-clear-symbolic',
            icon_size: 14,
        }));
        this._editEntry.connect('primary-icon-clicked', () => this._applyEdit());
        this._editEntry.connect('secondary-icon-clicked', () => this._cancelEdit());

        const text = this._editEntry.clutter_text;
        text.connect('activate', () => this._applyEdit());
        text.connect('key-press-event', (_actor, event) => {
            if (event.get_key_symbol() !== Clutter.KEY_Escape)
                return Clutter.EVENT_PROPAGATE;
            this._cancelEdit();
            return Clutter.EVENT_STOP;
        });

        this.add_child(this._editEntry);
        this._editEntry.grab_key_focus();
        text.set_cursor_position(this._editEntry.get_text().length);
    }

    _applyEdit() {
        if (!this._editing)
            return;
        const text = this._editEntry.get_text().trim();
        if (text !== '')
            this._manager.updateTask(this._task, text);
        this._cancelEdit();
    }

    _cancelEdit() {
        if (!this._editing)
            return;

        this._editing = false;
        this._editEntry?.destroy();
        this._editEntry = null;
        this._label.show();
        this._priorityLabel?.show();
        this._buttonBox.show();
    }
});
